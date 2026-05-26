# protoLabs.studio — portfolio overview

> What we own and how it composes. Reference doc for understanding the studio's full surface area — not external marketing copy. Use the locked brand foundation (`docs/reference/foundation.md`) when writing public content; use this when reasoning about the studio's domains.
>
> **Domain model locked 2026-05-25** (replaces the prior "six substrates" framing). The studio's surface area sorts into five domains: **Tools**, **Experiments**, **Sites**, **Products**, **Internal**.

## The five domains

| Domain | Definition | Public? |
|---|---|---|
| **Tools** | Patterns people can follow — **bespoke to us.** The dark-factory machinery + infra patterns. Forkable; built for our own use first. | yes (mostly) |
| **Experiments** | Patterns people can follow — **not products.** What we build *with* the tools. Study-and-steal, no roadmap, no support. | mixed |
| **Sites** | Funnels + marketing surfaces (wip). Where the audience meets the work. | yes |
| **Products** | Things we want to bring to market. Currently empty — nothing has crossed from experiment to product yet. | — |
| **Internal** | Not public-facing. Infra + content engine + private labs. | no |

**Tools and Experiments are both "patterns people can follow"** — that's the umbrella the old "patterns to steal" framing now lives under. The difference: a Tool is built to be *reused* (bespoke to us, but the shape transfers); an Experiment is built to *learn* (the pattern transfers, the thing itself isn't meant to be adopted).

We build systems that build themselves. Two people. (Internal: two operators, two dark factories — see below.)

---

## Tools

Patterns people can follow, bespoke to us. The dark-factory machinery + the infra patterns that fall out.

