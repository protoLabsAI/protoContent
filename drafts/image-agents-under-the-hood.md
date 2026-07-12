---
title: "Image gen/edit agents under the hood: six failure modes between a diffusion box and an agent"
surface: blog
source_issue: https://github.com/protoLabsAI/protoContent/issues/453
source_handoff: handoffs/009-image-agents-under-the-hood.md
status: draft
date: 2026-07-12
---

# Image gen/edit agents under the hood: six failure modes between a diffusion box and an agent

GPT Image 2's thinking mode and Nano Banana 2's Interactions API converged on the same architecture this year: a reasoning LLM plans, calls image generation and editing as tools, looks at what came back, and chains edits across turns. We run that exact loop on a single A6000 with open weights, and the architecture turned out to be the easy part. The hard part is the plumbing between the agent and the diffusion box, which almost nobody writes down. These are the six failure modes we hit, measured, and fixed.

The loop itself fits in a paragraph. A user talks to a [protoAgent](https://github.com/protoLabsAI/protoAgent) running a LangGraph tool loop. The [protobanana-plugin](https://github.com/protoLabsAI/protobanana-plugin) contributes eight tools: generate, edit, identity, region, bgremove, compose, outpaint, and typography. Each tool POSTs the agent's already-configured LiteLLM gateway, where [protoBanana](https://github.com/protoLabsAI/protoBanana), a LiteLLM CustomLLM provider, loads a ComfyUI workflow JSON, substitutes prompt, seed, and refs, submits to the GPU box, polls, and returns base64. The plugin saves the bytes to the agent's media store and hands the model a signed URL plus a media id. The model shows the user the image and can pass the id to the next tool. Everything past that sentence is failure handling.

## 1. The model never touches image bytes as text

A 2MB image is roughly 700k tokens. One echo of base64 into the transcript kills the context window, so bytes can never be the currency between tools. The currency is references: every tool returns a media id plus a signed URL, and the model passes ids between tools. protoAgent grew a first-class media store for this ([protoAgent #1929](https://github.com/protoLabsAI/protoAgent/pull/1929)): `registry.save_media` produces HMAC-signed `/media/` URLs that render under a bearer gate.

## 2. Seeing is not using

Vision gives the model eyes on an attachment, but it cannot echo base64 out of its own vision context into a tool argument. So attached images were visible and unusable at the same time, which reads as a model bug and is actually a harness gap. The fix is a middleware bridge that saves each attached image to the media store before the model runs and tells it the ids ("attached image 1 = `abc123`"). With the bridge in place, you attach a photo, say "remove the background," and get a sticker back in 21 seconds; attach two and say "combine these," and compose runs with both refs. It lives in the plugin's `middleware.py` and is proposed for core as [protoAgent #1969](https://github.com/protoLabsAI/protoAgent/issues/1969).

## 3. The agent should see what it made

The frontier products market a generate, look, refine loop as "thinking." Closing that loop is one seam: tool results carry the rendered image back to the vision model as content blocks ([protoAgent #1930](https://github.com/protoLabsAI/protoAgent/pull/1930)), sentinel-enveloped so ordinary string tools are untouched, with 2MiB and three-image caps. The model looks at its own output and decides whether to iterate. Text-only models degrade to captions automatically.

## 4. Speed is a checkpoint decision, not a sampler flag

Our quality tier runs 20 steps at 1024², 32 seconds warm. The draft tier is the lightx2v Lightning 4-step distill at 10 seconds. Below about 1MP the text encoder and VAE overhead dominate, so shrinking the canvas barely helps: 512² only drops 10 seconds to eight.

The trap has receipts. Applying Lightning as a LoRA on a 20GB fp8 model holds the base and the patched copy resident at once, which deterministically OOMs a 48GB card at 46.9GiB. The pre-fused checkpoint has identical VRAM to the base ([protoBanana #36](https://github.com/protoLabsAI/protoBanana/pull/36)). The agent picks the tier from phrasing; "quick draft" routes to 4-step.

## 5. VRAM economics are the real product constraint

One A6000, three model families: qwen at 20.5GB, turbo at 20.4GB, krea2 at 13.1GB plus encoders. ComfyUI's pin-everything flags (`--highvram --disable-smart-memory`) were correct when one family owned the box, and worth a 140-second to 50-second improvement then. With two or more families they OOM on every switch. Default memory management keeps warm renders unchanged, charges one ~25-second reload per family switch, and runs mixed five-render sequences clean.

The corollary cost us more debugging time than anything else in the project: an errored ComfyUI job reports `completed: false` forever. A poll loop that only watches completion turns every OOM into a silent multi-minute hang. Treat `status_str == "error"` as terminal ([protoBanana #35](https://github.com/protoLabsAI/protoBanana/pull/35)); before that fix, the hang was our top "bug."

## 6. Style is composable, and the router is the conditional

Identity editing is a LoRA on the base checkpoint. Realism is a second LoRA chained after it ([RudySen/Krea2-realism-V2](https://huggingface.co/RudySen/Krea2-realism-V2), MIT). In a fixed-seed A/B, the plain stem smeared the face and the realism stem is photoreal. The interesting part is how little routing logic that costs: the "when to apply it" decision is one docstring line, `realism: bool`, "set true when the subject is a human/portrait," and the routing LLM applies it correctly from phrasing like "natural photograph." The same trick gates draft versus quality.

One micro-lesson from the same seam: models paraphrase away markdown image links unless the tool result says "include this line VERBATIM."

## The numbers

All measured on our A6000 node, full chat turns, not bare render times.

| Flow | Time |
|---|---|
| Draft generate (4-step) | ~22s |
| Quality generate (20-step) | ~71s cold / ~35s warm |
| Attachment → background removal | 21s |
| Identity edit by media id | ~110s |
| Two-ref identity + realism (scene + person) | ~120s |
| Two-attachment compose | ~113s |
| Family-switch reload penalty | ~25s |

## Run it yourself

Everything above is open and forkable. [protoBanana](https://github.com/protoLabsAI/protoBanana) is the gateway: OpenAI-shape image endpoints over ComfyUI workflows, chat auto-routing, identity, realism, and turbo tiers. [protoAgent](https://github.com/protoLabsAI/protoAgent) is the runtime whose plugin seams (media store #1929, multimodal tool results #1930, gateway client #1931) went from design to shipped to consumed inside 48 hours, which is why the [protobanana-plugin](https://github.com/protoLabsAI/protobanana-plugin) is ~600 lines of nearly pure business logic: eight tools, one middleware, installable on any protoAgent with `protoagent plugin install <url>`.
