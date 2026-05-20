# Handoff: voice-system audit + improvements

**Date**: 2026-05-20
**Handoff Number**: 002
**From**: this host (`/Users/kj/dev/studio-content`)
**To**: continuation host (next agent picking up the work)

---

## Overview

This session **audited the voice-as-code system end to end and acted on the findings**. Handoff 001 built the system; this one hardens it. Three arcs of work:

1. **Audit** — a full read of every voice artifact, written up as `docs/brand/voice-audit.md` with findings grouped A–E.
2. **Voice lineage** — archived the three pre-rebrand essays and separated the craft that carries forward from the posture the rebrand drops (`docs/brand/voice-lineage.md`, `docs/brand/reference/`).
3. **Audit fixes A–E** — contradictions, a principle-taxonomy re-sort, a new style-rules spec layer, surface-coverage completion, and a drift sweep.

All work is **in the working tree, uncommitted** at handoff time. The next host should review, run the test suite, and commit.

## Background / Context

The voice system from handoff 001 (`schemas/` → `specs/` → `voice-core` → servers/MCP) was functional but had accumulated inconsistencies. The audit found four classes of problem: contradictions where the brand broke its own rules, a principle set that duplicated itself across the voice/north-star split, prose-only rules the spec layer couldn't represent, and uneven surface coverage. Every class is now addressed.

### What drove the work

