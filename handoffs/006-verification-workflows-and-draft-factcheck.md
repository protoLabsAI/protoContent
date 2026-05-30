# Handoff: verification workflows, gap-research tuning, drafts fact-checked

**Date:** 2026-05-30
**Handoff Number:** 006
**Predecessors:** [005-design-system-docs-and-research-engine.md](005-design-system-docs-and-research-engine.md)

---

## Overview

A focused follow-on to 005. Where 005 built the research *engine*, this session tuned it, completed the **custom-workflow set**, gave `claim-check` a runtime-independent twin, and then **dogfooded that twin on the three real blog drafts** — which caught and fixed a genuine factual error before publish. Net: the content pipeline now has a fact-check gate, and all three queued drafts are factually clean and publish-ready pending operator number-confirmation.

3 PRs merged (#64–#66).

## Shipped this session

**gap-research optimization #2 (#64)**
- Reflect now sees a **per-sub-question coverage summary** and chases THIN/low-confidence angles before fresh tangents.
- **High-confidence backstop** (`MIN_HIGH_CONF`, default 12 built-in / 6 Claude twin): route to synthesize once enough high-confidence findings are in, even if reflect stays greedy.
- Convergence fix (reflect sees the asked list) mirrored into the Claude twin.
- Validated live: a 4-round-cap run hit 16 high-confidence findings in round 1; reflect still wanted 3 gaps, the backstop stopped it — one redundant round saved.

**Custom workflows (#65)** — `.claude/workflows/`, the 005 candidates, now built:
- **claim-check** — extract a draft's falsifiable claims → adversarially verify external ones (default unsupported) → route internal "our work" claims to the operator → must-fix report. Gates V1 + P2.
- **source-gap** — map a topic's source landscape → subtract what's mined → verify each gap + pick its `digest-*` adapter → ranked mine commands.
- **topic-brief** — pre-draft research for `/jon`: frame the bet → light grounding pass → GTM brief (bet, §3 audience-fit, sourced spine, surface+channel, off-brand angles). Pulls `voice_context` per surface.

**claim-check LangGraph twin (#66)** — `apps/payload/src/research/claim-check.graph.ts` + `src/scripts/claim-check.ts`.
- Runtime-independent (gateway + Tavily, no Claude). `--gate` exits non-zero on any unsupported/contradicted claim → **CI-gateable**.
- Extracted shared `apps/payload/src/research/gateway.ts` (`llm`, `ask`, `grabObject`, `tavily`); `gap-research.graph.ts` now imports it. One copy of the gateway-auth + JSON-robustness choices.
- Validated end-to-end on a planted-error draft (false external → must-fix, internal metric → needs-operator, true claim → clear).

## Drafts — fact-checked, publish-ready (prod `drafts` collection)

Ran `claim-check` over all three. **All three are factually clean.** The operator-confirm lists ARE the pre-publish checklists — confirm the internal numbers are real, then ship.

| # | Title | must-fix | operator | clear |
|---|---|---|---|---|
| 1 | Staying in charge of a fleet that ships faster than you can read | 0 | 13 | 0 |
| 2 | Most agent deep research stops one pass too early | 0 (was 1) | 10 | 0 |
| 3 | Why our docs have exactly four folders | 0 | 7 | 1 |

**Prod fix applied (not in git):** draft #2 line 7 mis-attributed the research-middleware patterns to **DeerFlow** — but DeerFlow's actual middleware (per its `ARCHITECTURE.md`) is workspace/sandbox/summarization, not research-planner/decomposition/reflection/loop-detection. Per Josh's call, dropped DeerFlow and grounded the claim in our own rabbit-hole stack. Edited the body jsonb directly via the container's bundled `pg` (no draft-edit script ships in the image). Re-checked clean.

## Key decisions

- **claim-check earns a built-in twin; the others stay Claude-only (for now).** It's the one that wants to run without Claude — gating drafts in CI. `source-gap`/`topic-brief` are interactive-by-nature (they lean on Claude's WebSearch + the brand MCP). Same precedent as gap-research: build the built-in where runtime-independence pays.
- **One gateway module.** Both research/verification graphs share `research/gateway.ts`. The `GATEWAY_API_KEY`-not-OpenAI-key and prompt-for-JSON choices live in exactly one place now.
- **Fix-then-reverify, with the operator owning the framing.** claim-check flags; the editorial call (how to characterize an external project) is Josh's. Drop-and-ground beat keep-and-correct for the DeerFlow line.

## Gotchas / learnings

- **Reading/editing a draft from the host:** prod is Postgres in `studio-payload`; `pg` isn't resolvable from `/app/apps/payload` (pnpm hoist) — use `/app/node_modules/.pnpm/pg@8.20.0/node_modules/pg`. Body is Lexical richText (`{root:{children:[…text…]}}`); walk for `text` nodes to extract plaintext or to splice an edit. No `psql` in the container.
- **LangGraph: a node name cannot equal a state-channel name.** `claim-check.graph.ts` first crashed because both a `report` channel and a `report` node existed — renamed the node `synthesize` (gap-research already does this).
- **claim-check splits external vs internal claims.** Drafts about our own work (like #1) are nearly all "internal" → needs-operator, by design — the tool isn't web-checking our autobiography, it's handing back a confirm-these list. Don't read "0 clear" as a failure.
- **A whole paragraph is often one richText text node** — substring-replace within the node, assert exactly one hit before writing back.

## What's next

- **Promote a draft to publish (the payoff).** All three are dialed + fact-checked. #2 (deep research) pairs with everything the research engine shipped — strongest first publication. Path: outline → cut → publish; first-publish gate `studio-brand-3qx` / voice-dial gate `studio-content-149`. Backdate via the Publication's `original_written_date` / `is_backdated`.
- **Wire claim-check into CI** as a draft gate (it already exits non-zero on must-fix). Needs the gateway + Tavily secrets in the runner.
- **source-gap / topic-brief** are untested live (structurally validated, identical shape to the proven gap-research twin) — exercise them on a real topic when convenient.
- Carry-overs from 005, still open: DNSSEC (JOSH-403); convert homelab-iac (#124) + rabbit-hole.io (#330) docs to the shared VitePress theme; rotate the `ANTHROPIC_API_KEY` that leaked into a transcript.

## Where to read more

- `.claude/workflows/README.md` — the four workflows + the two LangGraph twins + shared gateway
- `apps/payload/src/research/{gateway,gap-research.graph,claim-check.graph}.ts` — the built-in engines
- `apps/payload/src/scripts/claim-check.ts` — the CLI + CI gate
- Memory: `content-drafts-and-claim-check.md` — draft readiness + the prod fix recipe
