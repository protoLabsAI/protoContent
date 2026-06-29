# A2A ecosystem contribution — channel kit

> Spoke cuts of the canonical blog (`a2a-blog-fleet-telemetry-on-the-wire.md`). All held for publish
> until Phase 0 lands (license + PyPI + the upstream cost-v1 issue). Drip per content-strategy §5,
> not a launch-day burst. Voice pulled per surface (blog-body, twitter-thread, huggingface-post,
> reddit-submission, discord-announcement). Zero/low em-dash, peer-voice (V9).
>
> **Distribution order:** blog (canonical) → GitHub release → Hugging Face → X thread → Reddit →
> Show HN → Discord → LinkedIn → Substack. Each link must resolve before its cut goes out.

---

## GitHub — `protolabs-a2a` release notes (v0.2.0 / first MIT release)

> The release IS content (content-strategy §2, priority 2). Cut a GitHub release on the v0.2.0 tag
> once the LICENSE lands.

**Title:** `protolabs-a2a 0.2.0 — four A2A telemetry extensions, now MIT`

A thin conventions layer on top of the canonical `a2a-sdk`. It doesn't reimplement A2A 1.0 — the SDK owns dispatch, streaming, and the task lifecycle. It adds the shared behavior our fleet runs:

- Four self-describing extensions: `cost-v1` (token usage, duration, USD cost), `confidence-v1` (model self-assessment), `worldstate-delta-v1` (state changes), `tool-call-v1` (raw tool invocations).
- `build_agent_card(...)` with the extensions declared, subset-selectable.
- An apiKey-plus-bearer auth layer.

The wire contract matches the TypeScript twin `@protolabs/a2a`, so a TS hub and Python workers read each other's telemetry with no translation layer. `cost-v1` is in the A2A extension-proposal pipeline upstream.

MIT. `pip install protolabs-a2a`. Breakdown: protolabs.studio/blog/fleet-telemetry-on-the-a2a-wire

---

## Hugging Face — post

> Surface: huggingface-post. Practitioner register, links to something runnable.

We run four A2A 1.0 extensions across an agent fleet to carry telemetry on the protocol instead of a side channel: `cost-v1` (tokens in/out, cache, duration, USD), `confidence-v1`, `worldstate-delta-v1`, `tool-call-v1`. Each is declared in the agent card and rides the `metadata` map keyed by the extension URI, so an orchestrator reads the cost of a delegated task without correlating billing exports after the fact.

The reference implementation is live: protoAgent (A2A 1.0 server on LangGraph, on the canonical `a2a-sdk`) emits `cost-v1` and `confidence-v1` on every terminal task. The conventions layer is two mirrored packages, Python and TS, thin over the official SDKs, MIT. We've opened an upstream proposal to standardize `cost-v1` through the A2A extension-governance process.

Conventions layer: github.com/protoLabsAI/protolabs-a2a
Write-up: protolabs.studio/blog/fleet-telemetry-on-the-a2a-wire

---

## X / Twitter — thread (4 posts)

> Surface: twitter-thread. One idea per post, self-contained, link out last. No 🧵/🚀 in post 1.

