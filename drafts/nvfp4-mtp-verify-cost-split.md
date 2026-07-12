---
title: NVFP4 × speculative decoding are multiplicative on Blackwell — the verify-cost split nobody measured
surface: blog
source_issue: https://github.com/protoLabsAI/protoContent/issues/393
status: draft
date: 2026-07-12
---

# NVFP4 × speculative decoding are multiplicative on Blackwell — the verify-cost split nobody measured

MTP speculative decoding lifts the same 9B model +17% as Q4_K_M and +52% as NVFP4, on the same llama.cpp build and the same single RTX PRO 6000. Without MTP, the two formats are within a few tokens per second of each other. Quant format and speculation compose multiplicatively for NVFP4 and only partially for K-quants, and as far as we can find, that split is unpublished: TRT-LLM documents spec-decode compounding with FP8, but nobody has put out the FP4-versus-K-quant verify-cost data. So we measured it, and the difference lives almost entirely in per-step verify cost.

## The numbers

Ornith-1.0-9B, llama.cpp, single RTX PRO 6000 (Blackwell, sm120), tokens per second:

```
                no-MTP    +MTP           MTP lift
Q4_K_M (5.8G)   205.1     239 (216-252)  +17%
NVFP4  (6.6G)   201.5     306 (287-330)  +52%
```

The +MTP columns are means over six diverse prompts, ranges in parentheses. Two things stand out. First, without MTP the NVFP4 file buys you nothing on this stack: 201.5 versus 205.1 is a wash, and the file is 0.8G larger. If you never turn on speculation, the K-quant is the correct pick even on Blackwell. Second, 306 tok/s for a gate-verified 9B beats our 4B-INT4 record of 297. A 9B outrunning a 4B under half its size is the kind of number you re-measure before you believe, which is what the rest of this post is about.

## The confound we almost shipped

The two files quantize their draft heads differently, so the tempting explanation is acceptance rate: the NVFP4 file drafts better, and the +52% is a drafting story rather than a format story. That framing nearly went out the door. Measured on the same box and the same prompts, acceptance came out near-equal, 0.52 for NVFP4 against 0.49 for Q4_K_M, which explains about 2% of the gap. If acceptance had come back at 0.7 versus 0.4, this would be a post about draft-head quantization instead, and the headline claim would be wrong.

With acceptance controlled, what remains is the cost of the verify step itself, derived from lift ÷ acceptance-factor:

```
2-token MTP verify step:  NVFP4 tensor cores  ≈ +0%  (free)
                          K-quant dequant     ≈ +28%
```

Read that as the price of verifying two tokens instead of decoding one. On NVFP4 the wider step is free. On Q4_K_M it costs 28% more per step, and that toll is where the missing lift goes: both formats accept drafts at nearly the same rate, but one of them pays for every check, accepted or not. The verify step runs whether or not the draft survives it, so a per-step tax compounds across the whole decode.

## Why the composition is multiplicative

MTP changes the shape of the work. Plain decode is a stream of single-token forward passes; MTP turns each step into a small verify batch. Small batched GEMMs are exactly what FP4 tensor cores eat, and exactly where dequant paths choke. Speculation manufactures the precise workload the format is priced for, so the two optimizations don't merely coexist, they multiply. The K-quant path runs the same speculation loop with the same acceptance rate but pays dequant on the way into every verify matmul, which converts a would-be +52% into +17%.

This is also why the split matters beyond one model on one card. Any acceptance-rate comparison between quant formats that doesn't separate drafting quality from verify cost is measuring two variables with one number, and the two variables point at different fixes: bad acceptance says retrain or requantize the draft head, expensive verification says change the format or the hardware. The acceptance-controlled derivation is small, but it flips which conclusion you ship.

## Where NVFP4-GGUF loses

NVFP4-GGUF is a bad rung on Ampere, and that half of the result belongs as far up front as the win. Without FP4 tensor cores the format falls back to dequant, and there Q4_K_M is smaller and 45% faster. A rung that wins the chart on one architecture and loses on both size and speed on another will burn anyone who reads only the headline number, so the per-hardware guidance lives on the model card rather than in an issue tracker. The format earns its slot under one condition, MTP on Blackwell-class hardware, and outside that condition you should take the K-quant.

That framing cuts both ways. If you run Blackwell and use speculation, the 0.8G of extra VRAM buys you +28% over the K-quant's best MTP result. If you run Ampere, or you run without speculation anywhere, the NVFP4 file is dead weight.

## Receipts

Every row behind these numbers is in `protoLabsAI/lab-benchmarks` under CC-BY-4.0, so the derivation is checkable rather than take-our-word-for-it. The artifacts are `protoLabsAI/Ornith-1.0-9B-NVFP4` (vLLM, gate table on the card) and the NVFP4-MTP rung in `Ornith-1.0-9B-MTP-GGUF`. The steelman trail, including the acceptance confound that nearly shipped wrong, is in the lab session notes. And the measurement discipline underneath all of this, from prompt selection to why we report ranges, is the subject of the companion post on speed-testing LLM inference without lying to yourself.
