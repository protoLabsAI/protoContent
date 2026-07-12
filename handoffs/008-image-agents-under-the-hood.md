# 008 — Lesson capture: image gen/edit agents under the hood (protoBanana × protoAgent)

**Date:** 2026-07-12. **Previous:** [007 — A2A blog live, WebMCP kit staged, cockpit-plugin planned](007-a2a-blog-live-webmcp-kit-cockpit-plugin.md).

A build-session capture, not a content-ops session. Over 2026-07-10 → 07-12 we took protoBanana (self-hosted image gen/edit gateway: ComfyUI workflows behind LiteLLM) from "OpenAI-compatible endpoints exist" to "any protoAgent can install a plugin and chat images into existence" — and hit, measured, and fixed most of the failure modes a real agentic image system has. This handoff is the raw material for a technical piece: **how image gen/edit agents actually work under the hood**, with a CTA to protoBanana + protoAgent. Everything below is measured on our hardware, cited to merged PRs.

---

## The angle

Every frontier image product converged on the same architecture in 2026: a reasoning LLM that plans, calls image generation/editing as tools, checks its own output, and chains edits across turns (GPT Image 2 "thinking mode", Nano Banana 2's Interactions API). The pitch: that architecture is not a moat. We run the same loop on a single A6000 with open weights, and the interesting part is the plumbing nobody writes about — the six lessons below. Reader walks away knowing what actually breaks when you wire a diffusion box to an agent, and that two open repos already solved it.

One point per lesson, real numbers, name the failure mode (voice V1/V2 compliant; the numbers are the story).

## The architecture in one paragraph

User talks to a protoAgent (LangGraph tool loop). The plugin ([protobanana-plugin](https://github.com/protoLabsAI/protobanana-plugin)) contributes eight tools (generate, edit, identity, region, bgremove, compose, outpaint, typography). Each tool POSTs the agent's already-configured LiteLLM gateway (`/v1/images/generations|edits`), where [protoBanana](https://github.com/protoLabsAI/protoBanana) — a LiteLLM CustomLLM provider — loads a ComfyUI workflow JSON, substitutes prompt/seed/refs, submits to the GPU box, polls, and returns base64. The plugin saves bytes to the agent's media store and hands the model a signed URL plus a media id. The model shows the user the image and can pass the id to the next tool. That's the whole loop; everything else is failure handling.

## The six lessons (each is a section of the piece)

1. **The model must never touch image bytes as text.** A 2MB image is ~700k tokens; one echo kills the context. The currency is *references*: tools return a media id + signed URL, the model passes ids between tools. protoAgent grew a first-class media store for this (protoAgent #1929: `registry.save_media` → HMAC-signed `/media/` URLs that render under a bearer gate).

2. **Seeing is not using.** Vision gives the model eyes on an attachment, but it cannot echo base64 out of its own vision context into a tool argument. Attachments were visible and unusable until a middleware bridge saved each attached image to the media store pre-model and told the model the ids ("attached image 1 = `abc123`"). After the bridge: attach a photo, say "remove the background", sticker in 21s; attach two, "combine these", compose runs with both refs. (Plugin `middleware.py`; proposed for core as protoAgent #1969.)

3. **The agent should see what it made.** Tool results carry the rendered image back to the vision model as content blocks (protoAgent #1930, sentinel-enveloped so ordinary string tools are untouched, 2MiB/3-image caps). That closes the generate → look → refine loop the frontier products market as "thinking". Text-only models degrade to captions automatically.

4. **Speed is a checkpoint decision, not a sampler flag.** Quality tier: 20 steps, 32s warm at 1024². Draft tier: the lightx2v Lightning 4-step distill, 10s — and below ~1MP the text encoder + VAE overhead dominates, so smaller sizes barely help (512² only drops 10s → 8s). Trap with receipts: applying Lightning as a *LoRA* on a 20GB fp8 model holds base + patched copies resident and deterministically OOMs a 48GB card at 46.9GiB — use the pre-fused checkpoint, identical VRAM to the base (protoBanana #36). The agent picks the tier from phrasing: "quick draft" routes to 4-step.

5. **VRAM economics are the real product constraint.** One A6000, three model families (qwen 20.5GB, turbo 20.4GB, krea2 13.1GB + encoders). ComfyUI's pin-everything flags (`--highvram --disable-smart-memory`, correct when one family owned the box and worth 140s→50s then) OOM every family switch once there are two. Default memory management: warm renders unchanged, family switch costs one ~25s reload, mixed 5-render sequences run clean. Corollary: an errored ComfyUI job reports `completed: false` forever — poll loops must treat `status_str == "error"` as terminal or every OOM looks like a silent multi-minute hang (protoBanana #35; before it, that hang was our top "bug").

6. **Style is composable, and the router is the conditional.** Identity editing is a LoRA on the base checkpoint; realism is a *second* LoRA chained after it (RudySen/Krea2-realism-V2, MIT). Fixed-seed A/B: plain stem smeared the face, realism stem is photoreal. The "when to apply it" logic is one docstring line — `realism: bool`, "set true when the subject is a human/portrait" — and the routing LLM applies it correctly from phrasing like "natural photograph". Same trick gates draft vs quality. Bonus micro-lesson: models paraphrase away markdown image links unless the tool result says "include this line VERBATIM".

## Numbers table (all measured, ava A6000)

| Flow | Time |
|---|---|
| Draft generate (4-step, full chat turn) | ~22s |
| Quality generate (20-step, chat turn) | ~71s cold / ~35s warm |
| Attachment → background removal (chat turn) | 21s |
| Identity edit by media id (chat turn) | ~110s |
| Two-ref identity + realism (scene + person) | ~120s |
| Two-attachment compose | ~113s |
| Family-switch reload penalty | ~25s |

## CTA targets

- **[protoBanana](https://github.com/protoLabsAI/protoBanana)** — the gateway provider: OpenAI-shape image endpoints over ComfyUI workflows, chat auto-routing, identity/realism/turbo tiers. Positioned as the OSS counterpart to GPT-Image-2 / Nano-Banana-2.
- **[protoAgent](https://github.com/protoLabsAI/protoAgent)** — the agent runtime whose plugin seams (media store #1929, multimodal tool results #1930, gateway client #1931 — all designed, shipped, and consumed inside 48h) made the plugin ~pure business logic.
- **[protobanana-plugin](https://github.com/protoLabsAI/protobanana-plugin)** — the ~600-line proof: eight tools + one middleware, installable on any protoAgent with `protoagent plugin install <url>`.

## Supporting evidence / artifacts

- Merged: protoBanana #35 (fail-fast), #36 (turbo), #37 (realism + suffix dispatch); protoAgent #1933/#1934/#1936 (the seams), #1939 (console double-render).
- Open/filed this session: protoAgent #1631 (frozen-desktop pip deps, evidence added), #1946 (desktop media URLs), #1947 (envelope display), #1969 (attachment bridge in core).
- Demo images (fox sticker, Tokyo identity edits, lighthouse 4-step) regenerate on demand — the agent on ava:7870 has all tools live; media store holds the session's outputs.
- Frontier due-diligence snapshot (GPT Image 2, Nano Banana 2, open-weights rankings) captured 2026-07-10 in the session that kicked this off — usable for the intro's "everyone converged on this architecture" claim.

## Suggested surfaces

Blog post (primary, ~800-1200 words, one lesson per section, numbers table). Optional X thread: the six lessons as six posts, lesson 5's OOM receipt as the hook. Hold any publish until voice context is pulled via MCP per PROTO.md.

## Open items for the content team

| Item | What |
|---|---|
| Voice pass | Draft against `/api/voice/context` (zero em-dash in published copy; this handoff doesn't comply, drafts must) |
| Screenshots | Console chat with inline renders — grab from ava:7870/app (browser, not desktop app — #1946) |
| Repo polish check | protoBanana README + docs/api.md are current (alias table refreshed this session); plugin README current |
