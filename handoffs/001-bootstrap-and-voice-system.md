# Handoff: studio-brand bootstrap + voice-as-code system

**Date**: 2026-05-19
**Handoff Number**: 001
**From**: this host (`/Users/kj/dev/studio-content`)
**To**: continuation host (next agent picking up the work)

---

## Overview

This is the **initial buildout** of `studio-brand` — the brand & content strategy monorepo for **protoLabs.studio**. The work covers two arcs:

1. **Brand foundation in docs** — voice, positioning, products, content strategy, voice playbook with per-surface templates. Source-of-truth markdown.
2. **Voice as code** — a spec-driven Python system (schemas → specs → core lib → HTTP server) that turns the brand voice into something agents and tools consume programmatically. Pattern adapted from [`protoLabsAI/protoLedger`](https://github.com/protoLabsAI/protoLedger).

Both are live, tested, and pushed to `protoLabsAI/studio-brand` on `main`. The next host should clone, `uv sync --all-packages`, and pick up from the deferred-work list.

## Background / Context

### Why this repo exists

- protoLabs.studio is splitting brand/content concerns out of the engine repo (`~/dev/automaker`, GitHub `protoLabsAI/protoMaker`). The legacy brand bible at `automaker/docs/internal/protolabs/brand.md` is being migrated here; this repo supersedes it.
- The brand outgrew living inside the engine. Going forward: **protoMaker repo = engine/product/code**, **studio-brand repo = brand/voice/content/visual identity/community**.

### Why spec-driven

- Pattern from protoLedger: schemas as source of truth, hand-written + draft-07; small core lib + HTTP server.
- Goal stated by Josh: "everything spec driven and api transported so that we can wrap harnesses to test and iterate on easily."
- Long-term direction: **bank corpus data now for future Distribution Fine-Tuning** ([rosmine.ai thesis](https://rosmine.ai/2026/05/18/fixing-llm-writing-with-distribution-fine-tuning/)). DFT trains the *distribution* of model outputs, killing the SFT tells ("—", "it's not X, it's Y", "delve"). Capture-first is the principle: every on-brand draft we ship between now and the fine-tune is training signal that gets thrown away if not captured.

### Locked direction (don't second-guess without explicit re-decision)

- **Wordmark:** `protoLabs.studio` — dot is part of the wordmark, not punctuation.
- **Tagline:** "We build systems that build themselves."
- **Audience:** "non-douche people who like technology."
- **Engine names:** `protoMaker` (public) / `Automaker` (internal codename, code only).
- **Strategy:** build → deploy → engage → repeat. Audience-first, no early monetization.
- **Founder-positioning:** **de-centered** (north-star P9). The brand foregrounds work/team/community over founder mythology.
- **Channel priority:** YouTube hero, GitHub second, Reddit, Discord, Twitter as distribution surface — *inverted* from the legacy brand bible.
- **Visual identity tokens:** Geist Sans+Mono, OKLCH, violet accent hue 265, 6px radius, dark-mode-first, no glass morphism, no bounce. Logo design itself is greenfield.
- **Operating guidelines:** No in-house 3D animation, 2D pixel art default, educational > polished.
- **Personas (Quinn, AVA, Jon, Cindi, …):** internal to protoMaker, **out of scope for the brand**.

## Current State

### What's complete

- [x] Monorepo bootstrap — uv workspace, Python 3.12, ruff config, `protoLabsAI/studio-brand` remote
- [x] Brand foundation doc (`docs/brand/foundation.md`) — wordmark, tagline, purpose, audience, positioning, personality, V1–V8 voice principles, P1–P9 north-star principles, tone spectrum, lexicon, voice-in-action, visual identity, operating guidelines, rebrand notes
- [x] Brand companions — `products.md`, `source-signals.md`, `content/strategy.md`
- [x] Voice playbook (`docs/brand/voice-playbook.md`) — 10 surface templates with on/off-voice + diagnoses, cheat sheet, drafting workflow
- [x] **Voice-as-code stack (`cde4324`)**:
  - JSON Schemas (draft-07) at `schemas/voice/{principle, lexicon-entry, surface-template}.schema.json`
  - Specs at `specs/voice/{principles.json (17), lexicon.json (~40), surfaces/twitter-single.json}`
  - `packages/voice-core` — Pydantic models, loader, `system_prompt` renderer, `voice-validate` CLI (4 tests)
  - `packages/voice-server` — FastAPI with 7 endpoints incl. `/v1/voice/context?surface=<id>` (12 tests)
  - `docs/dev/architecture.md` — layering rationale
- [x] **Corpus scaffold (`a45b22b`)**:
  - `schemas/corpus/entry.schema.json` — training-data shape per the DFT paper format
  - `corpus/README.md` + `corpus/example.jsonl` — purpose + format demo
  - `.gitignore` excludes `corpus/data/` so actual entries don't get committed
- [x] All work pushed to `origin/main`. Working tree clean. 16/16 tests passing.

### What's deferred (the next-up list)

- [ ] **Port the remaining 9 surfaces** from voice-playbook §3 into `specs/voice/surfaces/`: twitter-thread, youtube-intro, youtube-outro, blog-opening, release-notes, readme-hero, discord-announcement, reddit-comment, reddit-submission, linkedin. Mechanical work.
- [ ] **Benchmark runner.** Scaffold + one example dir live (`benchmarks/voice-twitter-single-release/prompt.md`); `run.sh` and graded comparison not implemented. Open question: rubric grading vs. LLM-as-judge.
- [ ] **Corpus capture pipeline.** Schema in place, producers not. Open questions: `POST /v1/corpus/entries` server route vs. CLI; storage backend (local/S3/Postgres); pairing for `ai-draft-human-edited`.
- [ ] **Step 3 — content creation pipeline.** Not started. Adopt/evolve/replace the existing protoMaker LangGraph pipeline at `libs/flows/src/content/`?
- [ ] **Additional renderers** (markdown / CLAUDE.md-style) for voice-core. Easy when needed.
- [ ] **MCP shim** on top of voice-server. Layer in when a Claude Code agent needs it.

## Technical Approach

The pattern, four layers bottom-up:

```
schemas/      JSON Schema (draft-07) — language-agnostic contract
specs/        Concrete JSON instances — the actual data
voice-core/   Python lib — Pydantic models mirror schemas, loader, renderers
voice-server/ FastAPI — HTTP transport for any-language consumers
```

Consumers (benchmarks, agents, content drafting tools) target the HTTP API. The Python lib is available for in-process tools that want to skip the network.

**Why this layering matters for the handoff:** when adding *new* domains (products, assets, content templates, scheduling), follow the same shape. Don't invent a parallel architecture per domain. See [memory: project-architecture-pattern](#memory-files-saved) for the full convention.

**Conventions to keep:**
- JSON Schema **draft-07** (matches protoLedger).
- Slugs: `^[a-z0-9][a-z0-9-]{0,62}[a-z0-9]$` (anchored).
- `additionalProperties: false` by default. Strictness > flexibility.
- One README per significant directory.
- When schemas change: update Pydantic models + existing specs + docs mirror **in the same commit**.

## Key Files and Documentation

### Read first (in this order)

| File | Purpose |
|------|---------|
| `README.md` | Layered overview + quickstart commands |
| `docs/dev/architecture.md` | Why the layers exist and the protoLedger pattern adaptation |
| `docs/brand/foundation.md` | Brand source-of-truth in human prose |
| `docs/brand/voice-playbook.md` | 10 surface templates — the queue for spec migration |
| `docs/brand/products.md` | Naming conventions for protoMaker / experiments / personas-are-out-of-scope |
| `docs/content/strategy.md` | Channel priority, pillars, cadence, Postiz noted as scheduler |
| `corpus/README.md` | DFT direction + capture-pipeline open questions |

### Code surface

| File | Purpose |
|------|---------|
| `schemas/voice/*.schema.json` | Voice data contracts |
| `schemas/corpus/entry.schema.json` | Training data shape |
| `specs/voice/*.json` | The actual voice data |
| `packages/voice-core/src/voice_core/models.py` | Pydantic models (mirror the schemas by hand) |
| `packages/voice-core/src/voice_core/loader.py` | Reads `specs/voice/` into `VoiceConfig` |
| `packages/voice-core/src/voice_core/renderers/system_prompt.py` | The hero: composes a VoiceConfig into an LLM system prompt |
| `packages/voice-core/src/voice_core/validate.py` | `voice-validate` CLI for spec validation |
| `packages/voice-server/src/voice_server/main.py` | FastAPI app + lifespan |
| `packages/voice-server/src/voice_server/routes/voice.py` | All 6 voice routes |
| `benchmarks/voice-twitter-single-release/prompt.md` | Example showing the benchmark shape (runner unbuilt) |

### Memory files saved

The next host should have access to the memory files at `~/.claude/projects/-Users-kj-dev-studio-content/memory/`:

| Memory | Type | Purpose |
|--------|------|---------|
| `project_purpose.md` | project | studio-brand is content/branding for protoLabs.studio |
| `project_strategy.md` | project | build/deploy/engage/repeat, audience-first; partner = Gnostic Humor |
| `project_separation_of_concerns.md` | project | studio-brand supersedes legacy automaker brand docs |
| `project_architecture_pattern.md` | project | schemas → specs → core → server pattern (the layering above) |
| `project_dft_direction.md` | project | long-term DFT plan; bank corpus data now |
| `feedback_brand_voice.md` | feedback | never default to techbro register when writing for protoLabs.studio |
| `user_role.md` | user | Josh, operator of protoLabs.studio |
| `reference_repo.md` | reference | local `studio-content` = GitHub `protoLabsAI/studio-brand` |

**If memory doesn't transfer automatically to the next host**, the next agent should re-derive context from `docs/brand/foundation.md` (rebrand notes section), `docs/dev/architecture.md`, and this handoff doc.

## How to verify on the new host

```bash
# Clone (note: GitHub repo name is studio-brand, not studio-content)
git clone git@github.com:protoLabsAI/studio-brand.git
cd studio-brand

# Sync the workspace
uv sync --all-packages

# Validate the specs
uv run voice-validate specs/voice/principles.json
uv run voice-validate specs/voice/lexicon.json
uv run voice-validate specs/voice/surfaces/twitter-single.json

# Run tests
uv run --with pytest --with httpx pytest packages/        # 16 tests, all green

# Boot the server
uv run voice-server                                       # default :8765

# Pull a voice context (in another terminal)
curl 'http://127.0.0.1:8765/v1/voice/context?surface=twitter-single'
```

Expected: server boots, tests pass, validate-CLI prints `OK — …` for all three specs, the curl returns a multi-section markdown system prompt.

## Open Questions / Considerations

### Brand-level (Josh deciding)

- **Logo / wordmark design** — token system locked but the brand mark itself is greenfield.
- **Primary audience ICP one-liner** — current draft is "founder-engineers and small product teams running ahead of headcount."
- **Personality adjectives** — current five drafted in foundation §5; confirm or replace.
- **Tournament series** — branded recurring property or episodic? Parked.
- **First three YouTube breakdowns** to seed the channel — parked, Josh working it out.

### System-level (architecture decisions)

- **Benchmark grading** — rubric (deterministic, rigid) vs LLM-as-judge (flexible, stochastic). Recommendation: both, cheaply — rubric for bans/required-content, judge for vibe.
- **Corpus capture surface** — server endpoint vs CLI vs both. Server is natural if every consumer already hits voice-server for the prompt.
- **Corpus storage backend** — fine at 100s of entries as local JSONL; needs S3/Postgres at 10K+.
- **`ai-draft-human-edited` pairing logic** — producer-side (drafting tool emits both halves) vs consumer-side (postprocess matches by content similarity).
- **Scheduling tool: Postiz** — self-host vs hosted? Pending validation.
- **Content pipeline (Step 3)** — adopt/evolve/replace the existing protoMaker LangGraph pipeline at `libs/flows/src/content/`?

## Acceptance Criteria for "handoff complete"

- [ ] Next host can clone, `uv sync --all-packages`, and run `uv run voice-server` successfully
- [ ] Next host can validate all 3 specs via `voice-validate`
- [ ] 16/16 tests pass on the next host
- [ ] Next host knows the deferred-work list and which item to start on
- [ ] Memory files transfer or are re-derivable from docs

## Next Steps (concrete, in recommended order)

1. **Clone and verify** per the commands above. If tests aren't green on the next host, troubleshoot the env before doing anything else.
2. **Pick a deferred item.** Recommendation: **benchmark runner first** — it's the smallest unit that closes the spec → server → consumer → graded-output loop and validates the architecture before scaling surface count. Path:
   - Add a tiny `apps/voice-bench/` workspace member (or `packages/voice-bench/`).
   - Implements `run.sh`-equivalent: pulls voice context from server, calls Anthropic SDK with the canonical prompt from `benchmarks/<name>/prompt.md`, writes output to `output/<timestamp>.md`.
   - Defer grading initially; producing outputs is enough to close the loop. Add a rubric layer next.
3. **Alternative**: port the next 1–2 surfaces (twitter-thread, release-notes are easy and high-value). Pure mechanical work — read `voice-playbook.md` §3.2 and §3.6, translate into JSON conforming to `surface-template.schema.json`, validate, restart server.
4. **When the corpus capture pipeline becomes urgent**: see `corpus/README.md` for the open questions and decide on producer surface + storage backend before writing code.

## Notes / Things to watch out for

- **Local dir name asymmetry.** Local checkout is `studio-content/` (historical); GitHub repo is `studio-brand`. README mentions this. Don't be confused.
- **`automaker/` repo references.** When you see `~/dev/automaker/docs/internal/protolabs/brand.md` referenced in our docs, that's the **legacy brand bible** — upstream reference being migrated, not current source of truth. Studio-brand wins on disagreement.
- **Commit `e4b8ddf` is parked work.** It introduced `agents/voice-system.md` and `agents/content-drafter.md`; immediately reverted in `6acca87`. The voice-as-code pattern (`cde4324`) is the chosen direction. Don't resurrect the agents/ approach without explicit re-decision.
- **Two voice-server instances on port 8765.** Something else on Josh's machine listens on 8765 with a different response shape (`{"ok":true,"schema_version":1}`). Be aware and use `VOICE_SERVER_PORT=...` to pick a different port if you hit a collision.
- **The agents/ empty directory** may exist locally — it was deleted but git doesn't track empty dirs. Harmless.
- **No CI yet.** Tests run locally only. Setting up GitHub Actions is a reasonable mid-priority task.

---

## Last commit at handoff time

```
a45b22b feat(corpus): land schema + scaffold for voice training data capture
```

All 10 commits to date are on `origin/main`. Working tree clean.