| Repo | Vis | What it does |
|---|---|---|
| [`protoMaker`](https://github.com/protoLabsAI/protoMaker) | public | Autonomous-engineering orchestrator. Named agents, worktree isolation, antagonistic review, 159 MCP tools. **The dark factory.** |
| [`protoCLI`](https://github.com/protoLabsAI/protoCLI) | public | AI agent that lives in the terminal. **`protoSDK` is a package inside protoCLI** — not a separate repo. |
| [`protoAgent`](https://github.com/protoLabsAI/protoAgent) | public | Template for building protoLabs A2A agents on LangGraph. |
| [`protoWorkstacean`](https://github.com/protoLabsAI/protoWorkstacean) | public | Opinionated pluggable pubsub bus for agentic action. The orchestration bus (`workstacean`). |
| [`protoBanana`](https://github.com/protoLabsAI/protoBanana) | public | OSS chat-native image generation + editing. |
| [`protoPatch`](https://github.com/protoLabsAI/protoPatch) | public | Review code. Patch bugs. Land PRs. The studio's own code-review-and-patch tool (CodeRabbit/Clawpatch alternative). |
| [`release-tools`](https://github.com/protoLabsAI/release-tools) | public | Reusable release-notes generator + Discord embed GitHub Action. Used across every protoLabs repo. |
| [`pwnDeck`](https://github.com/protoLabsAI/pwnDeck) | private | Autonomous security research + pen-testing on a Steam Deck. LangGraph + hardware-in-the-loop. (Renamed from protoPen.) |

**The dark factory mechanics:** an operator drives `protoCLI` → which drives `protoMaker` → which orchestrates the agent fleet. `protoMaker` carries `protoSDK` (inside protoCLI) + `protoAgent` as its building blocks. `release-tools` ships the output. This is the loop that built everything else in this doc.

### protoMaker — detail

TypeScript monorepo. React 19 + Express 5 + 15 shared `@protolabsai/*` packages. Claude Agent SDK, LangGraph state graphs, TanStack Router, Tailwind 4. Patterns: named agent teams (Matt frontend, Kai backend, Frank infra), worktree isolation (every feature in its own git worktree), context files (`.automaker/context/` injects studio standards), auto-mode (dependency-aware parallel execution), 159 MCP tools as a Claude Code plugin. Trust architecture: review on every PR, CI on every push, human holds the merge button.

---

## Experiments

Patterns people can follow, not products. What we build with the tools.

| Repo | Vis | What it is |
|---|---|---|
| [`protoLab`](https://github.com/protoLabsAI/protoLab) | private | LLM eval, training, inference on the heavy rig (2× RTX PRO 6000 Blackwell, 192 GB VRAM). LiteLLM gateway, Langfuse, vLLM. CUDA-graph + quantization findings. |
| [`mythxengine-sdk`](https://github.com/protoLabsAI/mythxengine-sdk) | private | Rust substrate for deterministic multi-agent worlds. Genre-agnostic; games are packs. Determinism is the load-bearing promise. |
| [`PilotProtocol3d`](https://github.com/protoLabsAI/PilotProtocol3d) | private | Mech-vs-mech agent battling on a hex grid. LLM agents reason in real time; click-through replay viewer. |
| [`escape-from-qud`](https://github.com/protoLabsAI/escape-from-qud) | private | Agent experiment. |
| [`ORBIS`](https://github.com/protoLabsAI/ORBIS) | private | Agent experiment. |

**protoLab findings worth surfacing:** CUDA graphs on Blackwell deliver 37–470% speedup. INT4 on dense models has no quality loss vs BF16; INT4 corrupts MoE expert routing (keep MoE at BF16). Inference draws 300–340 W per GPU regardless of power limit.

Other public experiments not on the canonical diagram but live: `protoVoice` (full-duplex voice agent on Pipecat), `rabbit-hole.io` (multi-source research agent), `claw-eval`, `compound-rlm`.

---

## Sites

Funnels + marketing surfaces. WIP.

- **marketing** — `protolabs.studio` (this repo's Next frontend)
- **blog** — `protolabs.studio/blog` (Payload-backed)
- **mythxengine** — game site (planned)
- [x.com/protoLabsAI](https://x.com/protoLabsAI)
- [substack.com/@protolabsai](https://substack.com/@protolabsai)
- [twitch.tv/protoLabsTV](https://www.twitch.tv/protoLabsTV)

---

## Products

Things we want to bring to market. **Empty.** Nothing has crossed from experiment to product yet. When something does, it moves here from Experiments and gets a roadmap, support, and a market — the things Experiments explicitly don't have.

---

## Internal

Not public-facing. Infra, the content engine, private labs.

| Repo | Vis | What it is |
|---|---|---|
| [`homelab-iac`](https://github.com/protoLabsAI/homelab-iac) | private | Self-hosted Proxmox cluster. Terraform + Ansible + Docker Compose. Caddy + Cloudflare + Tailscale + Infisical. Hosts the `proto-labs.ai` services TLD. |
| `protoContent` | private | **This repo** (renamed `studio-brand` → briefly `contentMachine` → `protoContent`; went private). The studio's **content machine**: marketing site (`protolabs.studio`) + content pipeline (idea → outline → draft → cut → publication) + voice-as-code + corpus capture + MCP server. The `protoContent` box in the dark-factory diagram — takes work from `workstacean` + the dark factory and publishes outward. |
| [`avaLab`](https://github.com/protoLabsAI/avaLab) | private | ML experiments on the ava node — single A6000, GGUF / llama.cpp / Ollama + ComfyUI image-gen + `banana.proto-labs.ai` gradio host. Prosumer sibling to protoLab. |

### Hardware (the floor under Internal)

- **ava** — NVIDIA A6000 48 GB, 125 GB RAM, 24 cores, 16 TB RAID 1. AI + media platform.
- **protolabs** — 2× RTX PRO 6000 Blackwell (192 GB total VRAM), 62 GB RAM, 32 cores. Heavy inference.
- **pve01** — Proxmox control plane, 126 GB RAM. Infisical lives here.
- **Pi** — Raspberry Pi, Home Assistant.

---

## The dark factory + orchestration layer

```
External surfaces (Linear · Social Media · Discord · Google Workspace · GitHub · Internet)
         ↕
   workstacean (bus)  ──→  protoContent (content machine)
         ↓
   protoMaker  ←  protoCLI (+protoSDK)  +  protoAgent
         ↑
      Actor (operator)
```

`workstacean` (the `protoWorkstacean` bus) is the nervous system — it talks to the external surfaces and routes work. `protoContent` (this repo) is the content machine that publishes outward. The dark factory itself is `protoMaker` driven by an operator through `protoCLI`.

### Multi-operator (INTERNAL ONLY — not in public story)

The studio runs **two dark factories**, same tooling, separate work:

- **Josh's factory** — the primary. protoMaker + protoCLI + protoAgent + the protoLabs API + protoBanana.
- **Matt's Dark Factory** — a second operator running his own protoMaker + protoCLI + protoAgent instance, with his own experiments (`tidyBot`). Related repos: `mattLab`, `protoMatt` (Matt's personal brand/content).

The public brand stays at the "two people" abstraction — it does **not** name the operator split, Matt specifically, or the multi-factory model. Foreground the work, not the org chart. (P6.)

---

## Naming + vocabulary

| Pattern | Examples | Notes |
|---|---|---|
| **`proto-*` prefix** | `protoMaker`, `protoCLI`, `protoAgent`, `protoBanana`, `protoPatch`, `protoWorkstacean`, `protoLab`, `protoVoice` | Studio-owned tools + infra. camelCase. |
| **agent-coded name** | `pwnDeck` | Specialized agents that signal identity through naming (security culture); camelCase, no `proto-` prefix. |
| **machine names** | `workstacean`, `protoContent` | The orchestration-layer boxes (bus + content machine). |
| **Custom-cased experience name** | `PilotProtocol3d`, `MythXEngine`, `AGI-4X`, `ORBIS` | Experiments. Each capitalized verbatim. |
| **lowercase-hyphenated** | `mythxengine-sdk`, `release-tools`, `homelab-iac`, `escape-from-qud`, `rabbit-hole.io` | Repo-style utility names. |
| **Persona ⟷ node** | `ava` (agent) ⟷ `ava` (the A6000 server) | Symmetric naming where compute is an agent's home. |

Cross-repo vocabulary still in use: **worktree isolation** (protoMaker), **context files** (protoMaker), **engagement mode** (pwnDeck), **determinism** (mythxengine-sdk), **pack** (mythxengine-sdk), **fleet** (the agents working a project), **dark factory** (the lights-out agent dev loop).

### Operational layer (what every repo shares)

LiteLLM gateway · Langfuse tracing · Tailscale mesh · Cloudflare DNS + Caddy TLS · Infisical secrets · GitHub Actions CI · Discord webhooks · MCP server pattern. Any new repo that doesn't talk to LiteLLM, lacks Langfuse traces, and doesn't deploy via Docker Compose is operating against the grain.

### Domain refinement: `proto-labs.ai`

`protolabs.studio` is the **public brand domain**. `proto-labs.ai` is the **services TLD** on the homelab (real TLS, Cloudflare DNS, Tailscale-gated writes). Never substitute one for the other in copy. The brand never *leads with* `proto-labs.ai`, but practitioners poking at the stack will see the subdomains in service responses — and that's fine.

---

## Content opportunities the audience filter says yes to

- *"How we run a 2-person studio on a homelab"* — the BOM, real costs
- *"Self-hosting LiteLLM + Langfuse + vLLM behind Caddy + Cloudflare + Tailscale"* — exact stack, what broke
- *"CUDA graphs on Blackwell — 37–470% speedup"* — protoLab findings as a video
- *"Worktree-isolated parallel agents"* — the protoMaker pattern that lets two people ship at fleet scale
- *"Deterministic agent worlds"* — the mythxengine determinism guarantee
- *"Antagonistic review across the stack"* — protoMaker (Quinn QA) + protoPatch + protoContent (Jon)

These are *patterns we shipped*. The breakdowns surface them; the public repos are forkable.

## Open questions

- **Products is empty.** First experiment→product graduation is unscoped. What crosses, and what does "bring to market" mean for the studio (PWYW per P8)?
- **protoSDK packaging.** Lives inside protoCLI today. If it ever needs independent versioning, it splits out — not before.
- **`escape-from-qud` / `ORBIS` descriptions.** Listed, undescribed. Need a one-liner each.
- **Per-domain briefs.** This doc is the index. Per-tool detail (FAQ, design rationale, failure modes) gets its own file under `docs/portfolio/` if/when wanted.