**1/** Every agent in our fleet reports what a task cost the moment it finishes — tokens, dollars, milliseconds — on the A2A protocol itself, not a side metrics pipeline. The cost rides the task that spent it, where the orchestrator can read it.

**2/** A2A 1.0 carries the work but says nothing about what it cost, and shouldn't — that's domain metadata. Its extension mechanism is the right home: declare it in the agent card, carry it in the `metadata` map keyed by the extension URI. We run four. `cost-v1`, `confidence-v1`, `worldstate-delta-v1`, `tool-call-v1`.

**3/** Not a whiteboard shape. protoAgent (our A2A 1.0 server on the canonical a2a-sdk) emits `cost-v1` + `confidence-v1` on every terminal task, in prod, across the fleet. costUsd is the producer's own accounting, advisory not billing — we say so.

**4/** We've opened an upstream proposal to standardize `cost-v1` through A2A's extension-governance process. Conventions layer is MIT, Python + TS twin, thin over the official SDKs. Fork it.
github.com/protoLabsAI/protolabs-a2a · protolabs.studio/blog/fleet-telemetry-on-the-a2a-wire

---

## Reddit — submission (r/LocalLLaMA, r/AI_Agents, or r/LangChain)

> Surface: reddit-submission. Title names the work + one specific. Lead with the work, not the brand.
> Ready to answer specifics in comments. One sub at a time; read its self-promo rules first.

**Title:** Putting per-task cost and token usage on the A2A protocol as an extension, instead of a side metrics pipeline

**Body:**
We run a small multi-agent fleet on A2A 1.0 — one TypeScript gateway, several Python agents on a shared template. Instead of pushing token/cost telemetry to a separate observability pipeline and correlating it back to task IDs later, we carry it on the protocol: each agent declares a `cost-v1` extension in its card and emits the payload (input/output/cache tokens, duration, USD cost, success) in the task's `metadata` on the terminal state.

Three more extensions ride the same mechanism: `confidence-v1` (model self-assessment), `worldstate-delta-v1` (state changes), `tool-call-v1` (raw tool calls). The orchestrator reads the cost of a delegated sub-task straight off the task it got back.

The reference impl is protoAgent (A2A server on LangGraph, on the canonical a2a-sdk), emitting cost + confidence on every terminal task. Conventions layer is MIT, mirrored Python/TS so the hub and workers share one wire contract. We've opened an upstream proposal to standardize cost-v1 through A2A's extension-governance lifecycle.

Honest limits: costUsd is the producer's own price accounting, not a billing record; and until the upstream cleanup it rode a custom DataPart rather than the metadata map the spec points to. Happy to go into the schema or the gateway routing in the comments.

Repo: github.com/protoLabsAI/protolabs-a2a

---

## Hacker News — Show HN

> Distribution-for-major-releases only (content-strategy §9). File only once PyPI + LICENSE + the
> upstream issue are live, so every claim in the post resolves.

**Title:** Show HN: protolabs-a2a — carry agent cost/telemetry on the A2A protocol as extensions

**Body:**
A2A 1.0 moves tasks between agents but is deliberately silent on what a task cost. We put that on the wire instead of a side channel: four self-describing extensions (cost, confidence, worldstate-delta, tool-call) declared in the agent card and carried in the task metadata. The producing agent already knows its token counts and price at the terminal state, so emitting them is free; the orchestrator then reads the cost of a delegated task without reconciling billing exports.

It runs in production across our fleet — protoAgent (A2A server on LangGraph) emits cost and confidence on every terminal task. The conventions layer is a thin MIT wrapper over the canonical a2a-sdk (and a TS twin over @a2a-js/sdk), not a reimplementation. We've opened a proposal to standardize cost-v1 through A2A's extension-governance process (answering an existing thread, #1155) and would take feedback on the schema and on whether the payload belongs on Task.metadata or Artifact.metadata.

Repo: github.com/protoLabsAI/protolabs-a2a · Proposal: [a2aproject/A2A issue link]

---

## Discord — announcement

> Surface: discord-announcement. One paragraph, no salutation, no @everyone, link out.

Open-sourced `protolabs-a2a` 0.2.0 — the conventions layer the fleet runs on top of the A2A SDK. Four telemetry extensions (cost, confidence, worldstate-delta, tool-call) that ride the protocol instead of a side channel, MIT, mirrored in Python and TS. Filed an upstream proposal to standardize cost-v1 with the A2A project. Breakdown + the repo: protolabs.studio/blog/fleet-telemetry-on-the-a2a-wire

---

## LinkedIn — cross-post (only if it survives the lens)

> Surface: linkedin. Substantive long-form only; skip if it needs a LinkedIn-flavored rewrite.

We build our agent fleet on A2A 1.0, the Linux Foundation's agent-interoperability protocol. One design choice we'd recommend to anyone running multiple agents: carry your telemetry on the protocol, not beside it.

A2A deliberately leaves cost out of the core spec — it's domain metadata, not transport. Its extension mechanism is the right place for it. We run four extensions (cost, confidence, worldstate-delta, tool-call) that let an orchestrator read what a delegated task cost directly off the task, with no separate metrics pipeline to reconcile. The conventions layer is MIT, in Python and TypeScript, and we've opened a proposal to standardize the cost extension upstream.

Full write-up: protolabs.studio/blog/fleet-telemetry-on-the-a2a-wire

---

## Substack — digest

> Surface: substack. Digestible standalone that funnels to the canonical blog. Manual publish.

**Subject:** Telemetry belongs on the protocol, not beside it

Most agent stacks treat cost and telemetry as an observability problem: push token counts and spend to a metrics pipeline, then correlate them back to whatever task incurred them. We stopped doing that. In our A2A 1.0 fleet, the cost of a task rides the protocol that carries the task — declared as an extension in the agent card, emitted in the task metadata the moment the work finishes.

This issue is the short version: why a multi-agent orchestrator wants cost on the wire, the four extensions we run, and the one (`cost-v1`) we've just proposed upstream to the A2A project. The reference implementation is live in production, the conventions layer is MIT in two languages, and the full teardown — schema, the metadata-vs-DataPart cleanup, the gateway routing — is on the blog.

Read the breakdown: protolabs.studio/blog/fleet-telemetry-on-the-a2a-wire
