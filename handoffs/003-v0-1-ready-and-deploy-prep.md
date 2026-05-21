# Handoff: v0.1 ready + deploy prep

**Date:** 2026-05-21
**Handoff Number:** 003
**Predecessors:** [001-bootstrap-and-voice-system.md](001-bootstrap-and-voice-system.md), [002-voice-audit-and-improvements.md](002-voice-audit-and-improvements.md)

---

## Overview / Summary

studio-brand is **production-ready locally** and **deploy-ready in design.** This session pushed the system from "scaffold + voice data" through **ADR 0001 phases 3–8** (seed → voice endpoints → content pipeline collections → AI endpoints → TS MCP server → marketing site with `/`, `/blog`, `/consulting`, `/work`) and then laid the deploy + auth scaffolding around it: **ADR 0003** (deploy v0.1 + Postiz integration design + workstream-1 production readiness code), **ADR 0004** (agent auth + role-based API permissions; key issuance pending), Diátaxis docs reorg, brand visual identity locked from automaker artifacts, team skills ported (Jon + Cindi) and rewritten against the locked brand, release flow wired (release-tools → Discord), and story.md gains D8 — the explicit shape-of-success trajectory framing the studio is pushing toward.

What remains for v0.1 publication: **voice work (Josh's gate, owned by Josh, scheduled for "tomorrow"),** followed by content authoring, an N-post queue, and the homelab cutover per ADR 0002/0003. Everything that doesn't depend on voice has shipped or is designed.

**Why this work matters:** the system goes from "voice is data" to "voice is data + you can actually publish from it." Eight phases of architectural pivot landed in two days; the marketing site is live locally; the deploy contract is locked in design; agent identity has a real plumbing-level home. Voice is now the single remaining gate before the first publish.

## Background / Context

Coming into this session the repo had: Payload scaffolded (Phase 1–2), voice collections defined but unseeded, no content pipeline, no marketing site, no release flow, no agent auth, no team skills, no Diátaxis structure, partial visual identity (foundation §13 documented an indigo `#5E6AD2` that conflicted with the deployed-logo violet `#7c3aed`).

Coming out: full pipeline through Phase 8, deploy-ready Dockerfile + GHCR workflow, role-aware access on every collection, Jon + Cindi as plugin skills that pull voice context from the MCP server before drafting, marketing site renders four pages, release-tools workflow ready to fire on `v*` tag push.

The session also introduced several "design-locked, code-deferred" pieces — the Postiz integration contract (no webhooks → optimistic publish + reconciliation poll), per-agent MCP routing (deferred until Claude Code's skill-to-identity convention pins), and the community-arc operational gaps from story.md D8.

## Current State

### Shipped (merged to main)

- [x] **ADR 0001 phases 3–8** — seed scripts, voice endpoints, content pipeline collections, AI endpoints + corpus capture loop, TS MCP server, marketing site frontend
- [x] **ADR 0002** — homelab stack design (Proposed; concretized further by ADR 0003)
- [x] **ADR 0003** — deploy v0.1 + Postiz integration design + workstream-1 production readiness code (Dockerfile, GHCR workflow, Postgres adapter, MinIO storage plugin, /api/health, standalone Next output)
- [x] **ADR 0004** — agent auth + role-based API permissions (plumbing live, keys not yet issued — gates Cindi's corpus_capture until a key exists)
- [x] **Diátaxis docs reorg** — 30 markdown files across tutorials/how-to/reference/explanation/decisions/archive, with 6 new how-tos
- [x] **Brand visual identity** — logos + palette + typography reference doc; foundation §13 corrected to actual brand violet `#7c3aed`
- [x] **Tagline casing locked** — title-leading via new `tagline-casing` style rule (now 8 style rules)
- [x] **Team skills (Jon, Cindi)** at `.claude-plugin/skills/{jon,cindi}/SKILL.md` — rewritten against locked brand, all pre-rebrand voice violations dropped
- [x] **Release flow** — `.github/workflows/release.yml` wired to `protoLabsAI/release-tools@v1`; `docs/how-to/cut-a-release.md` walkthrough; Infisical project pointer documented
- [x] **Story.md D8** — explicit "shape of success" trajectory framing; community-arc operational gaps named

### Remaining (gated)

- [ ] **Voice dialing** — Josh's gate. Owned by Josh, not the agent.
- [ ] **First-publish content queue** — N posts approved before cutover triggers (ADR 0003)
- [ ] **ADR 0001 Phase 9** — retroactive content absorption + drip-feed scheduler
- [ ] **ADR 0003 workstream 2** — Postiz integration code (hook on Cuts.afterChange + reconciliation cron). Design locked; code waits.
- [ ] **ADR 0003 workstream 3** — homelab cutover (DNS flip, etc.)
- [ ] **Agent user creation + API key issuance** — operational step per `docs/how-to/agent-api-keys.md`. Until done: Cindi's `corpus_capture` returns 403.
- [ ] **Discord release channel** + `DISCORD_RELEASE_WEBHOOK` in Infisical → mirrored to GitHub Actions secrets
- [ ] **Community-arc operational gaps** (story.md D8) — `/community` page, derivative-work spotlight, "shape we're building toward" gesture on the marketing site

### Deferred (descoped, with reason)

- [x] **Per-agent MCP routing (`actingAs` arg)** — Deferred until Claude Code's skill-to-MCP identity propagation pattern is pinned externally. Implementing speculative routing risks throwaway code. Documented in ADR 0004 §6.
- [x] **Local Docker build verification** — Dockerfile is best-effort against Payload + Next standalone patterns. Iterate when actually deploying; not worth the multi-minute build now.
- [x] **First blog post draft** — drafted then pulled when Josh flagged voice isn't ready. No content ships until voice is locked.
- [x] **Tournament-series brand decision** — parked until ≥3 tournaments have shipped (foundation §14)
- [x] **Webhooks for Postiz** — Postiz public docs show no documented outbound webhooks. Polling + reconciliation is the chosen pattern (ADR 0003).

## Technical Approach

### Architecture patterns established

- **Spec-driven everything.** JSON Schema (draft-07) → JSON specs → Payload collections (mirroring the schemas) → composed system prompt via `/api/voice/context` → MCP server tools → agents. The same pipeline shape extends from voice to content (drafts/cuts/publications) to future agent identity.
- **Local-first dev, conditional prod.** SQLite + local file uploads for dev; auto-switch to Postgres + MinIO when `DATABASE_URI=postgres://...` and `S3_ENDPOINT`+`S3_BUCKET` are set. Single config file (`payload.config.ts`); behavior selected at boot.
- **Local API for static pages, HTTP for dynamic.** Marketing pages (`/`, `/work`, `/blog`, `/consulting`) use `getPayload({ config }).find()` directly — no HTTP, no auth, fast. Dynamic surfaces (agents calling tools) go through HTTP and respect role-based access.
- **Plumbing now, key issuance later.** ADR 0004 is the lead example: everything is built, but the system runs as today until Josh creates agent users + issues keys. No code change required at publish-point — just env vars get filled in.
- **Optimistic publish + reconciliation poll** for Postiz integration (no webhooks available). Same pattern likely transfers to other write-then-confirm external systems.

### Voice-first content discipline

Both team skills (Jon, Cindi) enforce a **first-action discipline**: pull `mcp__studio_brand__voice_context(surface=<id>)` before doing anything else. Don't infer the voice from training data; read it from the running studio-brand MCP server. Every draft. Every brief. This is the load-bearing constraint that makes voice-as-code actually act as voice.

### Append-only decision ledgers

`story.md` has its own decision ledger (D1–D8 now), `foundation.md` has a changelog (v3.10 now). All ADRs are numbered and dated. The pattern is intentional — every "why did we change X?" question has an answer dated to within the doc itself, not just `git log`.

### Optimistic publish

ADR 0003 workstream 2 chose **optimistic publish + reconciliation poll** for Postiz (Postiz has no documented webhooks). On Cut approval: Payload hook POSTs to Postiz, stores `external_id`, marks publication `scheduled`. A background cron in Payload (every 15min) polls `GET /posts` for scheduled publications past `scheduled_date`; transitions to `published`+`external_url` or `missed`. Replaceable later if webhooks land.

## Key Files and Documentation

### Decisions (ADRs)

| File | Purpose |
|---|---|
| `docs/decisions/0001-payload-cms-and-ts-consolidation.md` | Python → Payload pivot; the 10-phase plan |
| `docs/decisions/0002-studio-stack-payload-postiz-in-homelab.md` | Homelab stack design |
| `docs/decisions/0003-deploy-v0-1-and-postiz-integration.md` | Deploy v0.1 + Postiz contract + workstream-1 readiness |
| `docs/decisions/0004-agent-auth-and-permissions.md` | Agent auth + role matrix |

### Brand source-of-truth

| File | Purpose |
|---|---|
| `docs/reference/foundation.md` | Locked brand — v3.10. Wordmark, tagline, audience, V1-V9, P1-P8, lexicon |
| `docs/reference/voice-playbook.md` | Per-surface drafting templates |
| `docs/reference/visual-identity.md` | Logos, palette, typography, motion |
| `docs/reference/architecture.md` | Layering rationale |
| `docs/explanation/story.md` | The bet, cast, opposition, arc, community. D1-D8 ledger |
| `specs/voice/principles.json` | Source-of-truth — 17 principles |
| `specs/voice/lexicon.json` | Source-of-truth — 65 entries |
| `specs/voice/style.json` | Source-of-truth — 8 style rules |
| `specs/voice/surfaces/*.json` | Source-of-truth — 11 surfaces |
| `docs/assets/brand/*.svg` + `*.png` | Locked logos pulled from automaker |

### Code (apps/payload)

| File | Purpose |
|---|---|
| `apps/payload/src/payload.config.ts` | Main config — conditional db adapter, conditional S3, endpoints + collections + plugins |
| `apps/payload/src/collections/{Users,VoicePrinciples,LexiconEntries,StyleRules,SurfaceTemplates,CorpusEntries,Ideas,Outlines,Drafts,Cuts,Publications}.ts` | 11 collections, all role-aware |
| `apps/payload/src/lib/access.ts` | `hasRole(roles)`, `isOperator`, `voiceRead`, `canReadPipeline`, etc. |
| `apps/payload/src/lib/voice/renderSystemPrompt.ts` | TS port of the Python voice composer |
| `apps/payload/src/endpoints/{voice,ai,health}.ts` | `/api/voice/*`, `/api/ai/*`, `/api/health` |
| `apps/payload/src/seed/{index,voice}.ts` | `pnpm seed` — idempotent upserts from specs/voice/ |
| `apps/payload/src/app/(frontend)/{layout,page}.tsx` + `_components/{Nav,Footer}.tsx` + `styles.css` + `{blog,blog/[slug],consulting,work}/page.tsx` | The marketing site |
| `apps/payload/Dockerfile` + `.dockerignore` | Multi-stage prod image; standalone Next output |
| `apps/payload/.env.example` | Full env surface — core, storage, LLM, Postiz, agent auth |

### Code (apps/mcp-server)

| File | Purpose |
|---|---|
| `apps/mcp-server/src/index.ts` | 6 MCP tools: voice_context, voice_surfaces, voice_principles, voice_lexicon, voice_validate_surface, corpus_capture |
| `apps/mcp-server/src/payloadClient.ts` | HTTP client; honors `PAYLOAD_API_KEY` env (`Authorization: users API-Key <key>` header) |

### Skills (plugin-distributed)

| File | Purpose |
|---|---|
| `.claude-plugin/plugin.json` | Plugin manifest |
| `.claude-plugin/skills/jon/SKILL.md` | GTM strategist — briefs, not copy |
| `.claude-plugin/skills/cindi/SKILL.md` | Content writer — drafts against surfaces, captures corpus pairs |
| `.claude-plugin/skills/README.md` | Index + flow diagram |

### CI / Ops

| File | Purpose |
|---|---|
| `.github/workflows/payload-image.yml` | GHCR push on main when payload/, schemas/, specs/ change |
| `.github/workflows/release.yml` | Tag-push (`v*`) → release-tools → Discord |
| `.mcp.json` | Wires the TS MCP server to Claude Code |

### How-tos (Diátaxis)

| File | Purpose |
|---|---|
| `docs/tutorials/your-first-on-brand-draft.md` | 15-min end-to-end walkthrough |
| `docs/how-to/run-the-stack.md` | Boot Payload, seed, verify |
| `docs/how-to/add-a-voice-spec.md` | Add principles, lexicon, style, surfaces |
| `docs/how-to/use-the-mcp-tools.md` | Drive studio-brand from Claude Code |
| `docs/how-to/agent-api-keys.md` | Create agent users + issue keys |
| `docs/how-to/cut-a-release.md` | Tag + Discord + Infisical |

### Memory

User memory (auto-loaded across sessions) at `/Users/kj/.claude/projects/-Users-kj-dev-studio-content/memory/`. New entries from this session: `reference_contact_emails.md` (`hello@protolabs.consulting` is the contact, not `.studio`), `reference_infisical_project.md` (project ID `<infisical-project-id>-...`).

## Acceptance Criteria

For the **v0.1 publish** to land:

- [ ] Voice dialed in (Josh's gate)
- [ ] `pnpm seed` re-run after voice changes (idempotent, updates by stable identifier)
- [ ] Agent users + API keys issued (`docs/how-to/agent-api-keys.md`)
- [ ] N approved posts queued in Publications (ADR 0003 cutover trigger; N > 1 per Josh)
- [ ] Discord release channel + webhook in Infisical + mirrored to GitHub Actions secrets
- [ ] Homelab `stacks/studio/` deployed per ADR 0002 + 0003
- [ ] DNS cutover (protolabs.studio A record → homelab WAN IP)
- [ ] `v0.1.0` tag pushed → release-tools workflow fires → Discord embed lands

For the **next session's autonomous work** (no voice gate):

- [ ] Community-arc operational gaps (story.md D8): `/community` page, derivative-work spotlight surface, "shape we're building toward" gesture
- [ ] Optional: spike ADR sketching registry + agent-identity extensions

## Open Questions / Considerations

- **Per-agent MCP routing (`actingAs`)** — held until Claude Code's skill-to-MCP identity propagation convention is pinned. If/when that pattern shows up in external Claude Code docs, the deferred code in ADR 0004 §6 unblocks.
- **Infisical → GitHub Action upgrade** — currently we mirror two secrets manually. Switching to the Infisical GitHub Action gives single-source-of-truth at the cost of issuing a machine identity for the studio-brand project. Probably worth doing once secret rotation becomes routine; deferred until then.
- **Publication.cut field requirement** — currently required at create-time. For purely retroactive Publications (Phase 9 backdated content with no Cut), this becomes inconvenient. Options: (a) make `cut` optional, (b) auto-create a placeholder Cut, (c) split Publications into a "directly-authored" and "pipeline-produced" subtype. Decision deferred until Phase 9 actually starts.
- **Tournament series direction** — parked until ≥3 tournaments have shipped (foundation §14). Don't pre-commit branded property vs episodic.
- **The `actingAs` problem might also be solvable client-side** — if Cindi's skill is the one calling the MCP tool, the skill itself could pass its identity as an argument. Worth thinking about once we have multiple skills calling the same MCP server in production.

## Next Steps

For the next agent session, in order:

### If Josh has dialed voice

1. **Re-seed the voice collections** (`cd apps/payload && pnpm seed`). Verify the changes show up in `/api/voice/context`.
2. **Smoke-test the team skills** — invoke `/jon` for a brief, then `/cindi` to draft against a surface. Confirm the new voice flows through cleanly.
3. **Create the first agent user** in `/admin` (Cindi, role=cindi, generate API key, save to Infisical + `.env.local`).
4. **Restart the MCP server** so it picks up `PAYLOAD_API_KEY`. Verify `mcp__studio_brand__corpus_capture` works end-to-end with a real LLM-drafted-then-edited piece.
5. **Begin the N-post queue** — N approved posts in Publications before cutover. Per ADR 0003.
6. **Set up the Discord release channel** + webhook → Infisical → GitHub Actions secrets. Per `docs/how-to/cut-a-release.md`.
7. **Plan the cutover** per ADR 0002 / 0003 workstream 3.

### If Josh has NOT dialed voice

1. **Build the community-arc gaps** from story.md D8:
   - `/community` page on the marketing site (mirrors the visual identity of `/work` and `/consulting`)
   - "Join the build" CTA at the bottom of `/`
   - A "shape we're building toward" gesture — short prose paragraph + link out, somewhere prominent on `/`
2. **Spike a small ADR sketching the registry + agent-identity extensions** — the architecture pattern surfaced when Josh shared the OpenClaw-style ecosystem reference. Doesn't have to be long; protects against drift if those become real substrates.
3. **(Optional, stretch)** prep the Infisical GitHub Action upgrade — draft the workflow change + the machine-identity provisioning steps.

### Things NOT to do

- **Don't author blog content.** Voice gates. Josh's call when ready.
- **Don't deploy to homelab.** Gated on voice + N posts queued.
- **Don't bump version numbers.** "Start versioning at the next publish point" — versions stay as-is until the first tag.
- **Don't add new monetization angles or alt content strategies.** Reject by default per `feedback_reject_alt_strategies.md` memory + foundation §11.
- **Don't draft anything without first pulling `mcp__studio_brand__voice_context()`.** Even one-off prose for the README. The system is the voice.

## Session metadata

- **Commits this session:** 31, all merged to `main`, all pushed to `origin`.
- **Working tree:** clean.
- **HEAD = origin/main:** `89d2a2e`.
- **Dev server:** PID 83701, port 3000. All endpoints 200; content-pipeline endpoints 403 (intentional cliff per ADR 0004).
- **Typecheck:** clean across the workspace.
- **Production build:** verified (`pnpm build` succeeds; standalone Next output at `.next/standalone/apps/payload/server.js`).

## See also

- `docs/README.md` — Diátaxis entry point
- `docs/decisions/` — all four ADRs
- Predecessor handoffs `001` and `002` for the pre-pivot bootstrap context
