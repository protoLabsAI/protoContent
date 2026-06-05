# Series spine — a working history of agentic AI

Status: **in production** (drafting). Owner: operator + cindi (draft) / jon (sequencing).
Surface: deep dives on the protoLabs.studio blog (`blog-opening` + long-form); teasers on Substack.

A four-part blog series tracing how agentic AI actually got here — braided with the
studio's own build lineage (the `ai-citizens` repos → protoCLI / protoAgent /
protoMaker / protoWorkstation). It is work-led, not biography-led: the builds are on
stage, the operator is the narrator (P6, V10). The "I" stays in operator-breakdown
register and earns its authority from the receipts below, never from a "three years
deep" claim.

## Output shape — hub-and-spoke (the standing workflow)

Every part ships as a **pair**, now codified in the cindi + jon skills:

1. **Deep dive (hub)** — the canonical long-form treatment on the protoLabs.studio
   blog. Source of truth for the argument. All named tradeoffs, metrics, repo links,
   and failure modes live here.
2. **Teaser (spoke)** — a short Substack post that opens on the sharpest hook and
   CTAs to the deep dive. Its only job is the click; the lesson is the hub's job.

Write the deep dive first; derive the teaser. Never publish a teaser whose CTA points
at an unpublished hub.

## The series at a glance

| # | Deep dive (protoLabs.studio) | Teaser (Substack → hub) |
|---|---|---|
| 1 | How agentic AI actually got here | "We archived acai.so in March. Here's what killed it." |
| 2 | The protocol layer: A2A, ACP, MCP | "Your agents can't talk to each other." |
| 3 | How you know it works: evals, determinism, replay | "Agents without evals are vibes." |
| 4 | Orchestration & harnesses beyond code: from `game-agents` to MythXEngine RPG | "We pointed our code harness at a game world." |

Arc: **history → composition → trust → generalization.** Part 1 plants the
`game-agents` thread (agents started in game worlds); part 4 pays it off (the harness
generalizes back out). Evals close the build-trust beat; orchestration/harnesses widen
the lens as the finale.

## Receipts — the `ai-citizens` lineage

Every history claim anchors to a dated, public repo. Cite these directly.

| Date | Repo | What it was | Anchors |
|---|---|---|---|
| May 2023 | `ac-agi-scriptkit` | "Lablab Autonomous Agent Hackathon" entry | The AutoGPT/BabyAGI autonomy moment, dated |
| May 2023 | `game-agents` | Python agents in game worlds | Harnesses ran game worlds before code — part 4 receipt |
| May 2023 | `kit` | Script Kit — "Automate Anything" | The automation-substrate instinct |
| Jun 2023 | `ac-scripts` | "scripts to improve your workflow with AI" | The workflow-automation throughline |
| Sep 2023 | `bark-tts-api` | Suno Bark TTS interface | Multimodal, early |
| Nov 2023 | `acai.so` | "Your AI Powered Toolkit" (LangchainJS) | The chain era — and its death (archived) |
| May 2024 | `proto` | "An AI powered React component generator" | The "proto" name is born |
| Jun 2024 | `acai-cli` | "Your AI Powered Terminal" | The CLI lineage → protoCLI |
| Aug 2024 | `langgraphjs` | "Build language agents as graphs" | Orchestration-as-graphs — parts 2 & 4 |
| May 2026 | `ava` | Python agent runtime | The current rung (still active) |

