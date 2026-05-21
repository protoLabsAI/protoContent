# protoLabs.studio — portfolio overview

> What we own and how it composes. Reference doc for understanding the studio's full surface area — not external marketing copy. Use the locked brand foundation (`docs/brand/foundation.md`) when writing public content; use this when reasoning about the studio's stack.

## At a glance

The studio runs on **six substrates**. Within the Models substrate, two sibling repos split by hardware tier — `protoLab` for the Blackwell heavy rig, `avaLab` for the A6000 prosumer rig. Counted as one substrate; tracked as two repos.



Two people. **Six substrates**, all open source, all running on hardware we own. **A fleet of agents** that uses the substrates to ship the work. **Experiences** that come out of the fleet (games, simulators) and **specialized agents** that compose the substrates for narrower domains (security, research, voice).

We build systems that build themselves.

## The layering

```
[Audience]
   ↑
[Brand]                    studio-brand
[Experiences]              PilotProtocol · MythXEngine (game) · AGI-4X · survival-game
[Specialized agents]       protoPen · rabbit-hole · protoVoice
[Substrates]               protoMaker (engineering) · mythxengine-sdk (worlds)
                           protoLedger (planning) · protoLab (models)
[Infrastructure-as-code]   homelab-iac (Proxmox, Terraform, Ansible, Docker Compose)
[Hardware]                 ava (A6000, 48GB) · protolabs (2× RTX PRO 6000, 192GB)
                           pve01 (Proxmox control) · Pi (Home Assistant)
```

Read it bottom-up: hardware lives in a homelab; IaC provisions and configures it; substrates run on it; specialized agents compose the substrates; experiences are what comes out and what the audience consumes; brand is how we communicate about all of it.

## The six substrates

### 1. Infrastructure — [`homelab-iac`](https://github.com/protoLabsAI/homelab-iac)

The literal foundation. Self-hosted Proxmox cluster across four nodes:

- **ava** — NVIDIA A6000 48 GB, 125 GB RAM, 24 cores, 16 TB RAID 1. AI + media platform.
- **protolabs** — 2× RTX PRO 6000 Blackwell (192 GB total VRAM), 62 GB RAM, 32 cores. Heavy inference.
- **pve01** — Proxmox control plane, 126 GB RAM, 24 cores. Infisical lives here.
- **Pi** — Raspberry Pi, Home Assistant.

Stack: **Terraform** (Proxmox provider) → **Ansible** (configuration) → **Docker Compose** (services) → **Infisical** (secrets, self-hosted) → **Caddy + Cloudflare** (TLS) → **Tailscale** (private mesh).

Services run on `proto-labs.ai` subdomains (`ai`, `chat`, `langfuse`, `voice`, `secrets`).

### 2. Models — [`protoLab`](https://github.com/protoLabsAI/protoLab) + [`avaLab`](https://github.com/protoLabsAI/avaLab) `[private]`

What runs on the hardware. Two sibling repos split by node tier:

