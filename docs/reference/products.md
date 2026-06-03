# protoLabs.studio — product & experiment inventory

Running list of what we're building. Source-of-truth for how products are *named, capitalized, and described* in content. Update as things land or get renamed.

Status: `concept` · `pre-alpha` · `alpha` · `released` · `paused` · `archived`

> **Domain model locked 2026-05-25.** The studio sorts into five domains: **Tools** (patterns people can follow, bespoke to us), **Experiments** (patterns people can follow, not products), **Sites** (funnels + marketing surfaces), **Products** (things to bring to market — `ORBIS` is the first graduation, 2026-06), **Internal** (not public). Full reasoning in `docs/explanation/portfolio.md`.

## Tools

Patterns people can follow, bespoke to us. The dark-factory machinery + infra patterns.

| Name | Vis | Status | One-liner |
|---|---|---|---|
| **protoMaker** | public | Active | Autonomous-engineering orchestrator. Named agents, worktree isolation, 159 MCP tools. The dark factory. (`Automaker` = internal codename, code-only, **never external**.) |
| **protoCLI** | public | Active | AI agent that lives in the terminal. `protoSDK` is a package *inside* protoCLI — not a separate repo. |
| **protoAgent** | public | Active | Template for building protoLabs A2A agents on LangGraph. |
| **protoWorkstacean** | public | Active | Opinionated pluggable pubsub bus for agentic action. The `workstacean` orchestration bus. |
| **protoBanana** | public | Active | OSS chat-native image generation + editing. |
| **release-tools** | public | Released | Reusable release-notes generator + Discord embed GitHub Action. Used across every protoLabs repo. |
| **protoPatch** | public | Active | Review code, patch bugs, land PRs. Fork of clawpatch with a `gateway` provider for OpenAI-compatible endpoints. Runs as the advisory `protopatch-review.yml` on every PR. |
| **protoResearcher** | public | Active | Autonomous agent that tracks the latest AI/ML developments. Feeds the idea-mining path. |
| **create-protolab** | public | Released | `npx` scaffolder for new projects with the studio's methodology. |
| **pwnDeck** | private | Active | Autonomous security research + pen-testing on a Steam Deck. LangGraph + hardware-in-the-loop. Engagement modes PASSIVE / ACTIVE / REDTEAM. *(Renamed from protoPen 2026-05-21.)* |

*(This repo — the content machine — is `protoContent` (formerly `studio-brand`); private, in the Internal domain below.)*

## Experiments

Patterns people can follow, not products. What we build with the tools.

| Name | Vis | Status | One-liner |
|---|---|---|---|
| **protoLab** | private | Active | LLM eval, training, inference on the heavy rig (2× RTX PRO 6000 Blackwell, 192 GB VRAM). LiteLLM gateway, Langfuse, vLLM. |
| **mythxengine-sdk** | private | In progress | Rust substrate for deterministic multi-agent worlds. Genre-agnostic; games are packs. |
| **mythxengine** | private | In progress | AI Game Master tabletop-RPG experience built on the `mythxengine-sdk` substrate (the experience to the SDK's substrate). |
| **PilotProtocol3d** | private | Pre-alpha | Mech-vs-mech agent battling on a hex grid; reasoning panels; click-through replay viewer. |
| **escape-from-qud** | private | Active | Agent experiment. `[needs one-liner]` |
| **protoVoice** | public | Active | Full-duplex voice agent on Pipecat. Whisper + Kokoro + vLLM. `voice.proto-labs.ai`. |
| **rabbit-hole.io** | public | Released | Multi-source research agent that builds a knowledge graph from a topic + a budget. |
| **AGI-4X** | private | Active | `[needs input]` — 4X / strategy direction. |

## Sites

Funnels + marketing surfaces (wip).

| Surface | Notes |
|---|---|
| `protolabs.studio` | Marketing site + blog (this repo's Next frontend). |
| mythxengine site | Game site — planned. |
| [x.com/protoLabsAI](https://x.com/protoLabsAI) · [substack](https://substack.com/@protolabsai) · [twitch](https://www.twitch.tv/protoLabsTV) | Social surfaces. |

## Products

Things we want to bring to market. **ORBIS is the first Experiment→Product graduation** (2026-06) — the slot was empty before it. A product gains a roadmap, support, and a market: the things Experiments explicitly don't have. Monetization follows the v5 open-core model (P8) — the substrate stays forkable/MIT, revenue comes from the paid edges (hosted/managed version, premium features, paid teaching, the experience itself), with PWYW + donations alongside.

| Name | Vis | Status | One-liner |
|---|---|---|---|
| **ORBIS** | private → open (planned) | alpha | Local-first, Apple-Silicon-first realtime voice pipeline; also an A2A-capable agent that can delegate work. Graduated from Experiments 2026-06. **First paid product**: open source + a one-time lifetime convenience license for the prebuilt signed download — build from source for everything free ([ADR 0005](../decisions/0005-orbis-first-paid-product.md)). |

## Internal

Not public-facing.

| Name | Vis | One-liner |
|---|---|---|
| **homelab-iac** | private | Self-hosted Proxmox cluster + IaC. Hosts the `proto-labs.ai` services TLD. |
| **gateway** | private | The unified LiteLLM inference gateway at `api.proto-labs.ai` — every LLM call across the studio routes through it. `protoBanana` (image-gen) rides in the same block. The "LiteLLM gateway" the operational layer says everyone shares is this repo. |
| **protoContent** | private | **This repo** (renamed `studio-brand` → `contentMachine` → `protoContent`; went private). The content machine — marketing site + content pipeline + voice-as-code + corpus + MCP. |
| **avaLab** | private | ML experiments on the ava node (A6000) — GGUF / llama.cpp / Ollama + ComfyUI. Prosumer sibling to protoLab. |

*(Internal-only, not in this table or public copy: the multi-operator model — Matt's Dark Factory + `mattLab` / `protoMatt` / `tidyBot`. See `docs/explanation/portfolio.md`.)*

## Outside the brand (referenced, not ours)

- **beads_rust** — Steve Yegge / Dicklesworthstone task tracker. Used for in-repo running-work tracking.
- **Linear** — high-level planning surface.
- **CodeRabbit** — third-party code review (org has it installed).

## Naming conventions

- **camelCase / mixed-case product names** (`protoMaker`, `PilotProtocol`, `MythXEngine`, `AGI-4X`) — first letter follows the case pattern *even at sentence start*. Never lowercase.
- **lowercase tool / repo names** (`release-tools`, `protoMaker`, `rabbit-hole`, `create-protolab`) — these are repo-style names, stay lowercase, hyphenated where multi-word.
- The brand itself — **protoLabs.studio** — see `foundation.md` §0 for wordmark rules.

> Agent personas (Quinn, AVA, Jon, Cindi, etc.) live inside the engine internals and are explicitly **out of scope for the brand**. They are not surfaced in external content at the brand level — if you encounter them, treat as internal-only.
