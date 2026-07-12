# Handoff: Anthropic "People Products" — verification problem, mapped

**Date**: 2026-07-09
**Handoff Number**: 008
**Scope**: personal-brand (joshmabry.dev), NOT the studio. Filed here because memory + prior research (`docs/research/`) are anchored in this repo.

---

## Overview/Summary

Goal: land Josh the **Anthropic — Software Engineer, People Products** role ($320–405k) by leading with a **built artifact for their real problem**, not a cover letter. This session did the **problem discovery and mapping** — the agent's job under the standing division of labor: **the agent finds/maps the problem; Josh does the solutioning.**

The problem is found, researched to convergence, and mapped. Josh has **locked the problem** and is now solutioning. The agent's next active role is to **pressure-test his direction once he provides one** — do NOT resume solutioning.

## Background/Context

- **Why not a cover letter**: due-diligence found prose cover letters are the wrong instrument for Anthropic (screens for direct evidence of ability / tangible artifacts). One draft was written and Josh killed it as "gross." Superseded.
- **Rippling**: Josh was an END USER (employee at a company that ran Rippling) — hands-on-familiarity only. A minor "I've lived inside these systems" note, never a headline. Do not overclaim.
- **Two hard steers that govern all work here**:
  1. **Problem-first** — "I will do the solutioning, you find the problem. that's how it works." Twice the agent led with a solution (interview-notes toy, then interview-integrity) and got flagged. See memory [[problem-discovery-before-solutioning]].
  2. **No toy demos** — build on the real, hosted, hardened protoAgent substrate; assume high capability. See [[working-style-no-toy-demos]].
- **The locked problem** (Josh, from 5-segment discovery): _How do you validate genuine skill/competence (as an employer) or stand out (as an employee) when everyone looks great filtered through AI?_ His analogy: catfishing in dating. Adjacent question: how do you create online **provenance**.

## Current State

Completed:
- [x] Problem discovery — ~20 research threads over two rounds (HR/recruiter/manager pain; authenticity across dating / content-provenance / proof-of-personhood / competence-proctoring; two survivor deep-dives; two landscape/whitespace scans).
- [x] Problem locked by Josh.
- [x] **Visual problem map published** → https://claude.ai/code/artifact/e5b4e4e1-7a96-4812-81ac-2e30a29ceaa0 (source: scratchpad `verification-map.html`).
- [x] **Full research synthesis landed** → `docs/research/ai-competence-verification.md` (the durable knowledge: 4 verification targets, 8 laws, Examiner+Notary, limits, whitespace, landscape, sources).
- [x] Memory current — `anthropic-people-products-application.md` (+ two feedback memories) auto-load next session.

Remaining / not started:
- [ ] **Josh's solution** for the frontier gap (his call).
- [ ] Agent pressure-tests that direction (the agent's next active role).
- [ ] Application note (~150 words) — NOT STARTED.
- [ ] `resume-people-products.md` variant — NOT STARTED.

## Technical Approach (the conclusion the map encodes)

"Verification" is **four distinct problems**: unique-personhood / identity / authorship / **competence**. ID/biometrics solve identity and do nothing for competence — competence is the target and the open frontier.

Only two mechanisms survive AI-assist and they **compose**:
- **The Examiner** — adaptive probing. Active ingredient is **novelty/OOD problems + adaptive follow-ups + process/reasoning-trace grading**, NOT liveness/detection. (interviewing.io: novel Qs drop cheat pass to 25% vs 53% honest baseline; live+standard LeetCode caught 0/32.) Score with rubric-anchored, evidence-cited, ensemble+deliberation, human-audit-on-flags.
- **The Notary** — append-only provenance ledger of signed, scoped, revocable attestations (Sigstore/Rekor + in-toto pattern; W3C VC + BBS+/SD-JWT for portability). **Provenance is the notary, never the examiner** — competence must be imported from an accountable attestation.

**Whitespace**: the market splits into two halves that never meet — notarize *unexamined* claims (portable but hollow) vs examine competence then *discard* the portable record (Karat, Mercor). Nobody mints an accountable examiner's verdict on *demonstrated* competence as a holder-held, revocable, verifiable credential. Double-whitespace: even among AI-examiners, novel/OOD-per-candidate is unoccupied and most crowd into the losing detection/proctoring corner. Cost is no longer the barrier (~$0.29–$3.40/exam); **validity and fairness are.**

## Key Files and Documentation

| File | Purpose / status |
|---|---|
| `docs/research/ai-competence-verification.md` | **The landed research synthesis** — full problem map in durable markdown. Start here. |
| `docs/research/trust-reputation-systems-at-scale.md` | Companion research (earlier in the arc), untracked. |
| Artifact `claude.ai/code/artifact/e5b4e4e1-7a96-4812-81ac-2e30a29ceaa0` | Published visual problem map. |
| scratchpad `verification-map.html` | Source of the artifact (session-scoped; ephemeral). |
| `~/.claude/.../memory/anthropic-people-products-application.md` | Primary durable anchor (project memory) — auto-loads next session. |
| `~/.claude/.../memory/problem-discovery-before-solutioning.md` | Feedback memory — the division of labor. |
| `~/.claude/.../memory/working-style-no-toy-demos.md` | Feedback memory — no toy demos, real substrate. |
| `~/dev/interview-integrity/` | **PAUSED / possibly-scrapped.** Complete protoAgent plugin (38 files, ~957 py LOC; 4 audit subagents; eval harness; Ava-pattern deploy recipe). 12/12 tests pass. **git init only — UNCOMMITTED** (on disk, not in history). It was "still solutioning," predates the locked problem. Salvageable as a *component* (its evidence-grounded audit + fairness-slice + human-gate patterns map onto the Examiner), not the answer. Not committed on purpose — its future depends on Josh's solution. |
| `~/dev/joshmabry-portfolio/docs/cover-letter-anthropic-people-products.md` | **Superseded** ("gross"). On hold. |

## Acceptance Criteria (for the overall effort)

- [ ] Josh has a solution direction for the frontier gap.
- [ ] Agent has adversarially pressure-tested it (failure modes, whitespace-durability, validity/fairness traps from the "honest limits" section).
- [ ] A built artifact demonstrates the direction on the real protoAgent substrate (hosted/hardened, not a toy).
- [ ] Tailored application note + résumé variant point at the artifact.

## Open Questions / Considerations

- **Josh owns the solution.** Do not pre-bake one. When he presents a direction, test it against: the 8 laws, the "honest limits" (validity≠reliability, novelty-vs-calibration, arms-race-no-equilibrium), and whether it lands in the durable whitespace vs the crowded detection corner.
- **interview-integrity's fate** is undecided — reusable component or scrapped. Don't commit or revive it unasked; flag it if Josh's solution makes it relevant.
- The Examiner's fairness/validity backstop (human-audit-on-flags) is load-bearing and mirrors Anthropic's own policy line (Claude assembles evidence, humans decide) — a natural hook for the application note.

## Next Steps

1. **Wait for Josh's solution direction.** Do not resume solutioning.
2. When he provides it, **pressure-test it hard** using the frame in `docs/research/ai-competence-verification.md`.
3. Only then: build the artifact (real substrate, hosted), write the ~150-word note + résumé variant.