**[`protoLab`](https://github.com/protoLabsAI/protoLab)** — the **heavy** rig (`protolabs` node, 2× RTX PRO 6000 Blackwell, 192 GB VRAM). FP8/vLLM lab. State-of-the-art at scale.

- **`infra/gateway/`** — LiteLLM proxy. The model gateway every other service hits. Langfuse for tracing.
- **`infra/vllm/`** — local inference systemd service.
- **`evals/`** — eval suite. Claw-eval agent tasks. Function-call, RAG, creative, coding.
- **`training/`** — fine-tuning workspace (LLaMA-Factory, TRL).
- **`models/`** — model inventory, vllm-swap configs, benchmarks.

Substantial findings: CUDA graphs on Blackwell deliver 37–470% speedup. INT4 on dense models has no quality loss vs BF16; INT4 corrupts MoE expert routing (keep MoE at BF16). Inference draws 300–340 W per GPU regardless of power limit.

**[`avaLab`](https://github.com/protoLabsAI/avaLab)** `[private]` — the **prosumer** rig (`ava` node, single RTX A6000, 48 GB VRAM). GGUF / llama.cpp / Ollama lab + ComfyUI image-gen + gradio app host. Companion to `protoLab` — shares the `lab-core` library via pinned git rev; each repo's CLAUDE.md links to the other.

- **`experiments/`** + **`evals/`** — what fits in 48 GB at what tok/s; quantization comparisons; A6000 thermal + sustained-load profiling.
- **`infra/comfyui/`** — ComfyUI systemd unit + Qwen-Image workflow library (gen, edit, multiref, region-edit, bgremove, outpaint).
- **`infra/gradio-app/`** — `banana.proto-labs.ai` host for the protoBanana test/eval UI.
- **`training/`** — fine-tunes that fit on a single A6000.

The split exists because the two cards demand different optimization regimes (FP8/vLLM at the high end vs. GGUF/llama.cpp at the prosumer end) and different workload mixes (research-tier model eval vs. image-gen + small-model serving). Cross-cutting work that applies to both lives in `protoLab`.

### 3. Engineering — [`protoMaker`](https://github.com/protoLabsAI/protoMaker)

The dark factory. TypeScript monorepo. React 19 + Express 5 + 15 shared `@protolabsai/*` packages. Claude Agent SDK, LangGraph state graphs, TanStack Router, Tailwind 4.

Patterns:

- **Named agent teams** — domain-expert personas (Matt frontend, Kai backend, Frank infra) with memory and isolated workspaces.
- **Worktree isolation** — every feature runs in its own git worktree; parallel agents, zero conflicts.
- **Context files** — `.automaker/context/` injects studio coding standards into every agent session.
- **Auto-mode** — dependency-aware execution order, agents in parallel where possible.
- **159 MCP tools** as a Claude Code plugin.
- **Real-time streaming** with mid-flight redirection.

Trust architecture: CodeRabbit reviews every PR; CI runs on every push; the human holds the merge button.

### 4. Worlds — [`mythxengine-sdk`](https://github.com/protoLabsAI/mythxengine-sdk)

A Rust substrate for multi-agent autonomous-agent research in persistent MMO-shaped worlds. Genre-agnostic; games are *packs* that compose with it.

Crates:

- **`substrate/`** (`mythx_substrate`) — the resolver, ECS host loop, recorder, scenario loader, snapshot/restore, session verifier.
- **`wire/`** (`mythx_wire`) — gRPC bidirectional transport (tonic) for federated agents.
- **`packs/core_survival/`** — first reference pack: position/movement, items, inventory, perception, needs, goals.
- **`host_bin/`** (`mythx_host`) — CLI for local runs, federated gRPC server mode, session resume + verify.
- **`python/mythx_sdk/`** — Python SDK for federated agents.

**Determinism is the load-bearing promise**: for any `(engine_version, pack_versions, scenario_version, seed, locked_plan_batches)`, the resolver produces bit-identical state, events, and diffs across runs. The replay verifier is the backstop.

### 5. Planning — [`protoLedger`](https://github.com/protoLabsAI/protoLedger)

The decision-record pipeline. Idea → MVP-scope → Decisions → Task graph → Handoff (Linear or filesystem). Each phase is a hard gate; nothing advances until the gate passes.

- **TypeScript** server + Claude Code plugin + OpenCode integration + bundled MCP server.
- **JSON Schemas (draft-07)** as the data contract — `studio-brand` directly adapts this pattern.
- **Antagonistic review** at each gate via skeptical-lens subagents.
- **POC / MVP / Full** strictness tiers per project — gates calibrate to the work.

### 6. Brand — [`studio-brand`](https://github.com/protoLabsAI/studio-brand) (this repo)

Voice-as-code. Schemas → specs → core lib → HTTP server → MCP server. 17 voice + north-star principles, 58 lexicon entries, 7 style rules, 11 surface templates. Corpus capture for eventual distribution fine-tuning. See `docs/dev/architecture.md` and `docs/brand/foundation.md`.

## Specialized agents on top

Built on the substrates; not themselves substrates.

- **[`protoPen`](https://github.com/protoLabsAI/protoPen)** — autonomous security research + pen-testing agent. LangGraph + hardware-in-the-loop on a Steam Deck (PortaPack H4M, Flipper Zero, WiFi Marauder, BlackArch). Engagement modes (PASSIVE / ACTIVE / REDTEAM) gate tool access by risk. Hybrid-search knowledge store (SQLite + sqlite-vec + FTS5). A2A JSON-RPC endpoint. Discord webhook integration.
- **`rabbit-hole`** — multi-source research agent that builds a knowledge graph from a topic and a budget. Stops when the budget runs out or the marginal information rate drops below threshold.
- **`protoVoice`** — sub-200ms voice agent. Whisper (ASR) + Kokoro (TTS) + vLLM (reasoning). Lives at `voice.proto-labs.ai`.

## Experiences

What we ship to the audience. These are products to be consumed, per P7.

- **PilotProtocol** — mech-vs-mech agent battling on a hex grid. LLM agents reason in real time; replay viewer is click-through.
- **MythXEngine** (the consumer game) — AI-driven TTRPG world & story generator. Built on `mythxengine-sdk`.
- **AGI-4X** — 4X / strategy direction. In development.
- **survival game** — concept-stage.

## Naming and vocabulary patterns

| Pattern | Examples | Notes |
|---|---|---|
| **`proto-*` prefix** | `protoMaker`, `protoLab`, `protoLedger`, `protoPen`, `protoVoice` | Substrate or studio-owned infrastructure. camelCase, first letter follows the case pattern even at sentence start. |
| **Custom-cased experience name** | `PilotProtocol`, `MythXEngine`, `AGI-4X` | Consumer-facing experiences. Each has its own naming logic, capitalized verbatim. |
| **lowercase-hyphenated** | `studio-brand`, `release-tools`, `mythxengine-sdk`, `rabbit-hole`, `homelab-iac`, `create-protolab` | Repo-style names — utility libraries, SDKs, scaffolds. Stay lowercase. |
| **Persona ⟷ node** | `AVA` (agent) ⟷ `ava` (the A6000 server hosting AI stack) | Where persistent compute is the home for an agent, the node name matches the agent persona. Symmetric naming. |

### Cross-repo vocabulary

- **substrate** — foundation other things compose with. `mythxengine-sdk` introduced the term; useful across all six layers.
- **pack** — domain-specific bundle that plugs into a substrate (`mythxengine-sdk`). Could extend to `protoMaker` agent-team packs or `studio-brand` surface packs.
- **determinism / deterministic** — load-bearing for `mythxengine-sdk`. Any simulation we ship needs to be replayable.
- **worktree isolation** — `protoMaker`'s pattern for parallel agent work without conflicts.
- **context files** — `protoMaker`'s pattern for injecting studio rules into every agent session.
- **engagement mode** — `protoPen`'s pattern for risk-gated tool access (PASSIVE / ACTIVE / REDTEAM). Generalizable to any agent that touches external systems.
- **fleet** — the team of agents working a project. Studio-brand term.
- **dark factory** — the lights-out agent-driven dev loop. Studio-brand term for `protoMaker`'s mode of operation.
- **pattern** — what our infrastructure ships as (study-and-steal). P7.

## Domain refinement: `proto-labs.ai`

Earlier framing said proto-labs.ai is "internal infrastructure, never public-facing." More accurate now: it's our **services TLD on the homelab**. Real TLS certs, Cloudflare DNS, Tailscale-protected write paths but routable. The brand never *leads with* it (marketing copy never points at `chat.proto-labs.ai`), but practitioners poking at the stack will see the subdomains in service responses, Discord embed footers, etc. — and that's fine.

Locked rule stays: **`protolabs.studio` is the public brand domain. `proto-labs.ai` is the services domain. Never substitute one for the other in copy.**

## Operational substrate (what everything shares)

- **LiteLLM gateway** — the model proxy every service hits.
- **Langfuse** — LLM tracing + scoring + experiments.
- **Tailscale** — private mesh; default for inter-service access.
- **Cloudflare DNS + Let's Encrypt via Caddy** — TLS.
- **Infisical** — secrets management, self-hosted.
- **GitHub Actions** — CI for every repo.
- **Discord** — community + alerts. Webhook integrations across repos.
- **MCP server pattern** — every substrate exposes one. `protoMaker` has 159 tools; `studio-brand` has 6; `protoLedger` has its own set.

This is the *operational pattern* the studio runs on. Any future substrate that doesn't talk to LiteLLM, doesn't have Langfuse traces, doesn't expose an MCP server, and doesn't deploy via Docker Compose is operating against the grain.

## Content opportunities the audience filter says yes to

The §3 audience filter (practitioners ready for where we are) loves the homelab + substrate story. High-leverage breakdown candidates:

- *"How we run a 2-person studio on a $40k homelab"* — concrete spec, real costs, the BOM
- *"Self-hosting LiteLLM + Langfuse + vLLM behind Caddy + Cloudflare + Tailscale"* — the exact stack, exact decisions, what broke
- *"Why we run our own inference instead of paying per-token"* — operator math
- *"CUDA graphs on Blackwell — 37–470% speedup, here's where it matters"* — `protoLab` findings shaped as a video
- *"Worktree-isolated parallel agents: the pattern that lets two people ship 194 features"* — `protoMaker` core pattern as a YouTube hero piece
- *"Deterministic agent worlds with the mythxengine substrate"* — the determinism guarantee shaped as a long-form post
- *"Antagonistic review across every substrate"* — the pattern from `protoLedger` + how it shows up in `protoMaker` + `studio-brand`

These are *patterns we shipped*. Per P7, the breakdowns surface them; the repos are forkable.

## Open questions

- **Substrate framing in `foundation.md` §2.** Currently "Run the dark factory" leg refers to `protoMaker` only. With six substrates visible, that leg either expands, renames, or splits. Likely renames to "Run the substrates" with a layer description; would also pull `protoLab` into the brand surface where it's currently invisible.
- **`protoMaker` README P7 audit.** Pitches like a product ("Your team of AI agents. Your codebase. Fully autonomous." + "Desktop releases coming soon."). Either accept the carve-out (it's our adoption vector) or rewrite to lead with the *pattern* not the install.
- **Per-repo briefs.** This doc is the index. If/when we want per-substrate detail (FAQ, why we made the choices we did, where it breaks), each gets its own file under `docs/portfolio/`.
- **`protoVoice` belongs in `products.md`.** Not yet.
- **`AGI-4X` direction.** Listed but undescribed.