- Josh asked to "define the brand voice better," then to fold in three pre-rebrand essays as voice lineage, then to act on the audit findings.
- Decisions Josh made during the session (don't re-litigate without re-decision):
  - **Audit output**: specs and docs kept in sync.
  - **A2** (codename in docs example): nothing is published yet — the example was made package-name-agnostic.
  - **B** (taxonomy): re-sort the voice/north-star boundary, not just dedupe.
  - **C** (spec layer): add a proper style-rules spec, the complete fix.

## Current State

### What's complete

- [x] **Voice audit** — `docs/brand/voice-audit.md`. Findings A (contradictions), B (taxonomy), C (representation gaps), D (coverage), E (drift). Status line notes it is a point-in-time snapshot; principle IDs in its findings are pre-re-sort.
- [x] **Voice lineage** — `docs/brand/voice-lineage.md` (craft that carries forward vs posture the rebrand drops, plus 4 before/after calibration pairs) and `docs/brand/reference/` (the 3 essays archived verbatim + a README).
- [x] **A — contradictions fixed**:
  - `products.md` no longer uses `AI-powered` / `AI-driven` (lexicon-banned).
  - `lexicon.json` `just` entry sense-scoped — the effort-minimizer ban no longer collides with casual "just shipped."
  - `foundation.md` §9 docs example dropped `uv add automaker` (internal codename) for a package-agnostic first-run snippet.
- [x] **B — taxonomy re-sorted** — 18 → 14 principles. `foundation.md` §6 and §10 now state the boundary: voice principles govern how a sentence sounds; north-stars govern brand commitments. Merges:
  - old V1 + old P1 → **V1 Specific over abstract**
  - old V8 + old P3 → **V7 Mechanics over feelings**
  - old V6 + old P7 → **V6 The reader is a peer**
  - old V7 + old P4 → **P2 Honesty about limits is a feature** (moved voice → north-star)
  - "Ground every abstraction" (added earlier this session as V9) → **V8**
  - north-stars renumbered: old P2 → P1, P5 → P3, P6 → P4, P8 → P5, **P9 → P6** (de-center the founder)
- [x] **C — style-rules spec layer**:
  - New `schemas/voice/style-rule.schema.json` + `specs/voice/style.json` — 7 rules (5 `mechanics`, 2 `pattern-ban`).
  - `StyleRule` Pydantic model; loader reads `style.json`; both renderers emit a `## Style` section, so `voice_context()` now ships style rules in every prompt.
  - `validate.py` maps `style.json` to its schema.
  - `status` field added to principle / lexicon-entry / surface schemas + models; `register` and `length` added to the surface schema + model.
  - Brand/product/persona naming added to `lexicon.json` (45 → 51 entries): `protoLabs.studio`, `protoMaker` as `use`; `Automaker`, `ProtoLabs Studio`, `Protolabs`, and the agent personas as `avoid`.
- [x] **D — surface coverage** — ported the 5 missing surfaces (`youtube-outro`, `discord-announcement`, `reddit-comment`, `reddit-submission`, `linkedin`). 11 surface specs total; all carry `register` + `length`.
- [x] **E — drift sweep** — playbook example links the real repo (not `[repo]`); the canonical example no longer overloads the number 14; the `[blog link]` placeholder is concrete; the `§§5–9` citation fixed to `§§5–10`; the lexicon `AI-powered` entry notes the ban is on the hype prefix, not `AI-agent`; stale "46 tests" bumped to 61.

### Counts after this session

`specs/voice/`: 14 principles (8 voice V1–V8, 6 north-star P1–P6), 51 lexicon entries, 7 style rules, 11 surfaces. `schemas/voice/`: principle, lexicon-entry, surface-template, style-rule.

### What's deferred — decisions, not blocked work

- [ ] **Playbook §6 open questions** — commit-message voice, outbound email voice, conference-talk abstracts, replies/quote-tweets, the "authored by an agent" callout pattern.
- [ ] **Casual operator register** — described in `foundation.md` §5 and `source-signals.md`, still has no surface spec. Decide whether it earns one.
- [ ] **Register reconciliation** — surfaces now carry a `register` field, but the §7 tone-spectrum registers haven't been formally reconciled against the surface list (some registers — docs, support/incident — have no surface).
- [ ] **Tagline capitalization** — `foundation.md` §1 still marks it `[needs input]` while every other file treats it as locked. Close the question.
- [ ] **C7 — hardcoded preamble** — the `_PREAMBLE` string in both renderers (brand one-liner + tagline) is still hardcoded, not spec-sourced. Minor.
- [ ] **`voice_style()` surface** — style rules reach agents via `voice_context`, but there's no dedicated MCP tool or `/v1/voice/style` route. Add if a consumer needs style in isolation.
- [ ] **Brand-identity layer** — `foundation.md` §§2–5 (purpose, audience ICP, positioning one-liner, personality adjectives) is still `[draft]`. The voice is now better defined than the brand it expresses; this is the next real decision pass, and it's Josh's, not an agent's.

## Technical Approach

The four-layer pattern from handoff 001 held — `schemas/` → `specs/` → `voice-core` → consumers. The style-rules work followed it exactly: new schema, new spec, new Pydantic model mirroring the schema, loader change, renderer change, all in step. When schemas changed (adding `status`/`register`/`length`), the Pydantic models in `voice-core` were updated in the same pass, per the repo convention.

The B re-sort renumbered principle IDs. Every in-repo reference was updated: `foundation.md`, `voice-lineage.md`, `release-notes.json`, the benchmark prompt, package docstrings, and four test assertions. Historical snapshots (`handoffs/001`, `voice-audit.md` findings) intentionally keep the old IDs.

## Key Files and Documentation

### New this session

| File | Purpose |
|------|---------|
| `docs/brand/voice-audit.md` | The audit — findings A–E, prioritized work order |
| `docs/brand/voice-lineage.md` | Craft kept vs posture dropped; 4 before/after calibration pairs |
| `docs/brand/reference/` | The 3 pre-rebrand essays, archived verbatim, + README |
| `schemas/voice/style-rule.schema.json` | Contract for mechanical style rules + pattern-bans |
| `specs/voice/style.json` | 7 style rules |
| `specs/voice/surfaces/{youtube-outro,discord-announcement,reddit-comment,reddit-submission,linkedin}.json` | The 5 newly ported surfaces |
| `handoffs/002-voice-audit-and-improvements.md` | This document |

### Changed this session

`specs/voice/principles.json` (re-sorted, 14 entries, `status` added), `specs/voice/lexicon.json` (51 entries; `just` rescoped, `AI-powered` note, naming entries), the 6 pre-existing surface specs (`register`/`length` added), all 3 voice schemas (`status`; surfaces also `register`/`length`), `foundation.md` (§6/§9/§10 rewritten, §8 pointer, changelog to v3.5), `voice-playbook.md` (drift fixes, v1.1), `products.md`, `README.md`, `CLAUDE.md`, and the `voice-core` Python (`models.py`, `loader.py`, `renderers/*.py`, `validate.py`) plus four test files and the mcp-/notes-server docstrings.

## How to verify on the new host

```bash
uv sync --all-packages

# Validate the specs — note style.json is new
uv run voice-validate specs/voice/principles.json
uv run voice-validate specs/voice/lexicon.json
uv run voice-validate specs/voice/style.json
uv run voice-validate specs/voice/surfaces/linkedin.json

# Run the suite
uv run --with pytest --with httpx pytest packages/        # expect 61 passing

# Boot voice-server and confirm the new Style section renders
uv run voice-server &
curl 'http://127.0.0.1:8765/v1/voice/context?surface=release-notes'   # should contain "## Style"
```

Expected: all specs validate, 61/61 tests pass, the composed context carries a `## Style` section with the Oxford-comma rule.

> **Test caveat.** This session ran in a Cowork sandbox with no network to install Python via `uv`, so pytest could not be run here. The B taxonomy changes were verified green by Josh (61/61). The C Python changes (models, loader, renderers) are `py_compile`-clean and all JSON validates, but a pytest run on a normal host is the last confirmation step — do it before committing.

## Verify-and-ship pass (2026-05-20)

- `uv run --with pytest --with httpx pytest packages/` → **61 passed, 0 failed.**
- `uv run voice-validate` → OK across `principles.json`, `lexicon.json`, `style.json`, and all 11 surface specs.
- Boot `voice-server` + `curl /v1/voice/context?surface=release-notes` → confirmed `## Style` section renders with the Oxford-comma, em-dash, product-name-casing rules + the two pattern bans.
- **One follow-up surfaced & resolved during verify:** the new `register` field on `SurfaceTemplate` triggered a Pydantic `UserWarning` because `ModelMetaclass` (ABCMeta) exposes a `register()` method that the field shadowed. Renamed to **`tone_register`** in the schema, all 11 surface specs, and the Pydantic model. Pydantic warning gone, JSON contract clearer, tests still green. (Handoff text above intentionally still says `register` — that was the term used during the audit session.)

## Open Questions / Considerations

See "What's deferred" above — all of it is decision work, none of it blocks. The single highest-leverage next move is the brand-identity decision pass on `foundation.md` §§2–5; the voice system is now solid enough that its weakest link is the still-`[draft]` brand it serves.

## Next Steps (recommended order)

1. **Verify and commit.** Run the suite per the commands above. If green, commit the working tree — it's a large, coherent change set and should land as a reviewable commit (or a small series: audit + lineage, then A–E).
2. **Tagline + identity decision pass.** Resolve the `[needs input]` items in `foundation.md` §1 and §§2–5 with Josh. Quick wins and the biggest open gap.
3. **Playbook §6 open questions.** Decide voice for commit messages, email, conference talks; port any that earn a surface spec.
4. **Optional polish** — spec-source the renderer preamble (C7); add a `voice_style()` MCP tool if a consumer needs it.

## Notes / Things to watch out for

- **Principle IDs were renumbered.** If you see `V7`/`P9` in older content, check whether it predates this session — old V7 was "Honesty about limits" (now P2), old P9 was "De-center the founder" (now P6). `foundation.md` changelog v3.4 has the full mapping.
- **`voice-audit.md` is a snapshot.** Its findings cite pre-re-sort IDs on purpose. Don't "fix" them.
- **Work is uncommitted.** Nothing here is on `origin/main` yet.
- **Carried over from handoff 001 and still true**: local dir is `studio-content/`, GitHub repo is `studio-brand`; `Automaker` is the internal codename, `protoMaker` the public name; personas are out of scope for the brand.

---

## Last commit at handoff time

Working tree dirty — this session's work is uncommitted. Last commit before the session was the bootstrap/voice-system work from handoff 001.
