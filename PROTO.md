# PROTO.md — protoContent agent-instructions

Canonical grounding document for all agents and tools operating in this repository.

## Stack

| Path | Runtime | Role |
|---|---|---|
| `apps/payload/` | TypeScript + Next.js + Payload CMS | Active marketing hub. Brand voice as collections, content pipeline as collections, marketing site as Next.js routes. |
| `apps/mcp-server/` | TypeScript (MCP) | MCP server exposing voice-context and corpus-capture tools. `.mcp.json` points at it via `pnpm --filter @protolabsai/mcp-server start`. |
| `packages/` | TypeScript | Shared packages (`@protolabsai/ui`, `@protolabsai/design`, `@protolabsai/vitepress-theme`). |
| `legacy/packages/` | Python (uv workspace, FastAPI) | Retired 2026-05-20. voice-core / voice-server / notes-server / corpus-core / mcp-server. Preserved for reference. |
| `schemas/` | JSON Schema draft-07 | Source of truth for all data shapes. Domains: `voice/`, `lab/`, `notes/`, `corpus/`. |
| `specs/` | JSON | Concrete instance data validating against schemas. Domains: `voice/` and `lab/` (`model-cards/`, `suites/`, `benchmark-results/`, `experiments/`). |
| `corpus/` | JSONL (git-ignored) | Training signal entries. |
| `benchmarks/` | language-agnostic | Voice and quality benchmarks. |
| `docs/` | Markdown (VitePress) | Documentation site. |

**Architecture in one sentence:** `schemas/` → `specs/` → `apps/payload/src/collections/*` (Payload collections mirroring schemas) → marketing site + admin + custom endpoints + MCP.

Two data domains are live today: **`voice/`** (brand voice principles, lexicon, and per-surface drafting context) and **`lab/`** (the inference-lab data feed — `model-cards`, `suites`, `benchmark-results`, `experiments`; rendered at `/lab`). Both are validated by their schemas under `schemas/` and instantiated in `specs/`.

## Build / run / test

```bash
pnpm install                                                      # install workspace
pnpm dev                                                          # run Payload (admin at /admin)
pnpm typecheck                                                    # typecheck everything
pnpm -r --if-present test                                         # run workspace tests
pnpm ci                                                           # run the whole CI gate locally (see below)
```

Requires **Node.js 22+** and **pnpm 10+** (root `package.json` engines are `node >=22.0.0`, `pnpm >=10.0.0`; `packageManager` pinned at `pnpm@10.12.1`). CI runs Node 22 and pnpm 10.12.1 — match those locally.

**`pnpm ci` is the local CI-equivalent.** It reproduces the required `check` job in `.github/workflows/ci.yml`, running four steps in order and stopping at the first failure:

```bash
pnpm -r typecheck            # 1. typecheck every workspace package (the load-bearing check)
pnpm sync:assets:check       # 2. brand-asset drift — re-syncs docs/assets/brand and fails on any diff
pnpm plugin-kit:check        # 3. plugin-kit drift — rebuilds packages/ui/dist/plugin-kit.css and fails on any diff
pnpm -r --if-present test    # 4. workspace tests (--if-present: packages without a suite are skipped)
```

Run `pnpm ci` before opening a PR; a green run here is what the required gate green means.

Additional scripts (from root `package.json`):

```bash
pnpm build                                                        # build all packages
pnpm lint                                                         # lint all packages (not yet run in CI)
pnpm sync:assets                                                  # regenerate the brand-asset mirror in docs/assets/brand
pnpm sync:assets:check                                            # verify brand assets mirror is in sync
pnpm plugin-kit:check                                             # verify plugin-kit.css bundle is in sync
```

## Conventions

- **JSON Schema draft-07.** Do not mix drafts.
- **Snake_case** everywhere in Python and JSON (not camelCase). TypeScript uses idiomatic camelCase.
- **Slug pattern:** `^[a-z0-9][a-z0-9-]{0,62}[a-z0-9]$` (anchored both ends).
- **`additionalProperties: false`** on schema objects by default.
- **One README per significant directory.**
- **Language-agnostic artifacts** (`schemas/`, `specs/`, `corpus/`, `benchmarks/`, `docs/`) live at the root and survive runtime migrations.
- **No direct pushes to `main`.** Every change lands via PR → CI `check` green (required) → merge → branch auto-deletes.
- **Changesets** are required for publishable package changes. `@protolabsai/payload` and `@protolabsai/mcp-server` are ignored (not published).

## Brand voice (summary)

Full rules live in `specs/voice/principles.json` + `specs/voice/lexicon.json`. This is a summary — **always pull voice context via MCP before drafting content.**

### Non-negotiable

