# protoLabs.studio — product & experiment inventory

Running list of what we're building. Source-of-truth for how products are *named, capitalized, and described* in content. Update as things land or get renamed.

Status: `concept` · `pre-alpha` · `alpha` · `released` · `paused` · `archived`

## Substrates

The layers we own. See `docs/explanation/portfolio.md` for the full picture.

| Name                | Type                | Repo                                                            | One-liner                                                                                                                                                  |
| ------------------- | ------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **protoMaker**      | Engine — public name | [`protoMaker`](https://github.com/protoLabsAI/protoMaker)       | Autonomous-engineering orchestrator. Fleet of agents, Kanban board, worktree isolation, 159 MCP tools. The dark factory.                                   |
| **Automaker**       | Internal codename   | (same repo, code-only)                                          | What we call protoMaker *in code* — `@protolabsai/*` packages, `.automaker/` directory. **Never used externally.**                                          |
| **protoLab**        | Model substrate (heavy) | [`protoLab`](https://github.com/protoLabsAI/protoLab)       | LLM eval, training, inference infra on the **heavy** rig (`protolabs` node — 2× RTX PRO 6000 Blackwell, 192 GB VRAM). FP8/vLLM. LiteLLM gateway, Langfuse, vLLM. |
| **avaLab** `[private]` | Model substrate (prosumer) | [`avaLab`](https://github.com/protoLabsAI/avaLab)        | Companion to protoLab on the **prosumer** rig (`ava` node — RTX A6000, 48 GB VRAM). GGUF / llama.cpp / Ollama lab + ComfyUI image-gen + `banana.proto-labs.ai` gradio host. Shares `lab-core` via pinned git rev. Currently private. |
| **mythxengine-sdk** | World substrate     | [`mythxengine-sdk`](https://github.com/protoLabsAI/mythxengine-sdk) | Rust substrate for deterministic multi-agent autonomous-agent research in MMO-shaped worlds. Genre-agnostic; games are packs.                              |
| **homelab-iac**     | Infrastructure      | [`homelab-iac`](https://github.com/protoLabsAI/homelab-iac)     | The IaC under everything. Self-hosted Proxmox cluster, Terraform + Ansible + Docker Compose, Caddy + Tailscale + Infisical. Hosts the `proto-labs.ai` TLD. |
| **studio-brand**    | Brand substrate     | [`studio-brand`](https://github.com/protoLabsAI/studio-brand)   | This repo. Voice-as-code, corpus capture, content strategy. Decision-record / hard-gated planning methodology lives here as our own; not pitched as a separate product. |

**Naming rule** for `protoMaker` / `Automaker`: internally we say Automaker (in code, internal docs, agent contexts). Externally — anything user-facing, marketing, blog, social, README headers — we say **protoMaker**. The GitHub repo slug `protoLabsAI/protoMaker` matches the external name.

## Experiments (public-facing)

| Name              | Type                | Status     | One-liner                                                                                |
| ----------------- | ------------------- | ---------- | ---------------------------------------------------------------------------------------- |
| **PilotProtocol** | Game / experiment   | Pre-alpha  | Mech-vs-mech agent battling on a hex grid; reasoning panels; click-through replay viewer. |
| **MythXEngine**   | Game / generator    | In progress | TTRPG world & story generator; ships agent-driven, players added later.        |
| **AGI-4X**        | Repo / experiment   | Active     | `[needs input]` — 4X / strategy direction?                                                |
| **rabbit-hole**   | Research platform   | Released   | Multi-source research agent that builds a knowledge graph from a topic and a budget.                            |
| **pwnDeck**       | Specialized agent   | Active     | Autonomous security research + pen-testing on a Steam Deck (PortaPack H4M, Flipper Zero, WiFi Marauder, BlackArch). LangGraph + hardware-in-the-loop. Engagement modes PASSIVE / ACTIVE / REDTEAM. *(Renamed from protoPen 2026-05-21.)* |
| **protoVoice**    | Specialized agent   | Active     | Sub-200ms voice agent. Whisper (ASR) + Kokoro (TTS) + vLLM (reasoning). Hosted at `voice.proto-labs.ai`.        |
| **survival game** | Game / experiment   | Concept    | Survival sim, work-in-progress. Working title.                                           |

## Open-source patterns (formerly framed as "byproducts")

Shipped as **patterns to study and steal**, not products to be used — see `foundation.md` north-star P7. Anyone can fork; no roadmap negotiations, no smoothing for newcomers.

| Name                | Type                   | Status   | One-liner                                                                              |
| ------------------- | ---------------------- | -------- | -------------------------------------------------------------------------------------- |
| **release-tools**   | GitHub Action / library | Released | Reusable release-notes generator + Discord embed action, used across protoLabs repos.  |
| **create-protolab** | npx CLI                 | Released | Scaffolds new projects with protoLabs methodology.                                     |
| **studio-brand**    | Internal repo           | Bootstrapping | This repo — brand & content strategy hub.                                          |

## Concept / unscoped

| Name             | Notes                                                                                                |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| Tournament series | Recurring AI-model benchmark / showmatch format. Idea only at this stage. Not a branded property yet. |

## Outside the brand (referenced, not ours)

- **Clawpatch** — openclaw's automated code-review tool. Under evaluation as a CodeRabbit alternative.
- **beads_rust** — Steve Yegge / Dicklesworthstone task tracker. Considered for in-repo task decomposition.
- **Linear** — high-level planning surface (kept above repo-level decomposition).
- **CodeRabbit** — current code review tool, possibly replaced by Clawpatch.

## Naming conventions

- **camelCase / mixed-case product names** (`protoMaker`, `PilotProtocol`, `MythXEngine`, `AGI-4X`) — first letter follows the case pattern *even at sentence start*. Never lowercase.
- **lowercase tool / repo names** (`release-tools`, `studio-brand`, `protoMaker`, `rabbit-hole`, `create-protolab`) — these are repo-style names, stay lowercase, hyphenated where multi-word.
- The brand itself — **protoLabs.studio** — see `foundation.md` §0 for wordmark rules.

> Agent personas (Quinn, AVA, Jon, Cindi, etc.) live inside the engine internals and are explicitly **out of scope for the brand**. They are not surfaced in external content at the brand level — if you encounter them, treat as internal-only.
