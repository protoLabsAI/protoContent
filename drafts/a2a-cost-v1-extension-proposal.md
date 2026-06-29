# [Extension Proposal] `cost-v1` — per-task cost & token-usage telemetry

> Draft to file as an issue in `a2aproject/A2A` (Proposal Phase of the Extension & Protocol
> Binding Governance lifecycle). Format follows the documented requirement: Abstract → Motivation
> → Technical Approach. Reference impl is not required at proposal stage; we have one in production
> and link it because it strengthens the case.
>
> **Internal note (not part of the issue):** our production impl currently carries this payload as a
> custom `application/vnd.protolabs.cost-v1+json` DataPart. The spec below canonicalizes on the A2A
> 1.0 sanctioned mechanism — the `metadata` map keyed by the extension URI — which is what an
> upstream extension should use. Align `protolabs-a2a` / `@protolabs/a2a` to emit into `metadata`
> (in addition to, then instead of, the DataPart) before or alongside filing, so "production
> reference implementation" is true against the proposed wire form.

---

## Abstract

`cost-v1` is a **profile (data-only) A2A extension** that attaches per-task execution cost and
token-usage telemetry to a Task. When an agent completes a unit of work, it reports how many tokens
it consumed (prompt, completion, and cache), how long the work took, the resulting USD cost, and
whether the task succeeded. The data rides the protocol on the Task itself, so a client or
orchestrator sees the cost of every delegated task without a separate observability channel.

## Motivation — why the core protocol can't carry this

A2A 1.0 moves *work* between agents (Tasks, Messages, Parts, streaming status) but is deliberately
silent on the *cost* of that work. There is no core field for token accounting or spend, and there
shouldn't be — it's domain-specific metadata, not part of the transport contract. Today, anyone who
needs it bolts on an out-of-band path:

- A multi-agent orchestrator that fans tasks across agents has **no protocol-level way to attribute
  spend** to the task that incurred it. It has to correlate provider billing exports or a separate
  telemetry pipeline back to A2A task IDs after the fact.
- Cost is **already known at the worker**, at exactly the moment the task reaches a terminal state.
  The producing agent has the token counts and the price; emitting them costs nothing. The
  information is lost unless it travels with the task.
- The need is **general, not vendor-specific**. Any agent backed by a metered LLM has this data and
  any orchestrator that pays for delegated work wants it. That generality is what makes it a good
  extension and a poor core feature: it shouldn't be mandatory, but it should be *standard when
  present* so consumers can read one shape instead of N bespoke ones.

A2A's `AgentExtension` mechanism is the sanctioned home for exactly this: optional, self-describing,
declared in the AgentCard, carried in `metadata`. `cost-v1` proposes one interoperable shape for a
thing every metered agent already computes.

**Prior discussion.** This isn't a new ask. [a2aproject/A2A #1155](https://github.com/a2aproject/A2A/issues/1155)
(Oct 2025) already raises "how does an A2A client know how many tokens an A2A server consumed?" and
floats the same placements — `Task.metadata`, `Artifact.metadata`, or a `usage` extension. This
proposal answers that thread with a concrete, production-tested extension rather than a fresh idea.

## Technical approach (draft spec)

### Extension URI

```
https://proto-labs.ai/a2a/ext/cost-v1
```

(Experimental phase. On graduation this moves to the `https://a2a-protocol.org/extensions/` prefix;
a `w3id.org` permanent identifier can be assigned per the URI recommendation.)

### Type

**Profile / data-only extension.** It adds no new endpoints, methods, or request-response flows. It
defines one metadata payload and the rules for when it is emitted. No core data structures change.

### Declaration (AgentCard)

A producing agent declares the extension in `AgentCard.capabilities.extensions`:

```json
{
  "uri": "https://proto-labs.ai/a2a/ext/cost-v1",
  "description": "Reports per-task token usage and USD cost on terminal task states.",
  "required": false
}
```

`required` is `false`: cost reporting is advisory. A client that does not understand `cost-v1`
ignores the metadata key and is otherwise unaffected.

### Activation

Per the extensions topic, a client opts in by listing the URI in the `A2A-Extensions` request
header. A `cost-v1`-aware producer SHOULD emit the payload when activated, and MAY emit it
unconditionally (the payload is inert to non-aware clients).

### Data on the wire

The payload is placed in the **`Task.metadata`** map (the `metadata` field on the `Task` object;
note A2A 1.0 puts `metadata` on `Task`, `Message`, and `Artifact`, but not on `TaskStatus`), keyed
by the extension URI, and populated when the task reaches a terminal state:

```json
"metadata": {
  "https://proto-labs.ai/a2a/ext/cost-v1": {
    "inputTokens": 18432,
    "outputTokens": 1204,
    "cacheCreationTokens": 0,
    "cacheReadTokens": 16800,
    "durationMs": 4120,
    "costUsd": 0.0231,
    "success": true
  }
}
```

It is written once the task reaches a terminal state (`completed`, `failed`, `canceled`), because
that is when the totals are final.

### Payload schema

| Field | Type | Required | Meaning |
|---|---|---|---|
| `inputTokens` | integer ≥ 0 | yes | Prompt/input tokens consumed across the task. |
| `outputTokens` | integer ≥ 0 | yes | Completion/output tokens produced across the task. |
| `cacheCreationTokens` | integer ≥ 0 | no | Tokens written to a provider prompt cache. Omit if N/A. |
| `cacheReadTokens` | integer ≥ 0 | no | Tokens served from a provider prompt cache. Omit if N/A. |
| `durationMs` | integer ≥ 0 | yes | Wall-clock duration of the task's model work, milliseconds. |
| `costUsd` | number ≥ 0 | yes | Total cost attributed to the task, US dollars. |
| `success` | boolean | yes | Whether the task reached a successful terminal state. |

Notes carried by the numbers (scope honesty): `costUsd` is the producer's own accounting — provider
list price or its negotiated rate — and is advisory, not a billing record. Counts are totals across
the whole task, including any internal sub-steps the agent ran.

### Dependencies

None. `cost-v1` depends only on core A2A 1.0 (`metadata` on `Task`). It composes with, but
does not require, the sibling telemetry extensions we also run (`confidence-v1`, `worldstate-delta-v1`,
`tool-call-v1`); those would be separate proposals if there's interest.

## Reference implementation

In production across an independent multi-agent fleet (one TypeScript gateway fronting several
Python agents on a shared template):

- **`protoAgent`** (A2A 1.0 server on LangGraph) declares and emits `cost-v1` on every terminal task.
- **`protolabs-a2a`** (Python) and **`@protolabs/a2a`** (TypeScript) — thin conventions layers on the
  canonical `a2a-sdk` / `@a2a-js/sdk` — provide the builders and typed payload.

Links to add when filing: the `protolabs-a2a` repo, the protoAgent A2A server + the emission site,
and the public write-up.

## Ask

Looking for **maintainer sponsorship** to move `cost-v1` into an `experimental-ext-cost` repo per the
governance lifecycle, and for discussion on two open points:

1. **Placement** — `Task.metadata` (proposed) vs. `Artifact.metadata`, the two placements raised in
   #1155. We chose `Task.metadata` so the cost is attached to the task record, not to a single
   output artifact; open to the maintainers' preference.
2. **Scope of v1** — cost alone (proposed), or a small telemetry family in one extension. We lean
   toward shipping `cost-v1` narrow and proposing the others separately.

We're committed to maintaining the reference implementations and the extension spec.
