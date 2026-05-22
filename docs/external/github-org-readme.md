<!--
Source-of-truth draft for the org-level README at:
  https://github.com/protoLabsAI  (rendered from .github/profile/README.md
  OR protoLabsAI/protoLabsAI/README.md)

Voice-aligned with studio-brand foundation v3.9+. Update here, then paste/sync
to the org-readme repo. Numbers refreshed periodically.

Last sync: 2026-05-21
-->

![protoLabs](https://raw.githubusercontent.com/protoLabsAI/studio-brand/main/docs/assets/brand/readme-banner.png)

# protoLabs.studio

**An AI-native indie studio with an open-source habit.** We build systems that build themselves.

Two people. Hardware through brand, all open. A fleet of agents that ships the work. Games, simulators, and specialized agents shipping on top. Patterns open-sourced as they fall out.

## What we run on

| Repo | What it does |
|---|---|
| [`studio-brand`](https://github.com/protoLabsAI/studio-brand) | Voice-as-code, corpus capture, content pipeline. The marketing hub + this site. |
| [`protoMaker`](https://github.com/protoLabsAI/protoMaker) | Multi-agent dev orchestration. Named agents, worktree isolation, antagonistic review, 159 MCP tools. The dark factory. |
| [`mythxengine-sdk`](https://github.com/protoLabsAI/mythxengine-sdk) | Deterministic multi-agent worlds in Rust. Genre-agnostic; games are packs. |
| [`protoLab`](https://github.com/protoLabsAI/protoLab) | LLM eval, training, inference. LiteLLM gateway, Langfuse, vLLM. 2× RTX PRO 6000 Blackwell (192 GB). |
| [`homelab-iac`](https://github.com/protoLabsAI/homelab-iac) | Self-hosted Proxmox cluster. Terraform + Ansible + Docker Compose. Caddy + Cloudflare + Tailscale + Infisical. |

## Specialized agents

- [`pwnDeck`](https://github.com/protoLabsAI/pwnDeck) — autonomous security research + pen-testing on a Steam Deck. LangGraph + hardware-in-the-loop (PortaPack H4M, Flipper Zero, WiFi Marauder).
- `rabbit-hole` — multi-source research agent. Takes a topic and a budget; builds a knowledge graph.
- `protoVoice` — sub-200ms voice agent. Whisper + Kokoro + vLLM at `voice.proto-labs.ai`.

## Experiences

What walks out the front door.

- **PilotProtocol** — mech-vs-mech agent battling on a hex grid. LLM agents reason in real time; click-through replay viewer shows each model's reasoning.
- **MythXEngine** — AI-driven TTRPG world + story generator. Built on `mythxengine-sdk`.
- **AGI-4X** — 4X / strategy direction. In development.

## How it actually works

```
Idea → decision records → task graph → agents pick up → worktree
isolation → implementation → antagonistic review → CI → PR → merge
```

Hard-gated phases at every transition. The work shapes the pipeline; the pipeline shapes the work.

## Patterns shipped open-source

- [`release-tools`](https://github.com/protoLabsAI/release-tools) — reusable release-notes generator + Discord embed action. Used across every protoLabs repo.
- [`create-protolab`](https://github.com/protoLabsAI/create-protolab) — `npx`-runnable scaffolder for new projects with the studio's methodology + conventions.
- [`studio-brand`](https://github.com/protoLabsAI/studio-brand) — JSON Schema → JSON specs → composed system prompts. The voice-as-code pattern.

## The numbers

| Metric | Value |
|---|---|
| Commits | 4,000+ |
| Pull requests | 1,700+ |
| Features shipped | 194 |
| Avg agent cost / feature | $8.56 |

## Where to find us

- [**protolabs.studio**](https://protolabs.studio) — Home + blog
- [**hello@protolabs.consulting**](mailto:hello@protolabs.consulting) — Consulting (pattern transfer, not retainer work)
- [**@protoLabsAI**](https://x.com/protoLabsAI) — Twitter / X
- [**Substack**](https://substack.com/@protolabsai) — Long-form

---

**MIT licensed.** No subscriptions, no microtransactions, no gated tiers. PWYW + donations only. Infrastructure ships as patterns to study and steal — bring your own hacking.
