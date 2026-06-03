# protoContent — agent context

You are working in the **brand & content system for protoLabs.studio**. Read [`README.md`](README.md) for the full overview; this file is the agent-focused shortlist.

## Architecture in one sentence

`schemas/` (JSON Schema draft-07) → `specs/` (concrete data) → `apps/payload/src/collections/*` (Payload collections mirroring the schemas) → marketing site + admin + custom endpoints + MCP.

**The repo is mid-pivot.** Python implementation is in `legacy/`; the Payload app at `apps/payload/` is the active substrate. See `docs/decisions/0001-payload-cms-and-ts-consolidation.md` for the full ADR.

## When you generate or edit content

**Always pull voice context first.** Don't infer the voice — read it from the spec. Via MCP:

- `mcp__studio_brand__voice_context(surface=<id>)` → composed system prompt. Use this as the system prompt to any LLM call drafting protoLabs.studio content.
- `mcp__studio_brand__voice_surfaces()` → discoverability — list of registered surfaces.

Available surfaces (see `specs/voice/surfaces/*.json`):

- **Free practitioner surfaces** (peer-voice, V9 applies): `twitter-single`, `twitter-thread`, `youtube-intro`, `youtube-outro`, `blog-opening`, `release-notes`, `readme-hero`, `discord-announcement`, `reddit-comment`, `reddit-submission`, `linkedin`, `substack`.
- **Paid learner surfaces** (teaching-/sales-voice, V9 lifts — v5): `course-lesson`, `sales-page`.

## Audience (§3) — two registers since v5

**v5 opened the gates.** There is no longer a single exclusion filter. We serve **two audiences on two surfaces:**

- **Free practitioner surfaces** (README, breakdowns, release notes, social) → **peer-voice, assume competence (V9).** The old three tests still describe this register: don't explain context/tokens, treat quickstart+code+docs as the whole onramp, expect them to read raw CLI/JSON. No hand-holding *here*.
- **Paid learner surfaces** (courses, build-your-own-system guides, the hosted product) → **teaching-voice.** Explaining the basics is the product. Hand-holding here is correct, not a violation. V9 does not apply.

**The discipline:** know which surface you're drafting for, and never blur them — teaching-voice on a practitioner surface reads as condescension to peers; peer-gatekeeping on a learner surface kills what they paid for. The open-source code still has no audience filter — anyone can fork it. (See foundation.md §3 + changelog v5.0.)

## Voice — the load-bearing rules

Full set lives in `specs/voice/principles.json` + `specs/voice/lexicon.json`. The non-negotiables:

- **Tagline:** *We build systems that build themselves.*
- **V1. Specific over abstract** — name the tradeoff, the metric, the failure mode.
- **V2. Verbs over adjectives.** "Ships," "merges," "verifies." Not "powerful," "revolutionary."
- **V7. Mechanics over feelings.** "We're excited to announce" is banned. Start with the thing.
- **V9. Assume competence.** Audience is operating where we operate. Never define what the audience already knows.
- **No techbro register.** Forbidden by lexicon: `AI-powered`, `revolutionary`, `next-gen`, `cutting-edge`, `state-of-the-art`, `supercharge`, `unlock`, `10x`, `transforming`, `just / simply / easily`, `Hey guys`, `humbled to announce`, `buckle up`, `blow your mind`.
- **No explainer prefaces — on practitioner surfaces.** "For those unfamiliar…," "If you're new to…," "Let's start with the basics," "A quick primer on…" — V9 violations on the free peer-facing surfaces. On paid learner surfaces (courses/guides), explanation is the product and this ban lifts.
- **P6. De-center the founder.** No "Three years deep in agentic AI" narratives. Foreground work + team + community.
- **P4. The wordmark is sacred:** `protoLabs.studio` (lowercase p, capital L, dot is part of the wordmark).
- **Engine name:** `protoMaker` external, `Automaker` internal-codename only.
- **P7. Patterns over products (open core).** Open-source infrastructure ships as **patterns to study and steal** — MIT, free to fork; the open core stays open. Paid layers (hosted version, premium features, guided courses) ride on top. No roadmaps owed to free forks; smoothing for newcomers is now a paid product, not a refusal.
- **P8. Open core, paid edges.** The core is never paywalled — you can always fork the substrate. Revenue comes from the edges: gated/licensed premium features, a hosted/managed version, paid courses, the experiences. **PWYW + donations stay alongside** the paid paths. Still rejected: paywalling the core, and *compulsion* mechanics (dark-pattern upsells, manufactured scarcity, FOMO countdowns). Honest paid tiers: in. Manipulation: out.

