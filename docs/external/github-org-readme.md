<!--
Source-of-truth draft for the org-level README at:
  https://github.com/protoLabsAI  (rendered from protoLabsAI/.github → profile/README.md)

Voice: protoContent foundation v4.0 — see docs/reference/voice-anti-patterns.md.
This is the source-of-truth draft; the live copy lives in protoLabsAI/.github →
profile/README.md, kept in sync from here. Numbers are rough GitHub aggregates
(refresh periodically). Banner hosted at protoLabsAI/.github/profile/assets/.

Last edit: 2026-05-29 (v4.0 voice pass + GitHub-aggregate numbers; synced to .github)
-->

![protoLabs.studio](https://raw.githubusercontent.com/protoLabsAI/.github/main/profile/assets/readme-banner.png)

# protoLabs.studio

**We build systems that build themselves.** An indie studio running experiments in the open — and sharing the patterns that build them.

It's one person and a fleet of agents shipping the work. We build games, simulators, and specialized agents on top of infrastructure we run ourselves, from the hardware up. The patterns that fall out of building them (orchestration, voice-as-code, release automation) get open-sourced as we go, for anyone who wants to read them and build their own.

## Patterns you can take

Infrastructure we ship as patterns to study and steal, not products you wait on us to improve.

- [`release-tools`](https://github.com/protoLabsAI/release-tools) — release-notes generator and Discord embed as one GitHub Action. Runs on every repo here.
- [`rabbit-hole.io`](https://github.com/protoLabsAI/rabbit-hole.io) — research agent that turns a topic and a budget into a knowledge graph instead of a pile of links.
- [`protoCLI`](https://github.com/protoLabsAI/protoCLI) — an AI agent that lives in your terminal.
- [`protoBanana`](https://github.com/protoLabsAI/protoBanana) — chat-native image generation and editing, served as an OpenAI-compatible provider on top of ComfyUI.
- [`protoWorkstacean`](https://github.com/protoLabsAI/protoWorkstacean) — a pluggable pubsub bus for agentic action.

## The engine

[`protoMaker`](https://github.com/protoLabsAI/protoMaker) is the dark factory: the orchestrator that ships most of what's here. Named agents pick features off a board, work in isolated git worktrees so they don't collide, and merge through the same CI any human PR goes through. A separate agent reviews the plan before code gets written, and the system escalates to a stronger model when a feature fails twice. 159 MCP tools wire it into the rest of the stack.

## What runs it

The substrate the experiments sit on. Most of it stays private; the parts worth sharing surface as the repos above.

- **protoLab** — LLM eval, training, and inference on 2× RTX PRO 6000 Blackwell (192 GB). LiteLLM gateway, Langfuse, vLLM.
- **mythxengine-sdk** — deterministic multi-agent worlds in Rust. Genre-agnostic; games plug in as packs.
- **homelab-iac** — the self-hosted Proxmox cluster it all runs on, behind Caddy, Cloudflare, and Tailscale.

## What we build with it

- **PilotProtocol** — mech-vs-mech agents fighting on a hex grid, with a click-through replay viewer that shows each model's reasoning a move at a time.
- **MythXEngine** — a TTRPG world-and-story generator built on mythxengine-sdk.
- [`protoVoice`](https://github.com/protoLabsAI/protoVoice) — a full-duplex voice agent you can interrupt mid-sentence. Live at [voice.proto-labs.ai](https://voice.proto-labs.ai).

## How it works

```
idea → decision record → task graph → agent picks it up → worktree
isolation → implementation → antagonistic review → CI → PR → merge
```

Every transition is a gate. Work that fails one goes back a step or escalates to a stronger model, and nothing merges that didn't pass the same checks a person would.

## By the numbers

Rough aggregates across the protoLabsAI org, from GitHub (May 2026):

| | |
|---|---|
| Repositories | 82 (26 public, open to fork) |
| Merged pull requests | 6,795 |
| Stack | TypeScript · Python · Rust |
| Operator contributions, last 12 months | ~14,000 |

One person and a fleet of agents. We keep the numbers visible because a claim without one is just marketing.

## Where to find us

- [**protolabs.studio**](https://protolabs.studio) — home and blog
- [**hello@protolabs.consulting**](mailto:hello@protolabs.consulting) — consulting: pattern transfer, not retainer work
- [**@protoLabsAI**](https://x.com/protoLabsAI) — X
- [**Substack**](https://substack.com/@protolabsai) — long-form

---

**MIT licensed — the open core is always free to fork.** Open core, paid edges: the patterns ship as infrastructure to study and steal, and the paid layers on top (a hosted version, premium features, guided courses, the experiences) fund the work. Pay-what-you-want and donations stay available too. No dark patterns, no manufactured scarcity. Bring your own hacking.
