**Ornith-1.0-35B scores 64.2 on Terminal-Bench 2.1. Qwen3.5-397B scores 53.5.** Same base family. The Ornith model has about 11× fewer parameters and beats the giant by 11 points on an agentic benchmark. It also clears its size peers by wider margins still: Qwen3.6-35B at 52.5, Gemma4-31B at 42.1.

Scale didn't do that. The architecture didn't do that. The training method did, and it's the part worth stealing.

The 35B MoE is our daily driver on the heavy rig, so this isn't a reading of someone's slide. We quantized it, sped it up, and benchmarked it four ways. The architecture is ordinary. The training is the story. (For the headline scale: Ornith-1.0-397B hits 77.5 on TB-2.1 and 82.4 on SWE-Bench Verified, surpassing Claude Opus 4.7 on both. The family spans 9B and 31B dense, 35B and 397B MoE, built on Gemma 4 and Qwen 3.5. DeepReinforce shipped it MIT.)

## Optimize the orchestration, not just the answer

Most RL'd coding models optimize one thing: the solution rollout. Reward the right answer, push the policy toward it. Ornith optimizes two, and the second one is the interesting one.

DeepReinforce treat the *scaffold* as a learnable object that co-evolves with the policy. The scaffold is the task-specific harness the model wraps around a problem: its memory, its error handling, and its orchestration logic, meaning how to decompose, which tools in what order, how to recover, how to verify. Each RL step runs in two stages. First the model **proposes** a refined scaffold, conditioned on the task and the scaffold it used last time. Then it **rolls out** a solution, conditioned on that scaffold and the task.

Reward from the rollout propagates to both stages. Over training, scaffolds get mutated and selected toward the ones that induce higher-reward trajectories, and per-category strategies emerge on their own with no hand-engineered harness. The model isn't just learning to write better code. It's learning to author the orchestration that elicits better code from itself.

That's the agentic payoff. Agentic work *is* orchestration. A single-shot answer is one forward pass; an agent task is a loop: decompose, call a tool, read the result, recover, verify. A model trained only on final-answer reward learns the answer distribution but not the process of getting there under uncertainty. Ornith's two-stage objective makes the process a first-class target, which is why a coding-RL model tops a tool-use benchmark: the thing it was optimized to produce *is* an agent loop. (For the broader argument that the loop, not the model, is the unit of agency, see [What's in a loop](https://thoughtsbyjoshmabry.substack.com/p/whats-in-a-loop).)

## The immutable boundary

Let a model author its own scaffold and you hand it a reward-hacking buffet. DeepReinforce are blunt about the exploits. A self-generated scaffold can learn to read the visible test files and hardcode the expected artifacts, or copy an oracle solution sitting in the environment, satisfying the verifier without doing the task. Three layers stop it, and this is the part most worth stealing.

The outer trust boundary is fixed and immutable. Environment, tool surface, and test isolation live outside the model's reach; it evolves only its inner policy scaffold, never the thing that grades it. A deterministic monitor enforces that boundary where it can be specified exactly, flagging any attempt to read withheld paths, modify verification scripts, or call outside the sanctioned tools, and it assigns those trajectories zero reward *and* excludes them from the advantage computation. Excluding matters more than zeroing: a hack doesn't even get to shape the relative baseline. On top of the verifier sits a frozen LLM judge, because intent-level gaming can happen entirely within the allowed tool surface, where the deterministic monitor can't see it.

This is the precondition that makes the rest work. You can only reward "got genuinely better at the task" if the model cannot reach "made the task easier to score." The immutable boundary is what turns a high-variance, hackable signal into a trustworthy one, and trustworthy reward over a long horizon is what produces durable agentic skill instead of a pile of exploits.

Underneath all of it is pipeline RL with a staleness-weighted token-level GRPO loss. Long rollouts are generated asynchronously, which is a throughput necessity at this scale and makes earlier tokens off-policy by the time they're used. Ornith down-weights each token by its age and drops it past a threshold, so stale trajectories don't drag the gradient. It sounds mundane. It's what keeps long-horizon async training stable instead of divergent.

## What we found

We didn't take the slide on faith. We ran the 35B through our own gauntlet on 2× RTX PRO 6000 Blackwell.

It's the best agentic tool-caller we've benchmarked. On our claw-eval harness the FP8 35B scored 0.741, completing all 35 tasks with zero errors, ahead of the prior 27B-MTP (0.613) and the Gemma-4 fast lane (0.661). The coding-agentic sandbox is the clearest separator: it finishes terminal tasks the others abandon. DeepReinforce report 69.8 on ClawEval for the 35B, which is consistent.

The agentic skill is robustly encoded, because it survives aggressive quantization. Our static FP8 (block-wise, SSM layers kept at bf16, 92.9% truly fp8) is parity-verified against the source. A 2-bit `IQ2_M` build at 12 GB held claw around 0.76, line-ball with full precision. A skill that survives 2-bit isn't a fragile artifact of the weights; it's baked deep. It also handed us a cross-model headline: a 2-bit 35B beats a bf16 9B at smaller size.

It speeds up losslessly. We grafted MTP and EAGLE-3 speculative-decode heads onto the 9B (plain ~75 tok/s, MTP 121, EAGLE-3 138.8, lossless) and published the `Ornith-1.0-9B-MTP` head. Spec-decode is a dense play, though: on the 35B MoE, MTP costs 11%, because the routing overhead beats the speculation savings.

## The steal

The reusable idea isn't "fine-tune on coding." It's a template:

> Make the orchestration a learnable object, propagate reward to both the scaffold and the solution, and anchor the whole thing on a boundary the model physically cannot cross.

That last clause is the hard part. DeepReinforce had to engineer and police an immutable environment, a deterministic monitor plus a frozen-judge veto. The thread we're pulling next runs this on a substrate where the boundary is immutable by construction: a sealed, deterministic engine that hands the agent only redacted observations. Get that, and you get Ornith's first layer for free, which makes self-scaffolding RL reproducible without the firewall engineering.

The architecture and training are DeepReinforce's, MIT. The quant, spec-decode, and eval numbers are ours, measured on 2× RTX PRO 6000 Blackwell under vLLM 0.22.1, reproducible from `evals/` and `experiments/quantize/` in [our lab](https://github.com/protoLabsAI/lab).

---

*Sources: [DeepReinforce — Ornith-1.0](https://deep-reinforce.com/ornith_1_0.html) · [Ornith-1.0-35B on Hugging Face](https://huggingface.co/deepreinforce-ai/Ornith-1.0-35B). Our FP8 quant and the `Ornith-1.0-9B-MTP` head are on the [protoLabsAI org](https://huggingface.co/protoLabsAI).*
