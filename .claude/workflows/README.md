# Custom workflows

Our own deterministic multi-agent workflows (run via the Workflow tool). The
point: own the patterns we like from the rabbit-hole deep-research system as
**Workflow scripts we control** — no dependency on the rabbit-hole streamText
runtime or its MCP. Build the workflow we need, the way we need it.

## `gap-research`

Deep research with a **gap-filling loop** — the one thing the bundled
`deep-research` skill doesn't do (it runs a single fan-out pass). This harvests
rabbit-hole's research-middleware patterns and expresses them as workflow phases:

| rabbit-hole middleware | → here |
|---|---|
| ResearchPlanner | `Plan` — decompose into sub-questions |
| ParallelDecomposition | `parallel()` — one search agent per sub-question |
| Reflection (gap-fill if `step<4`) | `Reflect` agent → **bounded loop** that re-searches only the gaps |
| LoopDetection (hash + block repeats) | dedup sub-questions across rounds + cap `maxRounds` |
| synthesis | final cited-report agent |

Search uses built-in `WebSearch` + `WebFetch`, so it's independent of the
rabbit-hole stack.

**Invoke:**
```
Workflow({ name: "gap-research", args: "How do production teams handle multi-agent state hand-off?" })
Workflow({ name: "gap-research", args: { question: "...", maxRounds: 3, breadth: 4 } })
```

Returns `{ report (cited markdown), rounds_run, sub_questions_explored, findings_count }`.

## Adding workflows

Drop a `<name>.ts` here. Each starts with `export const meta = { name, description, whenToUse?, phases? }` (a pure literal) then uses `agent()` / `parallel()` / `phase()` / `log()`. Parameterize via the `args` global. See `gap-research.ts` for the loop-until-sufficient shape (`while (open.length && round < MAX_ROUNDS)`).

Candidates tuned to our needs (build as we want them):
- **claim-check** — fact-check a draft's specific claims (extract claims → verify each adversarially → flag the unsupported ones). For the voice's V1 "specific over abstract" + P2 "honesty about limits."
- **source-gap** — for the idea miner: given a topic, find the *missing* sources we haven't mined yet, then digest them.
- **topic-brief** — pre-draft research for `/jon`: decompose a content topic, gather grounding, output a brief skeleton.
