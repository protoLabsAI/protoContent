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

### Two implementations

This `.claude/workflows/gap-research.ts` is the **Claude Code** version — for when Claude is already in the loop (it uses Claude's built-in WebSearch).

The **built-in, runtime-independent** version is a **LangGraph** graph at `apps/payload/src/research/gap-research.graph.ts` — same pattern (plan → search → reflect/gap-fill loop → synthesize), but it runs without Claude: LLM via the gateway, search via Tavily. That's the one the app/pipeline calls. Run it:

```bash
cd apps/payload
infisical run --projectId <<infisical-project-id>> --env=prod --domain https://secrets.proto-labs.ai/api -- \
  tsx src/scripts/research.ts "your question"
```

Env: `GATEWAY_API_KEY` (the LiteLLM gateway token — NOT a raw OpenAI key), `OPENAI_BASE_URL`, `TAVILY_API_KEY`; knobs `RESEARCH_MODEL` (default `protolabs/smart`), `RESEARCH_MAX_ROUNDS`, `RESEARCH_BREADTH`. Keep the two in sync as the pattern evolves.

## `claim-check`

Fact-check a draft before it ships. Extract every falsifiable claim → verify each adversarially → flag the unsupported and contradicted ones. Enforces **V1** (specific over abstract) and **P2** (honesty about limits): a draft full of sharp-sounding numbers with no source fails here.

It splits claims two ways: **external** (checkable on the public web — verified by one adversarial agent each, defaulting to "unsupported" unless a source affirms it) and **internal** (about our own work/metrics — routed to the operator, since only Josh can confirm them). The pipeline reports each claim the moment its check finishes.

```
Workflow({ name: "claim-check", args: "<the draft prose>" })
Workflow({ name: "claim-check", args: { text: "...", title: "draft title" } })
```
Returns `{ report, claims_total, must_fix, needs_operator, clear }`.

## `source-gap`

For the idea miner: given a topic, find the sources we **haven't** mined yet. Map the full source landscape → subtract what's already known → verify each candidate exists, is accessible, and which `digest-*` adapter fits → rank by signal and emit the exact mine commands.

```
Workflow({ name: "source-gap", args: "multi-agent state hand-off" })
Workflow({ name: "source-gap", args: { topic: "...", known: ["protoLabsAI/protoLab", "https://…"] } })
```
Pass `known` = sources already mined so it only surfaces the gaps. Returns `{ report, mapped, gaps, mineable, commands }` — `commands` are ready to run through the [miner](../../docs/how-to/mine-content-ideas.md).

## `topic-brief`

Pre-draft research for **`/jon`**. Decompose a content topic → a light parallel grounding pass → output a GTM **brief** (not copy): the bet, audience-fit against §3, a grounded spine with sources, surface + channel recommendation, and the off-brand angles to avoid. Hands to `/cindi` to draft.

```
Workflow({ name: "topic-brief", args: "why we run antagonistic review" })
Workflow({ name: "topic-brief", args: { topic: "...", surface: "blog-opening" } })
```
Pass `surface` and it pulls that surface's `voice_context` (via the brand MCP server) into the brief. Returns `{ brief, angle, surface, points_count }`.

> `source-gap` and `topic-brief` are **Claude Code** workflows (they use Claude's WebSearch/WebFetch and the brand MCP). `claim-check` now also has a **runtime-independent LangGraph twin** at `apps/payload/src/research/claim-check.graph.ts` — same extract → verify → report shape, but gateway LLM + Tavily, no Claude. Run it (or gate CI) with:
>
> ```bash
> cd apps/payload
> infisical run --projectId <<infisical-project-id>> --env=prod --domain https://secrets.proto-labs.ai/api -- \
>   tsx src/scripts/claim-check.ts <draft.md> --gate   # exits non-zero on any unsupported/contradicted claim
> ```
>
> Both research twins (`gap-research`, `claim-check`) share `apps/payload/src/research/gateway.ts` (the gateway LLM + Tavily helpers).

## Adding workflows

Drop a `<name>.ts` here. Each starts with `export const meta = { name, description, whenToUse?, phases? }` (a pure literal) then uses `agent()` / `parallel()` / `pipeline()` / `phase()` / `log()`. Parameterize via the `args` global. See `gap-research.ts` for the loop-until-sufficient shape (`while (open.length && round < MAX_ROUNDS)`), or `claim-check.ts` for the `pipeline()` shape (each item streams through all stages without a barrier).
