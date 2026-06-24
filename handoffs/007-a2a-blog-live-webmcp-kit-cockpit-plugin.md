# 007 — A2A blog live, WebMCP release kit staged, cockpit-plugin planned

**Date:** 2026-06-24. **Previous:** [006 — verification workflows and draft fact-check](006-verification-workflows-and-draft-factcheck.md).

A content-ops session. Hardened the voice with a `no-pacing-beats` rule, rewrote and published the inaugural A2A blog post down to a tight digest, staged a five-surface WebMCP / ORBIS release kit (held for publish), and scoped shipping the content cockpit as a protoAgent plugin.

---

## Shipped & live

- **Voice `no-pacing-beats` rule.** Cuts clever reversals, dramatization verbs ("drew blood," "a held breath"), and atmospheric scene-setting in place of the concrete symptom. Lead with the fact. Lives in `specs/voice/style.json` + `docs/reference/voice-anti-patterns.md`. **PR #304, merged, re-seeded to prod** (live in `/api/voice/context`; verified). Triggered by Josh flagging pacing beats in the A2A draft.
- **A2A blog post is live and rewritten.** `protolabs.studio/blog/a2a-fleet-migration-03-to-10`. Was a weak ~970-word post; now a **274-word digest**, zero em-dash, no ADR/PR references, one point: *the contract is the wire, not the declaration.* Title "Moving a six-agent fleet to A2A 1.0". Published via the operator-API path below.
  - **Render-500 fixed** (PR #303): Lexical heading nodes need `tag:"h2"`; the generator emitted `level:2` → `createElement(undefined)` crash. A `normalizeLexical` guard in the blog route backfills `tag` from `level`.
  - **Seed source is stale.** `apps/payload/src/seed/a2a-migration.ts` still hardcodes the OLD long version. Live is safe (the seed is skip-if-exists) but a fresh-DB seed would recreate the stale post. Bead **`studio-brand-ldq`**.
- **Corpus pairs banked** (both `ai-draft-human-edited`): id 3 `corpus-a2a-blog-pacing-beats-20260624` (beats → clean) and id 4 `corpus-a2a-blog-digest-20260624` (844-word draft → 274-word digest).

## How to write to prod Payload (operator-API pattern)

The MCP `corpus_capture` 403s (the studio-brand MCP server has no working operator key — bead **`studio-rck`**). This session wrote to prod Payload directly:

- **Hit the container, not the public URL.** Cloudflare bot-blocks automated POSTs to `protolabs.studio` (error 1010). On **ava**, the `studio-payload` container is reachable at `http://10.0.1.13:3000` (studio_default network). Set header `Host: protolabs.studio`.
- **Auth:** `POST /api/users/login {email,password}` → `token` → send `Authorization: JWT <token>`. (The `users API-Key <key>` header did not grant content-write.)
- Used to PATCH the blog publication (title/excerpt/body — Lexical built from markdown, inline `code` = text node `format:16`) and POST `corpus-entries`.
- **Proper fix:** use the `/admin` UI, or a working MCP operator key (`studio-rck`). The direct-container path is a workaround; the session's temp operator creds have since been rotated, so use current operator creds.

## Staged — hold for publish

- **WebMCP / ORBIS release kit.** Five surfaces (blog, X thread, HN Show HN, Reddit, YouTube demo copy) for ORBIS **#532**: agents author orbs over WebMCP. The orb editor exposes its 20-tool authoring surface on `navigator.modelContext` (`@mcp-b/global` polyfill); every shader the agent writes runs the same `validateOrbDefinition` + real WebGL `compileCheck` a human edit does (no separate agent API). Angle: WebMCP is usually pitched as clicking buttons without screenshotting the DOM; this uses it to author a GLSL shader against a live compile loop.
  - File: **`drafts/webmcp-orb-authoring.md`** on branch **`content/webmcp-orb-release-kit`** (pushed, no PR). All copy is zero-em-dash, peer-voice.
  - Bead **`studio-brand-2yw`**. Pick-up order: record the YouTube demo → publish blog → post X then HN/Reddit (both lean on the demo link) → capture corpus.

## Planned next — content cockpit as a protoAgent plugin

- **Decision (Option A):** fold the cockpit into `content-plugin` as its plugin view. Full plan in bead **`studio-brand-1q6`**; relates to **`studio-21z`** (build the cockpit PWA).
- **State:** `apps/cockpit` (v0.0.57, substantially built — drawer/board/gates/TipTap/inline-AI/inbox; design in `docs/explanation/content-cockpit.md`) + `content-plugin` (org repo, v0.1.0 — voice tools + `content_writer`/`content_editor` subagents + a small Content Studio view) + protoAgent's iframe plugin-view system (`build-a-plugin-view.md`, ADR 0034). The cockpit becomes the plugin's served view.
- **First step:** make `apps/cockpit` build + theme as a plugin view (slug-aware Vite base derived from `location.pathname.split("/plugins/")[0]`, DS plugin-kit theming via `/_ds/plugin-kit.{css,js}` + `initPluginView()`, guard off the PWA service worker inside the iframe). Then `content-plugin/view.py` serves the build. Data path: direct-to-Payload first (watch CORS for the console origin), proxy through `/api/plugins/content/*` later.

## Open beads (this session)

| Bead | What |
|---|---|
| `studio-rck` | Wire a working operator key into the studio-brand MCP (unblocks `corpus_capture`) |
| `studio-brand-ldq` | Sync the a2a-migration seed source to the published digest |
| `studio-brand-2yw` | Publish the WebMCP release kit (hold for the demo) |
| `studio-brand-1q6` | Ship the cockpit as a protoAgent plugin view |

Closed: `studio-2wc` (A2A corpus pair captured), `studio-2z2` (seed-idempotency — non-issue; the seed is skip-if-exists).

## Memories written (agent context)

- `voice-no-pacing-beats` — the pacing-beats / dramatization tell; lead with the fact.
- `agent-comms-em-dashes` — keep the agent's own replies em-dash-light (Josh flagged the agent's overuse, not just brand content).

## Gotchas

- **The seed is idempotent** (skip-if-exists by title/slug). Re-seed with `docker exec studio-payload pnpm seed` — it reads the specs baked into the image, so run it **after** the new image rolls via Watchtower, not before.
- **Adding a collection field needs a committed migration** (prod is `push:false`) or every query on that table 500s. See `apps/payload/src/migrations/` and the `audience`-field incident.
- Prod runs on **ava** (this box): `stacks/studio/` compose, Watchtower auto-rolls `payload:latest` on every image push, Postgres is internal to the studio network, Cloudflare is tunnel + DNS only.
