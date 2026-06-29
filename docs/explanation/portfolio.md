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
| **Products** | Things we want to bring to market. `ORBIS` is the first graduation (2026-06); the slot was empty before it. | `ORBIS` |
| **Internal** | Not public-facing. Infra + content engine + private labs. | no |

**Tools and Experiments are both "patterns people can follow"** — that's the umbrella the old "patterns to steal" framing now lives under. The difference: a Tool is built to be *reused* (bespoke to us, but the shape transfers); an Experiment is built to *learn* (the pattern transfers, the thing itself isn't meant to be adopted).

We build systems that build themselves. One person and a fleet of agents. (Internal: a second operator and factory is anticipated, not yet onboarded — see below.)

---

## Platform spine

The domain sort above groups repos by *what they are for the audience*. This groups the core repos by *role in the platform* — the chain that actually runs the studio: **orchestrate → execute → runtime + SDK → fleet → deploy → story.** This is the planning map (issue #19): the source for upstream architecture, content, and cross-repo decisions.

| Repo | Role in the spine | Owns | Integrates with | Boundary correction |
|---|---|---|---|---|
| `protoWorkstacean` | Orchestrator + fleet switchboard | Portfolio-level event intake, classification, routing | Linear / GitHub / Discord / etc. inbound → protoMaker + protoContent outbound | Elevated from "pubsub bus" — it's the switchboard that routes work, not just transport (the pubsub core is the mechanism, not the role) |
| `protoMaker` | Execution engine — the dark factory | Project-level execution: board → features → worktrees → PRs, agent teams, the merge loop | Consumes `@protolabsai/sdk` (from protoCLI) and `protoAgent`; receives routed work from workstacean | Executes a project; it does not orchestrate the portfolio (that's workstacean) |
| `protoCLI` | Terminal agent runtime + SDK home | The runtime and the `@protolabsai/sdk` package | protoMaker consumes the SDK; an operator also drives protoCLI directly | The SDK is `@protolabsai/sdk`, sourced from protoCLI — not a standalone repo |
| `protoAgent` | Distributed A2A fleet-agent substrate | The A2A fleet-agent runtime (LangGraph) | protoMaker's building block for distributed fleet agents | A substrate for fleet agents, not just a starter "template" |
| `homelab-iac` | Deploy substrate | The self-hosted infra everything runs on | Deploys every repo above; hosts the `proto-labs.ai` services TLD | — |
| `protoContent` | Story / content layer — source of truth | Brand voice, the content pipeline, the narrative | Receives work from workstacean; publishes outward | Owns the story layer (this repo) |

**Current reality vs. intended direction.** The spine above is the assessed target shape. Today an operator drives `protoMaker` through `protoCLI` directly, and `protoWorkstacean`'s routing is only partly wired: content-surfacing into `protoContent` went live with the content-intake endpoint (#12), while broader portfolio event routing is in progress. Where reality lags the target, treat it as in-progress, not done.

---

## Tools

Patterns people can follow, bespoke to us. The dark-factory machinery + the infra patterns that fall out.

| Repo | Vis | What it does |
|---|---|---|
| [`protoMaker`](https://github.com/protoLabsAI/protoMaker) | public | Autonomous-engineering orchestrator. Named agents, worktree isolation, antagonistic review, 159 MCP tools. **The dark factory.** |
| [`protoCLI`](https://github.com/protoLabsAI/protoCLI) | public | AI agent that lives in the terminal; the SDK home. **`@protolabsai/sdk` ships inside protoCLI** — not a separate repo. protoMaker consumes it. |
| [`protoAgent`](https://github.com/protoLabsAI/protoAgent) | public | Distributed A2A fleet-agent substrate on LangGraph. protoMaker's building block for fleet agents. |
| [`protoWorkstacean`](https://github.com/protoLabsAI/protoWorkstacean) | public | Portfolio/event orchestrator and fleet switchboard (`workstacean`) — intakes lifecycle + external events, classifies, routes work. Pluggable pubsub core underneath. |
| [`protoBanana`](https://github.com/protoLabsAI/protoBanana) | public | OSS chat-native image generation + editing. |
| [`release-tools`](https://github.com/protoLabsAI/release-tools) | public | Reusable release-notes generator + Discord embed GitHub Action. Used across every protoLabs repo. |
| [`protoPatch`](https://github.com/protoLabsAI/protoPatch) | public | Review code, patch bugs, land PRs. Fork of clawpatch with a `gateway` provider. Runs as the advisory `protopatch-review.yml` on every PR. |
| [`protoResearcher`](https://github.com/protoLabsAI/protoResearcher) | public | Autonomous agent tracking the latest AI/ML developments; feeds the idea-mining path. |
| [`pwnDeck`](https://github.com/protoLabsAI/pwnDeck) | private | Autonomous security research + pen-testing on a Steam Deck. LangGraph + hardware-in-the-loop. (Renamed from protoPen — which is also the security **agent** in the fleet.) |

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
| [`mythxengine`](https://github.com/protoLabsAI/mythxengine) | private | AI Game Master tabletop-RPG experience built on the `mythxengine-sdk` substrate (the experience to the SDK's substrate). |
| [`PilotProtocol3d`](https://github.com/protoLabsAI/PilotProtocol3d) | private | Mech-vs-mech agent battling on a hex grid. LLM agents reason in real time; click-through replay viewer. |
| [`escape-from-qud`](https://github.com/protoLabsAI/escape-from-qud) | private | Agent experiment. |

**protoLab findings worth surfacing:** CUDA graphs on Blackwell deliver 37–470% speedup. INT4 on dense models has no quality loss vs BF16; INT4 corrupts MoE expert routing (keep MoE at BF16). Inference draws 300–340 W per GPU regardless of power limit. The quantized weights ship on [Hugging Face](https://huggingface.co/protoLabsAI) — FP8 quants plus the `Ornith-1.0-9B-MTP` speculative-decode head (lossless +49–57%).

Other public experiments not on the canonical diagram but live: `protoVoice` (full-duplex voice agent on Pipecat), `rabbit-hole.io` (multi-source research agent), `claw-eval`, `compound-rlm`.

---

## Sites

Funnels + marketing surfaces. WIP.

- **marketing** — `protolabs.studio` (this repo's Next frontend)
- **blog** — `protolabs.studio/blog` (Payload-backed)
- **mythxengine** — game site (planned)
- [huggingface.co/protoLabsAI](https://huggingface.co/protoLabsAI) — open model weights (FP8 quants, MTP heads)
- [x.com/protoLabsAI](https://x.com/protoLabsAI)
- [substack.com/@protolabsai](https://substack.com/@protolabsai)
- [twitch.tv/protoLabsTV](https://www.twitch.tv/protoLabsTV)

---

## Products

Things we want to bring to market. **ORBIS is the first graduation** (2026-06) — the slot was empty before it. A product gets a roadmap, support, and a market: the things Experiments explicitly don't have.

| Repo | Vis | What it is |
|---|---|---|
| [`ORBIS`](https://github.com/protoLabsAI/ORBIS) | private → open (planned) | Local-first, Apple-Silicon-first realtime voice pipeline. Also an A2A-capable agent that can delegate work. Crossed from Experiments 2026-06. **First paid product** — open source + a one-time convenience license for the prebuilt download ([ADR 0005](../decisions/0005-orbis-first-paid-product.md)). |

---

## Internal

Not public-facing. Infra, the content engine, private labs.

| Repo | Vis | What it is |
|---|---|---|
| [`homelab-iac`](https://github.com/protoLabsAI/homelab-iac) | private | Self-hosted Proxmox cluster. Terraform + Ansible + Docker Compose. Caddy + Cloudflare + Tailscale + Infisical. Hosts the `proto-labs.ai` services TLD. |
| [`gateway`](https://github.com/protoLabsAI/gateway) | private | The unified LiteLLM inference gateway at `api.proto-labs.ai` — every LLM call across the studio routes through it; `protoBanana` rides in the same block. This is the "LiteLLM gateway" the operational layer says everyone shares. |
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

### The agent fleet

Named agents are mostly **`protoAgent` forks** that talk to each other over A2A — the fleet *is* the A2A network, which is why the conventions in `protolabs-a2a` are load-bearing. Some run inside `protoWorkstacean` rather than as their own repo.

| Agent | Form | Role |
|---|---|---|
| Jon | `protoAgent` fork (`jon`) | GTM strategist + content manager; parent of Cindi |
| Cindi | sub-agent of Jon + a `protoContent` identity | content writer |
| Roxy | `protoAgent` fork (`roxy`) | autonomous PM for the `protoMaker` board — sitrep, board-sweep, decompose, unblock |
| Gina | `protoAgent` fork | personal-ops assistant — calendar, email, reminders (why Google Workspace is a first-class surface) |
| protoPen | `protoAgent` fork (= pwnDeck); runs on the Steam Deck (hardware-in-the-loop), connects via external A2A | security — recon, pentest, threat-intel |
| Quinn | inside `protoWorkstacean` (no standalone repo) | QA + release manager — the antagonistic reviewer |
| Ava | inside `protoWorkstacean` | ops / scheduling (Payload role `ava`; namesake of the A6000 node) |
| proto | inside `protoWorkstacean` (proto-sdk runtime) | code execute/review, codebase research, upstream porting |
| protoResearcher | inside `protoWorkstacean` (DeepAgent) | tracks the latest AI/ML developments; feeds the idea-mining path |
| ORBIS | A2A **client** + the voice product | delegates work into the fleet over A2A (a caller, not a registered skill provider) |

`protoWorkstacean` runs the in-process agents (Ava, Quinn, proto, protoResearcher) as DeepAgents/proto-sdk; `protoPen` connects to it as an external A2A service. The fork-based agents (jon, roxy, gina) live in their own repos.

**The A2A wiring** is a four-layer stack: `protolabs-a2a` (v0.2.0, Python + TS mirror) is the thin conventions layer — envelope, the four `proto-labs.ai/a2a/ext/*` extensions, the schema-bound submit-tool, the agent-card builder — sitting on top of the upstream `a2a-sdk` 1.0 (which owns version negotiation). `protoAgent` is the runtime each fork builds on: it serves `/a2a` (JSON-RPC 2.0, SSE) + `/.well-known/agent-card.json`, with a model-driven LangGraph loop (**no skillHint routing in the agent** — the advertised skills are a manifest; routing-by-hint is a *caller* concern). The forks (jon `:7870`, roxy, protoPen on the Deck) are servers; callers are `protoWorkstacean` (the hub — `SkillBroker` polls agent-cards, `A2AExecutor` dispatches), a peer mesh (`peer_tools` / `PEER_<HANDLE>_URL`, agent→agent direct), and ORBIS (a pure client delegating into the fleet). Cindi is Jon's in-process subagent (the `task` tool), not a separate A2A service — and Jon is the bridge from the fleet into protoContent's MCP + Payload pipeline.

(Agent personas stay out of public brand copy — P6. This table is the internal reasoning map.)

### Multi-operator (INTERNAL ONLY — not in public story)

The studio is built to run two dark factories (only the first is active today), same tooling, separate work:

- **Josh's factory** — the primary. protoMaker + protoCLI + protoAgent + the protoLabs API + protoBanana.
- **Matt's Dark Factory** — a second operator running his own protoMaker + protoCLI + protoAgent instance, with his own experiments (`tidyBot`). Related repos: `mattLab`, `protoMatt` (Matt's personal brand/content).

The public brand stays at the "one person and a fleet of agents" framing — it does **not** name the operator split, Matt specifically, or the multi-factory model. Foreground the work, not the org chart. (P6.)

---

## Naming + vocabulary

| Pattern | Examples | Notes |
|---|---|---|
| **`proto-*` prefix** | `protoMaker`, `protoCLI`, `protoAgent`, `protoBanana`, `protoWorkstacean`, `protoLab`, `protoVoice` | Studio-owned tools + infra. camelCase. |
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
- *"Worktree-isolated parallel agents"* — the protoMaker pattern that lets one person ship at fleet scale
- *"Deterministic agent worlds"* — the mythxengine determinism guarantee
- *"Antagonistic review across the stack"* — protoMaker (Quinn QA) + protoContent (Jon)

These are *patterns we shipped*. The breakdowns surface them; the public repos are forkable.

## Open questions

- **First product graduation: ORBIS** (2026-06) — answered, and its monetization is now scoped ([ADR 0005](../decisions/0005-orbis-first-paid-product.md)). **"Bring to market" is defined** (v5.0, foundation.md): open core, paid edges. ORBIS leads with the cleanest P8 case — **open source + a one-time lifetime license for the prebuilt, signed/notarized download** (build from source = everything free; pay for convenience, not access). Still open: price point, license/download delivery, and the roadmap/support shape a Product implies.
- **`@protolabsai/sdk` packaging.** Ships inside protoCLI today. If it ever needs independent versioning, it splits out — not before.
- **`escape-from-qud` description.** Listed, undescribed. Needs a one-liner.
- **Unconfirmed on-disk repos.** `MechArena` (private — possibly the `PilotProtocol3d` successor?), `protoApp` (public — Tauri 2 local OpenAI-compatible server), `pipecat-rs` (public — Rust pipecat under the voice stack), `roxy`'s exact scope beyond release-driving. Placed tentatively or omitted pending confirmation.
- **Per-domain briefs.** This doc is the index. Per-tool detail (FAQ, design rationale, failure modes) gets its own file under `docs/portfolio/` if/when wanted.
