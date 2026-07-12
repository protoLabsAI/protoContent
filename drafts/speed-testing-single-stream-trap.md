---
title: "Speed-testing LLM inference without lying to yourself"
surface: blog
source_issue: https://github.com/protoLabsAI/protoContent/issues/386
status: draft
date: 2026-07-12
---

# Speed-testing LLM inference without lying to yourself

On 2026-06-25 we shipped a 43% inference speedup and reverted it the same day. dFlash block-diffusion speculative decoding took single-stream generation on the smart lane from 74.6 to 106.9 tok/s, lossless, tool-calling clean — every number on the bench said ship it. The same afternoon, live Prometheus data and gateway traffic attribution showed what the lane actually does when it is busy, and at that load the faster config was 3× slower than the one it replaced.

## The speedup that wasn't

Single-stream is the seductive benchmark. It takes one terminal and one loop, it produces a clean number in minutes, and it is the figure most model cards and vendor announcements quote, so it feels like the lingua franca of inference speed. It is also the one regime a serving box almost never sees. A lane that exists to serve one request at a time is an expensive space heater; the moment a queue forms, the question changes from how fast one stream decodes to how much work the box completes per second while people wait.

The lane's real busy state is parallel-agent fan-out at C=4–8 with a deep wait queue, and dFlash does not scale into it. Its draft accept rate falls to roughly 16% under load, which inflates verify batches by about 11× and saturates compute. Here is dFlash against the MTP baseline it displaced, swept across concurrency:

```
aggregate tok/s   dFlash   MTP
C1                 110.7    73.2
C4                 219.7   269.9    ← crossover
C8                 458.5   545.4
C16                543.6   984.0
C32                503.7  1471.2    ← 3× slower
```

At C=1, dFlash wins by 43%. By C=4 it has already lost. At C=32 it delivers about a third of the throughput. We went back to MTP within the day, and the lesson has outlasted the incident: a single-stream benchmark answers a question almost no production lane asks.

## What the field converged on

The remedies were not ours to invent. The field converged on a methodology, and after the dFlash revert we adopted it wholesale.

- **A regime matrix, not one number.** InferenceMAX defines ISL/OSL workloads (1k/1k for chat, 8k/1k for context-heavy and RAG traffic, 1k/8k for generation-heavy) and sweeps each across concurrency. The result reads as a throughput-versus-interactivity Pareto frontier, which is the shape the tradeoff actually has.
- **Goodput, not raw tok/s.** MLPerf frames it as the maximum throughput a config sustains while still meeting SLOs, for example TTFT ≤ 2 s and TPOT ≤ 50 ms. Raw aggregate throughput rewards configs that make every user miserable, because you can always push batch depth until the aggregate climbs while every individual stream crawls. Goodput only counts requests that met the SLO, which closes that loophole.
- **Client-side percentiles.** Report p50 and p99 as measured from the client, never server-side means scraped from `/metrics`.

## Five ways your own rig lies to you

Methodology gets you the right question. These are the ways the answer still comes back wrong, and each one silently skewed a real measurement on our rig before we caught it.

1. **Prefix caching poisons repeated-prompt tests.** On TP=2 we watched TTFT fall from 3077 ms to 29 ms after warmup, because a fixed prompt measures the cache, not the model. Use seeded random datasets with controlled lengths.
2. **First-hit JIT compiles read as latency spikes.** On the DiffusionGemma lane, Triton compiling kernels for shapes that graph capture had missed produced multi-second stalls. Warm up with shape sweeps before measuring, or you are benchmarking the compiler.
3. **Speculative-decoding accept rate is load-dependent.** The entire dFlash story reduces to this line. Any spec-decode number has to be reported per concurrency level, because MTP's roughly 79% accept rate scales and a 16% accept rate does not.
4. **Measure the regime you actually serve.** Gateway and Prometheus attribution (`vllm:num_requests_running`, per-user-agent breakdowns) tell you your real ISL, OSL, and concurrency. Benchmark that regime rather than the vendor's favorite one.
5. **Unmatched configs manufacture wins.** Our -O3 gains turned out to be leaner-config artifacts. An A/B at matched context length and sequence count showed torch-compile was a wash where the unmatched comparison had claimed +10%. Config parity or it didn't happen.

The fifth one is the sneakiest. Nothing in the -O3 run was wrong: the flag was set and the number was real, yet the comparison was meaningless, since the baseline had been carrying a heavier config the whole time. That failure mode survives any amount of careful measurement, which is why the fix is procedural rather than statistical.

## The harness

All of the above is scripted in `lab/models/speed-test-v2.sh`, a wrapper around `vllm bench serve`. It runs four regimes crossed with C = 1, 4, 8, 16, and 32, uses a seeded random dataset so prefix caching cannot flatter the results, and reports client-side TTFT and TPOT at p50 and p99, aggregate tok/s, and goodput against TTFT ≤ 2 s plus TPOT ≤ 50 ms. Output is JSON, in the schema that feeds the lab's quality-vs-VRAM board, so a speed run lands next to the quality and memory numbers for the same checkpoint instead of living in a scrollback buffer.

Two policy changes came with the script. Single-stream-only numbers are now banned from model cards in the lab, without exception; a card can include the C=1 row, but never only the C=1 row. And every quant card in the NVFP4/MTP release wave cites this methodology, so the numbers on those cards were produced exactly the way this post describes.

If you want to check any of it, run the harness: `lab/models/speed-test-v2.sh`, four regimes, five concurrency levels, JSON out. The single-stream row is in there too — read it last.