## When asked to evaluate a new monetization or content idea

**Default to NO for anything outside the v5 model.** The brand is locked at **v5.0** (foundation.md §§2–11 + V1–V12 + P1–P8). The v5 model *permits* honest paid tiers, licenses, gated premium/hosted features, and paid teaching (open core, paid edges — P8). Still on the explicit-rejection list (`foundation.md` §11 "What we reject"): **compulsion/dark-pattern monetization** (manufactured scarcity, FOMO, dark-pattern upsells — *not* honest payment), paywalling the open core, sponsored content, hand-holding *on the free practitioner surfaces*, founder-thirst, algorithm-chasing, influencer-loop tactics, mascots. If a proposal isn't clearly inside the v5 model, still default to no — surface the conflict, let Josh override.

## When you capture training signal

Every on-brand piece of content is signal for eventual distribution fine-tuning. **Bank it as you go.**

- `mcp__studio_brand__corpus_capture(output=<final>, origin="human-written", surface=<id>, ...)`
- For AI-drafted-then-human-edited content (the most valuable pair), set `origin="ai-draft-human-edited"` and `previous_output=<your draft>`.

Entries land in `corpus/data/<voice_spec_revision>/entries.jsonl`. Git-ignored. Don't try to read or write the JSONL directly — use the MCP tool.

## Adding a new spec (voice surface, lexicon entry, principle, style rule)

1. Find the schema in `schemas/<domain>/<thing>.schema.json`.
2. Drop the JSON in `specs/<domain>/`.
3. Re-seed Payload: `cd apps/payload && pnpm seed` (idempotent — upserts by stable identifier). That's the **local** DB; to make it live in **prod**, seed the prod DB after the image rebuilds — see [`docs/how-to/seed-the-voice-db.md`](docs/how-to/seed-the-voice-db.md).
4. Update the human-readable mirror in `docs/reference/` (foundation, voice-playbook) if affected.
5. For the legacy Python validate path: `cd legacy && uv run voice-validate <path>`. Optional; the JSON-Schema validation still works there.

Full walkthrough at `docs/how-to/add-a-voice-spec.md`.

## Conventions

- **JSON Schema draft-07.** Don't mix drafts.
- **Slugs:** `^[a-z0-9][a-z0-9-]{0,62}[a-z0-9]$` (anchored both ends).
- `additionalProperties: false` on objects by default.
- **Snake_case** everywhere in Python and JSON (not camelCase).
- One README per significant directory.

## Quick commands

```bash
pnpm install                                                      # install workspace
pnpm dev                                                          # run Payload (admin at /admin)
pnpm typecheck                                                    # typecheck everything
pnpm test                                                         # run workspace tests
```

Requires **Node.js 22+** and **pnpm 9+**.

## Stack — current state

| Path | Runtime | Role |
|---|---|---|
| `apps/payload/` | TypeScript + Next.js + Payload CMS | **Active marketing hub.** Brand voice as collections, content pipeline as collections, marketing site as Next.js routes. |
| `legacy/packages/` | Python (uv workspace, FastAPI) | **Retired 2026-05-20.** voice-core / voice-server / notes-server / corpus-core / mcp-server. Preserved for reference. |
| `schemas/`, `specs/`, `corpus/`, `benchmarks/`, `docs/` | language-agnostic | Unchanged. The contract + data + docs survive the migration. |

See `docs/decisions/0001-payload-cms-and-ts-consolidation.md` for the pivot rationale + the revised implementation order. The TS MCP server is live at `apps/mcp-server/` — `.mcp.json` points at it via `pnpm --filter @protolabsai/mcp-server start`. The legacy Python FastMCP is preserved in `legacy/packages/mcp-server/` for reference only.

## Git flow — main is protected

**No direct pushes to `main` (admins included).** Every change lands via PR:

```
branch → push → open PR → CI `check` green (required) → merge → branch auto-deletes
```