- **Tagline:** *We build systems that build themselves.*
- **V1. Specific over abstract** — name the tradeoff, the metric, the failure mode.
- **V2. Verbs over adjectives.** "Ships," "merges," "verifies." Not "powerful," "revolutionary."
- **V7. Mechanics over feelings.** Start with the thing. No "We're excited to announce."
- **V9. Assume competence** on free practitioner surfaces. Never define what the audience already knows.
- **P4. The wordmark is sacred:** `protoLabs.studio` (lowercase p, capital L, dot is part of the wordmark).
- **P6. De-center the founder.** Foreground work + team + community.
- **P7. Patterns over products (open core).** MIT, free to fork; paid layers ride on top.
- **P8. Open core, paid edges.** Core is never paywalled. Revenue from gated premium features, hosted version, paid courses. PWYW + donations stay alongside. Compulsion mechanics rejected.

### Forbidden lexicon

`AI-powered`, `revolutionary`, `next-gen`, `cutting-edge`, `state-of-the-art`, `supercharge`, `unlock`, `10x`, `transforming`, `just / simply / easily`, `Hey guys`, `humbled to announce`, `buckle up`, `blow your mind`.

### Audience registers

- **Free practitioner surfaces** (README, breakdowns, release notes, social) → peer-voice, V9 applies. No hand-holding.
- **Paid learner surfaces** (courses, build-your-own-system guides) → teaching-voice. Explanation is the product.

### Available surfaces

`specs/voice/surfaces/*.json`. Free: `twitter-single`, `twitter-thread`, `youtube-intro`, `youtube-outro`, `blog-opening`, `release-notes`, `readme-hero`, `discord-announcement`, `reddit-comment`, `reddit-submission`, `linkedin`, `substack`, `huggingface-post`. Paid: `course-lesson`, `sales-page`.

### Adding a spec

1. Find the schema in `schemas/<domain>/<thing>.schema.json`.
2. Drop the JSON in `specs/<domain>/`.
3. Re-seed Payload: `cd apps/payload && pnpm seed` (idempotent — upserts by stable identifier).
4. Update the human-readable mirror in `docs/reference/` if affected.

### Monetization / content evaluation

Default to NO for anything outside the v5 model (foundation.md §§2–11 + V1–V12 + P1–P8). Explicitly rejected: compulsion/dark-pattern monetization, paywalling the open core, sponsored content, founder-thirst, algorithm-chasing, influencer-loop tactics, mascots.

## Use real source — never fabricate

Always read from the actual spec files, schemas, and collections in this repo. Never fabricate a lookalike or infer the voice from memory. Pull voice context via MCP:

- `mcp__studio_brand__voice_context(surface=<id>)` → composed system prompt for drafting.
- `mcp__studio_brand__voice_surfaces()` → list of registered surfaces.
- `mcp__studio_brand__corpus_capture(...)` → bank training signal (entries land in `corpus/data/`, git-ignored).

## Git flow

```
branch → push → open PR → CI `check` green (required) → merge → branch auto-deletes
```

- `ci.yml` — required `check` gate: `pnpm typecheck` + `pnpm sync:assets:check` + `pnpm plugin-kit:check` + `pnpm -r --if-present test` (Node 22 / pnpm 10.12.1). Run all four locally at once with `pnpm ci`.
- `changeset-check` — blocks PRs that change publishable packages without a changeset.
- `protopatch-review.yml` — advisory AI review (non-blocking).
- CodeRabbit — second advisory review (non-blocking).

## Release flow

Pushing a `v*` tag fires `.github/workflows/release.yml`: LLM-summarized changelog → Discord release channel + canonical GitHub Release. Uses `protoLabsAI/release-tools`. Required secrets: `GATEWAY_API_KEY` + `DISCORD_RELEASE_WEBHOOK`.

## Studio team skills

- **`/jon`** — GTM strategist. Writes briefs, runs positioning checks, sequences channels.
- **`/cindi`** — Content writer. Drafts against a specific surface; captures ai-draft / human-edited pairs.
- **`/beads`** — Running work tracker. High-level operator + agent work.
- **`rabbit-hole`** — Research + retrieval (`rh` CLI). Web search, recall, deep research, ingest.

Definitions at `.claude-plugin/skills/{jon,cindi,beads,rabbit-hole}/SKILL.md`.

## Where to read more

- [`README.md`](README.md) — full repo overview
- [`docs/explanation/story.md`](docs/explanation/story.md) — the bet, the cast, the opposition, the arc
- [`docs/explanation/portfolio.md`](docs/explanation/portfolio.md) — six-substrate map across all studio repos
- [`docs/reference/architecture.md`](docs/reference/architecture.md) — layering rationale
- [`docs/reference/foundation.md`](docs/reference/foundation.md) — brand commitments
- [`docs/reference/voice-playbook.md`](docs/reference/voice-playbook.md) — per-surface drafting templates
- [`docs/explanation/voice-lineage.md`](docs/explanation/voice-lineage.md) — what the voice inherits
- [`docs/decisions/`](docs/decisions/) — numbered ADRs
- [`docs/tutorials/`](docs/tutorials/) — learning-oriented walkthroughs
- [`docs/how-to/`](docs/how-to/) — task-oriented recipes
- [`apps/*/README.md`](apps/) — per-package docs
- [`handoffs/`](handoffs/) — chronological transition snapshots
