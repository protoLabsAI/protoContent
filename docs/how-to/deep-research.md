# How-to: Deep research with `gap-research`

Most agent "deep research" is a single pass — decompose, search, summarize, done.
`gap-research` adds the step that makes research actually deep: after the first
round of evidence is in, a **reflection** pass looks for what's missing and
**loops back to search only the gaps**, bounded by a round cap. The output is a
cited report plus an explicit list of what's still thin.

It exists in two forms, same pattern (plan → parallel search → reflect/gap-fill
loop → synthesize):

| | Where | Use when |
|---|---|---|
| **Built-in (LangGraph)** | `apps/payload/src/research/gap-research.graph.ts` | The real one. Runs **without Claude** — gateway LLM + Tavily search. Call it from a script, an endpoint, or the pipeline. |
| **Claude Code** | `.claude/workflows/gap-research.ts` | When Claude is already in the loop (uses Claude's built-in WebSearch). |

Neither depends on the rabbit-hole runtime — the patterns (research planner,
query decomposition, reflection, loop detection) are ours now.

## Run the built-in workflow

```bash
cd apps/payload
infisical run --projectId f96a624e-cacb-4c8d-a1a3-7aeb0203518b --env=prod \
  --domain https://secrets.proto-labs.ai/api -- \
  tsx src/scripts/research.ts "your research question"
```

The cited report prints to stdout; per-round progress to stderr
(`[round N] search …`, `[reflect] sufficient=… gaps=…`).

**Env** (injected by `infisical run`): `GATEWAY_API_KEY` (the LiteLLM gateway
token — **not** a raw OpenAI key), `OPENAI_BASE_URL`, `TAVILY_API_KEY`.

**Knobs:** `RESEARCH_MODEL` (default `protolabs/smart`), `RESEARCH_MAX_ROUNDS`
(default 3 — the loop cap), `RESEARCH_BREADTH` (default 4 — sub-questions/round).

## Run the Claude Code workflow

```
Workflow({ name: "gap-research", args: "your question" })
Workflow({ name: "gap-research", args: { question: "...", maxRounds: 3, breadth: 4 } })
```

## Research → grounded Ideas (the content flow)

`digest-research.ts` is the harness that wires research into the content
pipeline: it runs `gap-research` on a topic and emits the universal `digest` JSON,
so research rides the same seam as the other [miner adapters](mine-content-ideas.md):

```
topic ─→ gap-research ─→ digest ─→ mine-from-digest.ts ─→ grounded Ideas (cited)
```

```bash
cd apps/payload
infisical run --projectId f96a624e-cacb-4c8d-a1a3-7aeb0203518b --env=prod \
  --domain https://secrets.proto-labs.ai/api -- \
  tsx src/scripts/digest-research.ts "your topic" > /tmp/d.json
# then the usual: docker cp → mine-from-digest.ts → Ideas
```

This is the front of the **flywheel**: a topic becomes research-grounded Ideas →
drafts (Cindi, with real sources) → ai-draft/human-edited corpus pairs → the
voice tightens → the next round researches and writes a little better.

## Where it breaks

The reflection is only as sharp as the model's sense of what "missing" means. It
can call the evidence sufficient too early, or keep proposing *rephrasings* of
gaps it already covered — the loop is bounded by `RESEARCH_MAX_ROUNDS` so a
non-converging run stops rather than spins. Better than one pass; not a proof
that nothing was left out. Search quality is whatever Tavily returns.

## See also

- `.claude/workflows/README.md` — both implementations + planned variants (claim-check, source-gap, topic-brief)
- [Mine content ideas](mine-content-ideas.md) — the digest seam `digest-research` rides
