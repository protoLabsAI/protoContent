# The agent-native content pipeline

> A pattern to study and steal. How protoContent turns a CMS into a self-driving
> content pipeline where each state transition is a fleet-agent action — without
> handing the agents the keys.

## The pattern in one line

**A database hook on a status change calls a fleet agent, which returns a
structured verdict the hook writes back and advances the state.** That single
move, repeated across a pipeline of collections, turns a CMS into a pipeline that
runs itself up to the human approval gates.

## The atom

The content pipeline is five Payload collections, each a small state machine:

```
Ideas      raw → refined → promoted → killed
Outlines   draft → locked → killed
Drafts     draft → reviewed → locked
Cuts       drafted → approved → scheduled → published
Publications  scheduled → published → missed
```

Every arrow between two states is a unit of work. The insight is that a CMS
already fires a hook on every write — so the arrow *is* an integration point.
The shape we run on the `Drafts` collection:

```
draft saved
  → afterChange hook (fires when draft_status == "draft" and the body changed)
  → A2A SendMessage to jon, skillHint = content_review
  → jon reviews it against the live brand voice (pulled over MCP)
  → returns a content-review-v1 verdict { verdict, summary, findings[] }
  → the hook writes the verdict onto the draft and, on a clean pass,
    advances draft → reviewed
```

It is the content analogue of running CI on a pull request: an automated
reviewer on every change, advisory, with the human holding the merge button.

The verdict lands on the document itself (`review_verdict`, `review_summary`,
`review_findings`, `reviewed_at`) — so the document is its own audit log. Nothing
about *who reviewed what and why* lives in a side channel.

## The same atom, every edge

Once the atom works on one edge it generalizes to all of them, because every
edge is the same three steps — *fire on a transition, call the right agent,
write the structured result back*:

| Collection | Edge | Agent · skill | What it produces |
|---|---|---|---|
| Ideas | raw → refined | jon · `idea_refine` | a sharpened idea + an audience-fit check |
| Ideas | promoted | jon · `outline_gen` | a new Outline document |
| Outlines | locked | cindi · `draft_gen` | a new Draft document |
| **Drafts** | **draft saved** | **jon · `content_review`** | **a voice verdict + advance** *(shipped)* |
| Cuts | (Draft locked) | cindi · `cut_gen` | one Cut per target surface |
| Cuts | drafted → review | cindi · `cut_review` | a per-surface voice check |
| **Cuts** | **approved** | **Postiz publish** | **a scheduled post** *(shipped)* |
| Publications | published | cindi · `corpus_capture` | a training-signal corpus entry |

Two of these are built — the content review at one end, the publish at the other.
The middle edges are the same code with a different `skillHint` and a different
output schema. Wire them all and the pipeline drives itself: mine an idea →
refine → outline → draft → review → cut → per-surface review → **[human
approves]** → publish → capture as training signal.

## The generalization: a hook factory

The first edge was bespoke; it's now extracted into a reusable factory
(`apps/payload/src/lib/a2a/agent-hook.ts`) that powers the shipped content-review
edge — so a new agent-edge is a few lines, not a copy of the whole integration:

```ts
afterChange: [agentHook({
  when:       (doc, prev) => doc.idea_status === "raw" && bodyChanged(doc, prev),
  skillHint:  "idea_refine",
  resultMime: "application/vnd.protolabs.idea-refine-v1+json",
  apply:      (payload, doc, result) => payload.update({ /* write fields, advance */ }),
})]
```

The factory carries everything the first edge had to learn the hard way: the A2A
1.0 wire format, the `X-API-Key` auth, a recursion guard so the write-back
doesn't re-trigger the hook, fire-and-forget so an LLM call never blocks a save,
and graceful degradation so an agent being down records an error instead of
losing the document. One module; every collection inherits it.

## The guardrails — where the engineering actually is

This is powerful in proportion to how easily it goes wrong. Four things make it
safe instead of a runaway:

1. **Agents advise and advance one step. They never cross a human gate.** The
   `reviewed → locked`, `refined → promoted`, and `drafted → approved`
   transitions stay human. An agent can move a draft to `reviewed`; only a person
   moves it to `locked`. The pipeline runs itself *up to* each gate and stops.
   The content reviewer never auto-locks — same as CI never merges itself.

2. **Chained work belongs on a job queue, not in fire-and-forget hooks.** One
   advisory call is fine to fire and forget. A chain — refine triggers outline
   triggers draft — needs durability, retries, and backpressure. The hook should
   *enqueue* a job; the job calls the agent. Then an agent restarting mid-run is a
   clean retry, not a lost document. (We learned this watching an agent redeploy
   knock out four in-flight reviews — every one recovered on a re-run because the
   work was idempotent.)

3. **The document is the audit trail.** Each edge writes its verdict, its
   timestamp, and which agent produced it onto the record. There is no separate
   place the pipeline's reasoning hides.

4. **Drift is real; the corpus loop is the answer.** LLM verdicts vary run to
   run — the same draft can score clean once and flag a finding the next time.
   The fix isn't a better prompt, it's the feedback loop the pipeline already
   has: every human-approved piece is captured as training signal, and the cheap,
   high-volume edges get fine-tuned toward determinism over time.

## What it buys

The human's job collapses to the gates and the steering. They don't write the
first draft, run the voice check, or fan a post into eleven surface-specific
cuts — they approve, reject, and redirect. The work that used to be a person
moving a card across a board becomes the board moving itself and asking for a
signature at each threshold.

## Honest limits

Every edge of the spine is now wired in protoContent — idea_refine, outline_gen,
draft_gen, content_review, cut_gen, cut_review, and (the lone non-agent edge)
corpus_capture, each a thin config on the factory. What's *not* done: the
jon/cindi skills the agent-edges call are still landing (each edge no-ops
gracefully until its skill ships); the job-queue migration is a plan, not a
deployment, so the chain is still fire-and-forget; and the determinism story
depends on a corpus that is still accumulating. The pipeline can drive itself
end to end the moment the skills are live — the substrate is done; the agents are
catching up.

(One edge breaks the pattern on purpose: `corpus_capture` is a plain data hook,
not an agent edge. Capturing published content + its provenance is a copy, not a
judgment — calling a model to do it would be theater.)

## The stack, for forkers

Nothing here is exotic. It is Payload CMS collection hooks, an agent fleet
reachable over A2A, and a voice-as-code MCP server the agents read from. The
substrate is the contract: a hook fires, an agent answers in a declared schema,
the document carries the result. Bring your own agents and your own collections;
the shape transfers.
