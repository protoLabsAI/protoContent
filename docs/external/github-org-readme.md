<!--
This is the source-of-truth draft for the org-level README at:
  https://github.com/protoLabsAI  (rendered from .github/profile/README.md OR protoLabsAI/protoLabsAI/README.md)

Voice-aligned with studio-brand foundation v3.9+. Update here, then paste/sync
to the org-readme repo. Numbers (commits, PRs, features) refreshed periodically.

Last sync: 2026-05-20
-->

# protoLabs.studio

**An AI-native indie studio with an open-source habit.** We build systems that build themselves.

Two people. Six substrates running on hardware we own. A fleet of agents that uses the substrates to ship the work. The substrates are open source — bring your own hacking.

## What we own

| Layer | Substrate | What it does |
|---|---|---|
| **Brand** | [`studio-brand`](https://github.com/protoLabsAI/studio-brand) | Voice-as-code, corpus capture, content strategy. The studio's communication substrate. |
| **Engineering** | [`protoMaker`](https://github.com/protoLabsAI/protoMaker) | Multi-agent dev orchestration. Named agents, worktree isolation, Kanban board, 159 MCP tools. The dark factory. |
| **Worlds** | [`mythxengine-sdk`](https://github.com/protoLabsAI/mythxengine-sdk) | Deterministic multi-agent autonomous-agent research in MMO-shaped worlds. Genre-agnostic Rust substrate; games are packs. |
| **Planning** | [`protoLedger`](https://github.com/protoLabsAI/protoLedger) | Idea-to-MVP decision-record + task-graph pipeline. Hard-gated phases. |
| **Models** | [`protoLab`](https://github.com/protoLabsAI/protoLab) | LLM eval, training, inference. 2× RTX PRO 6000 (192 GB). LiteLLM gateway, Langfuse, vLLM. |
| **Infrastructure** | [`homelab-iac`](https://github.com/protoLabsAI/homelab-iac) | Self-hosted Proxmox cluster. Terraform + Ansible + Docker Compose. Caddy + Cloudflare + Tailscale + Infisical. |

## Specialized agents on top

- [`protoPen`](https://github.com/protoLabsAI/protoPen) — autonomous security research + pen-testing. LangGraph + hardware-in-the-loop (PortaPack H4M, Flipper Zero, WiFi Marauder).
- `rabbit-hole` — multi-source research agent that builds a knowledge graph from a topic and a budget.
- `protoVoice` — sub-200ms voice agent. Whisper + Kokoro + vLLM.

## Experiences

What we ship to the audience.

- **PilotProtocol** — mech-vs-mech agent battling on a hex grid. LLM agents reason in real time; click-through replay viewer.
- **MythXEngine** — AI-driven TTRPG world & story generator. Built on `mythxengine-sdk`.
- **AGI-4X** — 4X / strategy direction. In development.
- *(more shipping)*

## How it actually works

```
You describe → Agents pick up off the Kanban board → Worktree isolation
→ Implementation → Antagonistic review → CI → Pull request → You merge
```

Six substrates running on hardware we own. Agents shipping features overnight. Patterns open-sourced as they fall out.

## The numbers

| Metric | Value |
|---|---|
| Commits | 4,000+ |
| Pull requests | 1,700+ |
| Features shipped | 194 |
| Avg agent cost / feature | $8.56 |

## Links

- **[protolabs.studio](https://protolabs.studio)** — Home
- **[docs.protolabs.studio](https://docs.protolabs.studio)** — Documentation
- **[@protoLabsAI](https://x.com/protoLabsAI)** — Twitter / X
- **[protoLabsTV](https://twitch.tv/protoLabsTV)** — Twitch
- **[Substack](https://substack.com/@protolabsai)** — Long-form writing

---

**MIT licensed.** No subscriptions, no microtransactions, no gated tiers. Pay-what-you-want and donations only. Infrastructure ships as patterns to study and steal — bring your own hacking.
