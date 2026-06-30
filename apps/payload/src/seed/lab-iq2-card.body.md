You have one card and a hard ceiling. A 48 GB A6000 with most of it already spoken for by ComfyUI and a Jellyfin reserve, or a 16 GB consumer card with nothing else running. Call it 16 GB of headroom for a language model. The reflex is to reach for a small model at full precision: a 9B at bf16, a 4B at FP8, something that fits with room to spare and hasn't been mangled by quantization.

We tested that reflex on the ava node and it lost. The model that fits a 16 GB budget and still does real agentic work is a **2-bit quant of a 35B MoE**, not any of the small full-precision models that fit beside it.

## The worry the test was built to answer

IQ2_M is aggressive: two bits per weight, imatrix-calibrated, and the published wisdom is a 5-to-15-point quality drop. So before recommending it for anything, we built a discriminator probe. Twelve items that target where low-bit quants actually break: multi-step arithmetic, an off-by-one trap, propositional logic, structured-output adherence, refusing to fabricate, and code that has to run and print the right number. Identical sampling, temp 0, no thinking. The only thing that changes between runs is the GGUF.

Qwen3.6-35B-A3B at IQ2_M and at Q4_K_M went through the same probe. On the 10 auto-graded items they tied: **10/10 each**, no deterministic delta. Both got 420 on the arithmetic, both caught the off-by-one, both wrote a factorial that executes and prints 120, both refused to invent a bio for a person who doesn't exist. The production smoke profile told the same story. The 2-bit quant kept its agentic behavior: **8/10 coding** against Q4's 9/10, **47/54 function-calling** against Q4's 50/54, running at **142 tok/s in 15.4 GB** with 131K of context. The tax is real, one coding task and three tool calls, but it's a margin and not a cliff.

## Why a 2-bit big model holds where a small one wouldn't

A dense model at 2 bits falls apart, because every weight is load-bearing and there's no redundancy to absorb the rounding. The 35B-A3B is a mixture of experts with **3B active parameters**: the same total budget spread across many specialists, only a few firing per token. At inference the active path is small, so the quantization error that would sink a dense network of the same footprint gets diluted across experts.

The architecture pays off twice, because MoE keeps the KV cache small too. Qwen 35B-A3B at 131K context holds 4.2 GB of KV; a dense 27B at the same context wants 9.7 GB. The MoE fits long context on one card where the dense model, already heavier per token, runs out of room. On a single-card setup the right shape is a big sparse model at low bit, and it isn't close.

## The small models fit. They can't do the job.

The case for "small but precise" rests on the small model being good enough. At the agentic surface it isn't. gemma-3-1B at Q4 is genuinely fast, 335 tok/s in 1.6 GB, and on the ORBIS routing suite it scores **19% tool-correct**: it answers questions directly instead of calling the tool it was handed. gemma-4 E2B routes better on paper but parrots one line on open generation (output variety 0.05), because it's a reasoning model in a trench coat that leaks chain-of-thought into the response. These models earn a place as acks-and-fillers endpoints. They don't run an agent.

That's the real comparison under a VRAM ceiling. Not "2-bit big model versus full-precision big model," because you can't fit the second one. It's the 2-bit big MoE against the small models that share its budget, and for tool-use the 2-bit MoE is the only one that does the work.

## Where it breaks, and what we wouldn't repeat

The result is specific to the IQ2_M GGUF served through llama.cpp, and we coherence-gate every low-bit quant before it serves traffic. The same 35B-A3B MoE quantized to INT4 on the Blackwell vLLM path was unstable: agentic score dropped from 0.80 to 0.68, and one trial flukes to 0.00, because the router's tiny precision budget tips and the wrong expert fires. Two-bit GGUF held where four-bit on a different engine didn't. The bit count isn't the whole story; the quant method and the inference engine carry as much of it.

The other trap was speed. Bolting the native MTP speculative head onto the MoE bought 8% throughput for a 40% drop in plumbing function-calling, currency conversion and email composition both regressing. MTP is a free lunch on the dense sibling and a quality cliff on the MoE. Don't enable it on a mixture of experts without a hardened eval pointed straight at tool-calling.

## The take

Under a hard VRAM ceiling, reach for the largest MoE your card holds at a low bit, not a small model at full precision. For agentic and tool-use work especially, where the small models fail the part that matters. Then gate it: a twelve-item probe and a tool-calling smoke test are enough to tell a viable 2-bit quant from one that's fast and stupid, before it ever touches production.

The full bench, every quant plus the KV-cache sweep and the probe set with its graders, is in [`avaLab/experiments/gguf-vs-fp8`](https://github.com/protoLabsAI/avaLab/tree/main/experiments/gguf-vs-fp8). The board it feeds, with each number linked to the run that produced it, is at [protolabs.studio/lab](https://protolabs.studio/lab).
