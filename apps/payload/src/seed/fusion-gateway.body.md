> **TL;DR** — OpenRouter shipped *Fusion*: a panel of models deliberate, a judge synthesizes one answer. The gains are real, but the research says they come from the synthesis over diverse samples, not from mixing different models; mixing *weaker* models often hurts. So instead of paying a vendor 4–5× per query, we built a ~360-line `CustomLLM` provider on our own LiteLLM gateway that does judged self-consistency on one strong local model, plus a benchmark to decide whether a diverse panel was ever worth the extra cost. On that benchmark, self-MoA nearly doubled the solo win-rate (44.8% vs 24.1%) while the diverse panel underperformed it — diversity was a tax, exactly as the research predicted.

## The pitch, and the reflex

OpenRouter's Fusion is a clean idea. Your prompt fans out to a panel of models in parallel; a judge model reads every answer and writes one synthesized response grounded in the consensus, contradictions, and blind spots. Their benchmark numbers are striking: fused configurations beat every solo model, and tellingly, fusing a model with itself still gained ~6.7 points.

That last detail is the whole story, easy to miss under the multi-model marketing.

We run our own [LiteLLM](https://github.com/BerriAI/litellm) gateway in front of a mix of local models (a 35B MoE on our Blackwell rig, a few quantized models on an A6000) and cloud APIs. The reflex was: *can we just alias `openrouter/fusion` and be done?* We could. But before wiring a 4–5× cost multiplier into production, we did the due diligence.

## What the research actually says

Three findings shaped the build:

**1. Self-MoA beats mixed MoA.** ["Rethinking Mixture-of-Agents"](https://arxiv.org/abs/2502.00674) found that aggregating multiple samples from a *single* top model beat mixing different models by ~6.6% on AlpacaEval and ~3.8% across MMLU/MATH/CRUX. Adding weaker models to the panel *dilutes* quality. The diversity that intuitively seems helpful is often a tax.

**2. The synthesis step is the engine.** This is consistent with OpenRouter's own "fuse a model with itself and still gain" result. Different sampled runs explore different reasoning paths; a judge that compares them and grounds a final answer in the agreement is doing real work, independent of whether the samples came from one model or five.

**3. It's not free, and not always better.** ["Self-Consistency Is Losing Its Edge"](https://arxiv.org/abs/2511.00751) (2026) showed that on modern frontier models, accuracy from extra samples plateaus early and sometimes *declines* (noise on already-solved problems) while token cost scales linearly. The takeaway: reserve this for genuinely hard problems; don't apply it by default.

Put together, the evidence points at a specific, *cheaper* design than the many-models-every-request pitch: judged self-consistency on one strong model, invoked deliberately.

## Why building beat buying (for us)

Two reasons, both specific to running your own gateway:

- **No vendor markup or lock-in.** The fusion logic is a fan-out and a judge call. That's a ~360-line provider, not a moat. Owning it means our auth, cost tracking, and observability stay intact.
- **Our fan-out is VRAM-bound, theirs isn't.** OpenRouter fans out to elastic cloud APIs. A naive multi-model panel on *our* hardware means holding N distinct models resident, which on a 48GB card already shared with image generation is a non-starter. Judged self-consistency needs only *one* model resident, and because our strongest model already runs as two load-balanced replicas, the parallel samples spread across both cards for free, so wall-clock stays close to one panel call plus one judge call.

The hardware constraint, it turns out, pushes you toward exactly the design the literature already endorsed.

## The build

It's a LiteLLM `CustomLLM` provider. The one non-obvious move: the provider runs *inside* the proxy and makes every panel and judge call **back through the gateway's own `/v1` endpoint** (using the master key, as a server-side caller). Each sub-call then still flows through the gateway's model routing, fallbacks, cost-tracking, and response callbacks, so fusion composes with everything else instead of bypassing it. (Our image-gen provider already used this loopback trick for its agent loop, so the pattern was proven.)

```
client ──▶ LiteLLM gateway ──▶ fusion provider ──┐
                  ▲                               │  panel: N parallel samples
                  └───────────────────────────────┤  (back through the gateway)
                  ▲                               │
                  └────────────── judge (T=0) ◀───┘  one synthesis pass
                                     │
client ◀── final answer ◀───────────┘
```

The design choices we kept from OpenRouter, because they're right:

- **Judge always at temperature 0:** deterministic synthesis.
- **Recursion guard:** panel and judge can never reference the fusion alias (the provider asserts it), so fusion can't recursively invoke itself.
- **Single candidate, no judge:** if the panel collapses to one answer, return it; don't pay for a pointless synthesis pass.

The default config is `self-moa`: three samples of our strong model at temperature 0.7, judged by the same model at temperature 0. A `diverse` config exists, but we gated it behind a benchmark.

## Measure, don't trust

The literature is suggestive, not authoritative, about *our* models. So we shipped a 29-prompt bench across hard categories (financial reasoning, technical deep-dives, systems design, judgment calls) that runs each prompt through solo / self-MoA / diverse, then has a judge **blind-rank** the anonymized, position-debiased answers and reports head-to-head win-rates.

The decision rule is explicit:

> Ship `self-moa` if it beats solo. Ship `diverse` **only** if it beats `self-moa` by more than its extra cost is worth.

That keeps us honest. If the diverse panel doesn't earn its tokens on our prompts (which the literature predicts it often won't), we don't ship it, no matter how good "multi-model deliberation" sounds on a slide.

## The verdict

We ran it end to end against the live gateway: 29 hard prompts, each through solo, self-MoA, and diverse, with the judge blind-ranking the anonymized, position-debiased answers.

| System | Approach | Blind-rank wins | Win-rate |
|---|---|---|---|
| solo | one strong model, single pass | 7 / 29 | 24.1% |
| **self-MoA** | **judged self-consistency, one model** | **13 / 29** | **44.8%** |
| diverse | multi-model panel | 9 / 29 | 31.0% |

Self-MoA nearly doubled the solo win-rate on hard prompts. That's decisive, so it ships. The diverse panel beat solo but lost to self-MoA at equal-or-higher cost, so by our own rule it stays off. The result the literature predicted, reproduced on our own gateway with our own models: adding a second model *hurt* relative to one model judged against itself. Diversity was a tax.

The cost makes the gate non-negotiable. Self-MoA runs about 3× the tokens and ~1.6× the wall-clock, since the parallel fan-out hides most of the latency. That's +20.7 points of win-rate for roughly 3× the cost: worth it on a genuinely hard query you invoked on purpose, wasteful on default traffic.

## Where it does nothing

Two edges close the cost story, both found by pushing fusion at our own eval suite.

It can't drive agents. The judge synthesizes prose, so the fusion alias strips tool calls — it returns no `tool_calls` and can't run a multi-turn tool-calling task at all. A tool-call-aware self-MoA, where the judge votes on actions instead of text, is a real feature build, not a config flag.

It also recovers nothing the base model already solves. On a single-shot code-gen suite the 35B already ceilings, self-MoA scored 0.955 against solo's 0.950 — noise. With no headroom, there's nothing for synthesis to find. That's "Self-Consistency Is Losing Its Edge" again, reproduced on our own suite.

So the complete picture: +20.7 points where the problem is genuinely hard, roughly zero where the base model already solves it, and ~3× tokens every time. That's the empirical case for the design — gate it behind an explicit alias, reserve it for hard queries, and never run it on default traffic or as an agent layer.

## What we'd tell you to copy

1. **Build the self-MoA version first.** It's where the gain-per-cost lives, and it sidesteps the multi-model VRAM problem entirely.
2. **Gate it behind an explicit alias.** Applying fusion to every request is the documented way to pay 4× for occasionally *worse* answers. Make callers opt in for the expensive-to-be-wrong tasks.
3. **Route sub-calls back through your gateway**, not around it. Fusion should compose with your fallbacks and cost-tracking, not be a side channel.
4. **Benchmark diversity before you pay for it.** "More models" is a hypothesis, not a feature.

The code (provider, config snippet, and the benchmark harness) is MIT-licensed at [`fusion-gateway`](https://github.com/protoLabsAI/fusion-gateway).

---

*Sources: [Mixture-of-Agents](https://arxiv.org/abs/2406.04692) · [Rethinking Mixture-of-Agents / Self-MoA](https://arxiv.org/abs/2502.00674) · [Self-Consistency Is Losing Its Edge](https://arxiv.org/abs/2511.00751)*