- **`ci.yml`** — the required gate: `pnpm typecheck` + test (`--if-present`). Must pass before merge.
- **`protopatch-review.yml`** — advisory AI review via protoPatch (`gateway` provider → LiteLLM). Posts a QA-audit PR comment. Non-blocking.
- **CodeRabbit** (org app) — second advisory review on every PR. Non-blocking.
- Branch protection also requires the branch be up-to-date, blocks force-push + deletion.

Cosmetic one-liners can still be PR'd quickly (CI is fast); there's no way around the PR — direct `git push` to main is rejected. Lint is NOT yet in CI (`apps/payload`'s `next lint` is unconfigured + interactive); configuring ESLint is a follow-up.

## Release flow

protoContent uses [`protoLabsAI/release-tools`](https://github.com/protoLabsAI/release-tools) like every other studio repo. Pushing a `v*` tag (tags bypass branch protection) fires `.github/workflows/release.yml`, which (1) runs the LLM-summarized changelog through the gateway → Discord release channel, and (2) creates the canonical **GitHub Release** with auto-generated notes.

Required repo secrets: `GATEWAY_API_KEY` + `DISCORD_RELEASE_WEBHOOK`. Walkthrough at `docs/how-to/cut-a-release.md`. First release (v0.1.0) is gated on voice landing + a queue of approved content (per ADR 0003).

## Studio team skills

This repo ships team skills that already know the locked brand. Invoke when the task fits:

- **`/jon`** — GTM strategist. Writes briefs (not copy), runs positioning checks, sequences channels. Use for "what should we publish about X and where."
- **`/cindi`** — Content writer. Drafts against a specific surface; captures ai-draft / human-edited pairs to the corpus. Use for "draft X for surface Y."
- **`/beads`** — Running work tracker (beads_rust). Use for high-level operator + agent work that persists between sessions — voice gates, ops, watch items, decisions pending. *Not* for technical/architectural state (that's `handoffs/` + ADRs) and *not* for content state (that's the Payload pipeline).
- **`rabbit-hole`** — Research + retrieval tool (the `rh` CLI). Web search, recall over the ingested corpus, multi-step deep research, and ingest (parse/transcribe URLs/PDFs/audio/video). The agent shells out to `rh` (on PATH); it grounds work and feeds the idea miner's media path. Not a content-team skill — no voice context.

The first three pull voice context via the protoContent MCP server when relevant. Definitions at `.claude-plugin/skills/{jon,cindi,beads,rabbit-hole}/SKILL.md`. New skills land as sibling subdirectories.

`/standup` in this repo automatically surfaces beads (`br ready` + in-progress) as a section in the report. If standup identifies running work that should be a bead but isn't, it creates the bead before reporting.

## Where to read more

- [`README.md`](README.md) — full repo overview, what's where
- [`docs/explanation/story.md`](docs/explanation/story.md) — **the bet, the cast, the opposition, the arc.** Generation-side counterpart to foundation. Read this before drafting anything narrative.
- [`docs/explanation/portfolio.md`](docs/explanation/portfolio.md) — the six-substrate map across all studio repos
- [`docs/reference/architecture.md`](docs/reference/architecture.md) — layering rationale inside this repo
- [`docs/reference/foundation.md`](docs/reference/foundation.md) — brand commitments (the rejection side)
- [`docs/reference/voice-playbook.md`](docs/reference/voice-playbook.md) — per-surface drafting templates
- [`docs/explanation/voice-lineage.md`](docs/explanation/voice-lineage.md) — what the voice inherits from the pre-rebrand essays, and what it drops
- [`docs/decisions/`](docs/decisions/) — numbered ADRs (current: `0001-payload-cms-and-ts-consolidation.md`, `0002-studio-stack-payload-postiz-in-homelab.md`)
- [`docs/tutorials/`](docs/tutorials/) — learning-oriented walkthroughs (start at `your-first-on-brand-draft.md`)
- [`docs/how-to/`](docs/how-to/) — task-oriented recipes (`run-the-stack.md`, `use-the-mcp-tools.md`, `add-a-voice-spec.md`)
- [`apps/*/README.md`](apps/) — per-package docs (`payload/`, `mcp-server/`)
- [`handoffs/`](handoffs/) — chronological transition snapshots
