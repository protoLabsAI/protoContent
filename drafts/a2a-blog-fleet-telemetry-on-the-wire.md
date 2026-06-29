# Fleet telemetry belongs on the A2A wire

> Canonical blog draft. Surface: blog-opening + blog-body. Held for publish until Phase 0 lands
> (license + PyPI + the upstream cost-v1 issue). Zero-em-dash target, peer-voice (V9). Every
> link below must resolve before publish.

---

Every agent in our fleet reports what a task cost the moment it finishes: tokens in, tokens out, dollars, milliseconds. That number doesn't ride a separate metrics pipeline. It travels on the A2A protocol itself, attached to the task that spent it, where any other agent in the fleet can read it.

We run one TypeScript gateway fronting a set of Python agents, all on A2A 1.0. Putting cost on the wire started as a convenience and turned into a design rule: telemetry the orchestrator needs to make decisions belongs in the protocol that carries the work, not in a system bolted on beside it. Here's why, the four extensions we run, and the one we're now proposing upstream.

## The side-channel tax

A2A 1.0 moves work between agents. It carries tasks, messages, streaming status, and the typed parts a task produces. It says nothing about what that work cost, and it shouldn't. Cost is domain metadata, not part of the transport contract.

So the usual answer is a side channel. The worker writes token counts and spend to an observability pipeline, the orchestrator reads billing exports, and someone correlates the two back to A2A task IDs after the fact. The information already exists at the worker, at the exact moment the task reaches a terminal state. The producing agent has the token counts and the price. Emitting them costs nothing. They're lost only because the protocol gives them nowhere to sit.

A multi-agent orchestrator that fans tasks across agents feels this first. It pays for delegated work and has no protocol-level way to attribute the spend to the task that incurred it. Every agent it talks to reports cost in its own shape, or not at all.

## Four extensions, one shape each

A2A's `AgentExtension` mechanism is the sanctioned home for exactly this kind of optional, self-describing metadata. An agent declares an extension in its card, and carries the data in the `metadata` map keyed by the extension's URI. A client that doesn't understand the extension ignores the key and is otherwise unaffected.

We run four, each carrying one slice of what an orchestrator wants to know about a task it didn't execute:

- **`cost-v1`**: token usage (input, output, cache create, cache read), duration in milliseconds, USD cost, and whether the task succeeded. Emitted once, on the terminal state, when the totals are final.
- **`confidence-v1`**: the model's self-assessment of its own answer, plus an optional explanation. Cheap to emit, useful for routing a low-confidence result to a second pass.
- **`worldstate-delta-v1`**: the state changes a task made, as a list of `{domain, path, op, value}` deltas. The orchestrator learns what moved without re-reading the world.
- **`tool-call-v1`**: raw tool invocation records — the tool, the phase, the args, the result or the error. The task's actual actions, not a summary of them.

None of these change a core data structure or add an endpoint. They're profiles: a payload shape and a rule for when it's emitted.

## Running in production, not a proposal nobody runs

The extensions ship in protoAgent, the A2A server every agent in the fleet is built on. It runs a full A2A 1.0 surface (JSON-RPC over `/a2a`, SSE streaming, the `tasks/*` lifecycle, push notifications, a well-known agent card) on top of the canonical `a2a-sdk`. On every terminal task it emits `cost-v1`, and when the model self-reports, `confidence-v1`. Cross-agent delegation rides the same path: an agent hands a sub-task to another over A2A and reads the cost of that sub-task back from the extension.

That's the part that matters for anyone weighing whether to copy this. The shape isn't a whiteboard proposal. It's the wire format a working fleet already speaks, on hardware we pay for, every day.

It has limits worth stating. The `costUsd` figure is the producing agent's own accounting (provider list price or its negotiated rate), so it's advisory, not a billing record. The counts are totals across the whole task, including any internal sub-steps. And until now the payload rode a custom A2A `DataPart` rather than the `metadata` map the spec points to for extensions, which is the first thing the upstream proposal cleans up.

## Proposing cost-v1 upstream

The extension governance process for A2A is a real lifecycle: open a proposal issue, get a maintainer to sponsor it into an experimental repo, build at least one production reference implementation, and let the Technical Steering Committee vote it toward official. We're starting at the front of that line with `cost-v1`, because per-task cost is the most generally useful of the four and the easiest to specify cleanly. Any agent backed by a metered model already computes it; standardizing the shape means a consumer reads one format instead of N.

We're not opening this cold. An A2A issue from late 2025 already asks how a client learns what an agent's task cost, and floats the same options we landed on. The proposal answers that thread with a concrete, production-tested shape: it canonicalizes the payload on the `Task.metadata` map keyed by the extension URI, specs the field schema, and links the protoAgent reference implementation. The open questions we put to the maintainers are honest ones: whether the payload belongs on `Task.metadata` or `Artifact.metadata`, and whether to ship cost alone or a small telemetry family. We lean narrow.

This is a contribution, not a partnership. A2A is a Linux Foundation project with a hyperscaler steering committee, and we're one independent studio filing one extension proposal. What we can say plainly is that we run A2A in production and we're putting a pattern back where the people who set the spec can take it, leave it, or improve it.

## Fork the conventions layer

The shared behavior lives in two mirrored packages, thin wrappers over the canonical SDKs: `protolabs-a2a` (Python) and `@protolabs/a2a` (TypeScript). They don't reimplement the protocol; the SDK owns dispatch, streaming, and lifecycle. They add the four extension builders, agent-card generation with the extensions declared, and an apiKey-plus-bearer auth layer. Both are MIT. The wire contract, the URIs and the payload shapes, is identical across the two languages, which is the only reason a TypeScript hub and Python workers can read each other's telemetry without a translation layer.

Fork them, copy the one extension you want, or ignore the packaging and lift the shape. That's the point of putting it on the wire: the contract is the wire, not our implementation of it.

Conventions layer: github.com/protoLabsAI/protolabs-a2a
cost-v1 proposal: [link to the a2aproject/A2A issue once filed]
protoAgent (the A2A server): github.com/protoLabsAI/protoAgent
