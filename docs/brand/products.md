# protoLabs.studio — product & experiment inventory

Running list of what we're building. Source-of-truth for how products are *named, capitalized, and described* in content. Update as things land or get renamed.

Status: `concept` · `pre-alpha` · `alpha` · `released` · `paused` · `archived`

## Engine (internal)

| Name           | Type                     | Status         | One-liner                                                                                                                              |
| -------------- | ------------------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Automaker**  | Engine codename          | Internal       | Autonomous-engineering orchestrator. Fleet of agents, Kanban board, self-improving loops. **Codename only — not used in external marketing.** |
| **protoMaker** | GitHub repo slug         | Active         | `protoLabsAI/protoMaker` — repo name preserves lineage to the original Automaker project. **Never use as a product name in content.**       |

> `[needs input]` Does the engine get a public-facing name during this rebrand, or does it stay codename-only and we lead with the experiments?

## Experiments (public-facing)

| Name              | Type                | Status     | One-liner                                                                                |
| ----------------- | ------------------- | ---------- | ---------------------------------------------------------------------------------------- |
| **PilotProtocol** | Game / experiment   | Pre-alpha  | Mech-vs-mech agent battling on a hex grid; reasoning panels; click-through replay viewer. |
| **MythXEngine**   | Game / generator    | In progress | AI-driven TTRPG world & story generator; ships agent-driven, players added later.        |
| **AGI-4X**        | Repo / experiment   | Active     | `[needs input]` — 4X / strategy direction?                                                |
| **rabbit-hole**   | Research platform   | Released   | AI-powered research platform. Portfolio proof of methodology.                            |
| **survival game** | Game / experiment   | Concept    | Survival sim, work-in-progress. Working title.                                           |

## Open-source dev tools (byproducts)

| Name                | Type                   | Status   | One-liner                                                                              |
| ------------------- | ---------------------- | -------- | -------------------------------------------------------------------------------------- |
| **release-tools**   | GitHub Action / library | Released | Reusable release-notes generator + Discord embed action, used across protoLabs repos.  |
| **SVGVal**          | Validation toolkit      | Released | SVG validation toolkit. Portfolio proof of methodology.                                |
| **create-protolab** | npx CLI                 | Released | Scaffolds new projects with protoLabs methodology.                                     |
| **studio-brand**    | Internal repo           | Bootstrapping | This repo — brand & content strategy hub.                                          |

## Concept / unscoped

| Name             | Notes                                                                                                |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| **protoLedger**  | Mentioned in the founding thread (Chukz granted write access). `[needs input]` — what is this?         |
| Tournament series | Recurring AI-model benchmark / showmatch format. Idea only at this stage. Not a branded property yet. |

## Outside the brand (referenced, not ours)

- **Clawpatch** — openclaw's automated code-review tool. Under evaluation as a CodeRabbit alternative.
- **beads_rust** — Steve Yegge / Dicklesworthstone task tracker. Considered for in-repo task decomposition.
- **Linear** — high-level planning surface (kept above repo-level decomposition).
- **CodeRabbit** — current code review tool, possibly replaced by Clawpatch.

## Naming conventions

- **camelCase / mixed-case product names** (`PilotProtocol`, `MythXEngine`, `AGI-4X`, `Automaker`, `SVGVal`) — first letter follows the case pattern *even at sentence start*. Never lowercase.
- **lowercase tool / repo names** (`release-tools`, `studio-brand`, `protoMaker`, `rabbit-hole`, `create-protolab`) — these are repo-style names, stay lowercase, hyphenated where multi-word.
- The brand itself — **protoLabs.studio** — see `foundation.md` §0 for wordmark rules.

> Agent personas (Quinn, AVA, Jon, Cindi, etc.) live inside the Automaker engine and are explicitly **out of scope for the brand**. They are not surfaced in external content at the brand level — if you encounter them, treat as internal-only.
