# protoLabs.studio — product & experiment inventory

Running list of what we're building. Source-of-truth for how products are *named, capitalized, and described* in content. Update as things land or get renamed.

Status: `concept` · `pre-alpha` · `alpha` · `released` · `paused` · `archived`

| Name              | Type                  | Status     | One-liner                                                                                  |
| ----------------- | --------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| **Automaker**     | Platform              | Internal   | Autonomous-engineering orchestrator. Fleet of agents, Kanban board, self-improving loops.   |
| **PilotProtocol** | Game / experiment     | Pre-alpha  | Mech-vs-mech agent battling on a hex grid; reasoning panels; click-through replay viewer.   |
| **MythxEngine**   | Game / generator      | In progress | AI-driven TTRPG world & story generator; ships agent-driven, players added later.          |
| **AGI-4X**        | Repo / experiment     | Active     | `[needs input]` — 4X / strategy direction?                                                  |
| **release-tools** | Dev tool (open source) | Released   | Reusable release-notes generator + GitHub Action for Discord embeds across protoLabs repos. |
| **protoLedger**   | `[needs input]`       | Unknown    | `[needs input]`                                                                             |
| **survival game** | Game / experiment     | Concept    | Survival sim, work-in-progress. Working title.                                              |
| **studio-brand**  | Internal              | Bootstrapping | This repo — brand & content strategy hub.                                                |

## Agent personas (cross-product)

These names appear across Automaker and other tooling. Treat as **character names** — title case, no quotes when first used in narrative copy.

| Name      | Role                                                                                  |
| --------- | ------------------------------------------------------------------------------------- |
| **Quinn** | QA Engineer — validation, regression, endpoint testing, release verification.         |
| **AVA**   | Autonomous Virtual Agency — operator persona; identifies friction, ships fixes.       |

`[needs input]` — full roster of personas, with one-line descriptions for each.

## Outside the brand (referenced, not ours)

- **Clawpatch** — openclaw's automated code-review tool. Under evaluation as a CodeRabbit alternative.
- **beads_rust** — Steve Yegge / Dicklesworthstone task tracker. Considered for in-repo task decomposition.
- **Linear** — high-level planning surface.

## Naming conventions

- **camelCase compound names** (`PilotProtocol`, `MythxEngine`, `AGI-4X`) — first letter follows the camel pattern even at sentence start. Never lowercase.
- **lowercase tool names** (`release-tools`, `studio-brand`) — these are repo-style names, stay lowercase, hyphenated.
- **Persona names** — title case, no prefix (`Quinn`, not `@Quinn` or `agent-Quinn`).
- The brand itself — **protoLabs.studio** — see `foundation.md` §0 for wordmark rules.