(`acai.so` and `ai-citizens` are archived; quoting their own "AI Powered" self-labels
is fine — we report their words, we don't adopt the phrase as ours.)

## Part 1 — How agentic AI actually got here

**Thesis:** chaining model calls is not building an agent, and the distance between
those two things is the last two years of the field — traceable in our own repos.

**Opening (drafted, `blog-opening`):**

> We shipped acai.so on November 5, 2023: a browser tab full of GPT-4 tools chained
> together with LangchainJS, 878 commits aimed at one job — run your whole digital
> life from a single surface. We archived it on March 15, 2026. The thing that killed
> it is the short history of agentic AI compressed into one repo: wiring model calls
> in a chain is not the same as building an agent, and the distance between those two
> sentences is where the last two years of this field actually happened.
>
> This is the history of how we crossed that distance, from acai.so to ava to protoCLI
> to the fleet we run now, and what the field figured out at each step.

**Beats:**

1. **The chain era (`acai.so`, late 2023).** LangchainJS tool-collections; the field's
   AutoGPT/BabyAGI moment (`ac-agi-scriptkit`, May 2023). The wall: chains have no
   memory, no real planning, no recovery — they break on the first output they didn't
   expect.
2. **The tool-use turn (`ava`).** ReAct + function calling as the actual unlock. ava's
   move from a browser tool-collection to a Python agent *runtime* (`artificial_citizens`,
   `ac-chains`, containerized). Agency becomes infrastructure.
3. **The single-agent ceiling.** One agent that writes and reviews its own work shares
   its own blind spots. Why fleets emerge.
4. **Agency as substrate (`proto`/`acai-cli` → protoCLI/protoSDK → protoAgent).** The
   names are earned, not retconned: "proto" from the May 2024 React generator, the CLI
   from `acai-cli`. The reusable agent loop, determinism, worktree isolation.
5. **Systems that build themselves (protoMaker → protoWorkstation).** The engine and the
   operator surface. The fleet today.
6. **Where it breaks (P2).** Honest limits, and the two questions that set up the rest:
   how do the agents talk (part 2), and how do you know any of it works (part 3).

**Teaser hook:** the archive — "We killed acai.so in March after 878 commits. The
thing that killed it is the whole history of agentic AI." → CTA to the deep dive.

## Part 2 — The protocol layer: A2A, ACP, MCP

**Thesis:** agents become composable only when they share a protocol; here's the map
of A2A, ACP, and MCP — what each solves, and what's still unsolved.

**Beats (sketch):** the monolith-to-fleet pressure that forces a protocol · MCP
(model ↔ tools/context) · A2A (agent ↔ agent) · ACP (agent communication) · where the
studio runs A2A today · `langgraphjs` as the agents-as-graphs precursor · the gaps
(discovery, trust, versioning).

**Grounding to pull before drafting:** current A2A/ACP/MCP specs and versions; the
studio's live A2A wiring; confirm exact protocol scopes (don't hand-wave the diffs).

## Part 3 — How you know it works: evals, determinism, replay

**Thesis:** agents without evals are vibes; determinism and replay are how you trust a
fleet you can't watch run.

**Beats (sketch):** the "is it actually working" problem · what you measure vs what you
can't · determinism and replay as the verification discipline · where it breaks first
(P2) · the honest limits of agent evals.

**Grounding to pull before drafting:** the studio's actual eval substrate and which
public artifact demonstrates it (name the work, never the internal agent persona).

## Part 4 — Orchestration & harnesses beyond code

**Thesis:** a harness that runs a code agent runs a game world too — orchestration is
the general primitive, and we have the receipts in both directions.

**Beats (sketch):** orchestration as the primitive above single agents · harnesses as
reusable substrate · `game-agents` (May 2023) — agents in game worlds came *first* ·
the payoff: pointing the studio harness at MythXEngine RPG · the other experiments
(PilotProtocol3d, ORBIS, escape-from-qud) · the loop closes — code and game worlds are
the same harness problem.

**Grounding to pull before drafting:** `game-agents` contents; MythXEngine RPG current
state; confirm which experiment repos are public and nameable.

## Brand guardrails for this series

- **Work-led, not biography-led** (P6, V10). The builds are the subject; the operator
  narrates. No "three years deep" framing.
- **`ava` here = the `ai-citizens/ava` repo**, not the internal agent persona. The
  persona names stay out of published copy (lexicon ban).
- **No "primer."** Part 1 is a history, not a primer (V9 / banned on free surfaces).
- **Honest limits first** (P2). Every part names where it breaks.

## CMS / pipeline status

- **Series spine:** this doc (human source of truth — receipts, outlines).
- **Series linking in Payload (resolved):** lightweight grouping — `series_slug` +
  `series_part` fields on the `ideas` collection (migration
  `20260604_120000_ideas_series_fields`). No new collection. The four parts share
  `series_slug = "agentic-history"`, ordered 1–4.
- **Per-part pipeline entries (resolved):** seeded via `apps/payload/src/seed/series.ts`
  (wired into `pnpm seed`). Each part is an Idea at `accepted` status — in a workspace,
  pre-outline — which fires no agent hook, so re-seeding is free. Each carries both
  candidate surfaces (`blog-opening` for the deep dive, `substack` for the teaser).
  Idempotent upsert by (`series_slug`, `series_part`).
- **To go live:** the migration applies on boot; run `pnpm seed` against the local DB,
  then the prod DB after the image rebuilds (see `docs/how-to/seed-the-voice-db.md`).
- **Next:** promote part 1 (accepted → promoted) to generate its outline, or draft the
  part-1 deep dive directly from the outline above and capture the corpus pair.
