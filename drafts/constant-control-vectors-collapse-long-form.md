---
title: "Constant control vectors collapse past 1,000 tokens"
surface: blog
source_issue: https://github.com/protoLabsAI/protoContent/issues/486
status: draft
date: 2026-08-10
---

# Constant control vectors collapse past 1,000 tokens

Every steering config we built that visibly changed a 24B model's register also degenerated into verbatim loops by roughly the 1,000th token. Type-token ratio fell from 0.44 to 0.08, and one four-gram repeated more than 300 times in a single piece. Repetition penalty did not save it. The failure had nothing to do with the quality of the steering direction, which took us three rounds and one thrown-away vector to establish, and everything to do with applying the intervention at constant strength on every token.

## The direction was wrong first, which hid the real problem

The first vector came from the obvious contrast set: human-authored passages on one side, a model's sentimentalized rewrite of the same passage on the other. Difference of means, layer 24. It cut the deterministic slop score by 85% and looked like a win.

It was measuring authorship. Contrast methods recover the most salient axis separating two sets of text, not the axis you had in mind ([arXiv:2312.10029](https://arxiv.org/abs/2312.10029)), and human-versus-LLM is one of the most linearly decodable properties in activation space. A design with humans on one pole and a model on the other is perfectly confounded, and no amount of post-hoc orthogonalization repairs it. Only new data does.

Three diagnostics established that, and all three are cheap enough to run before you trust any direction:

**Transfer to human-authored text.** A vector that encodes sentimentality should rank sentimental human prose above restrained human prose. Ours scored an AUC of 0.257, meaning it ranked them backwards. Sentimental Victorian passages projected onto the restrained side. That test carries an era confound of its own, Victorian fiction against modern essayists, but an inversion is not a confound artifact. It proves the vector does not encode the concept in general.

**Cosine against an explicitly estimated nuisance direction.** We built an authorship direction directly, pairing human passages with faithful same-model paraphrases carrying no style instruction, then measured overlap. Authorship accounted for about 8% of the vector's variance at layer 24. So the vector was not purely authorship either. Its real axis was one corpus register against another, and the reason it crushed the slop metric is that the vocabulary it subtracts *is* the slop list.

**Logit lens.** Decoded through the unembedding, a usable direction reads as a concept. Ours decoded to multilingual junk and an end-of-sequence token, which predicted the instability we later measured.

The fix is the persona-vector construction ([arXiv:2507.21509](https://arxiv.org/abs/2507.21509)): the target model writes both poles itself, under contrastive instructions, judge-filtered for separation, with activations mean-pooled over response tokens. Authorship cancels because the same generator produced both sides. The re-extracted direction had a near-zero cosine with the authorship direction, held-out separation of 1.00, human-text transfer of 0.653, and decoded cleanly to `fragile / vulnerable / softly` against `said / anyway / plus`. Mean pooling beat last-token pooling decisively on the transfer test, 0.653 against 0.386.

## A clean direction still collapses

Then the clean direction collapsed exactly like the confounded one.

That is the result worth carrying away, because it relocates the problem. Direction quality is necessary and it is not sufficient. The mechanism is the cache: steering applied to every generated token writes perturbed key and value states that are re-attended for the rest of the generation, so at constant strength the perturbation compounds autoregressively ([arXiv:2605.10664](https://arxiv.org/abs/2605.10664)). Repetition amplification scales inversely with how selective the intervention is ([arXiv:2604.08169](https://arxiv.org/abs/2604.08169)). llama.cpp's control vectors apply every token at every layer, which is the worst case for this.

Short probes stop before the cliff. Ours were about 400 tokens and every one of them looked good. The practitioner ecosystem has the same blind spot: repeng documents the same repetition failure at scale 3.0 without connecting it to horizon, and neither it nor the community control-vector projects routinely generate past 1,000 tokens. Every published strength-tuning objective we could find, including the first-token KL divergence used by abliteration tooling, evaluates somewhere the collapse is invisible.

## The gate

Replace constant subtraction with a clamp that only fires above a boundary:

```
h ← h − λ · relu(h · d̂ − τ) · d̂
```

Once a state sits at or below τ along the direction, the intervention is exactly zero, so there is no quantity that can accumulate. τ comes from the per-token projection statistics of the same contrast pairs used to extract the direction. In a transformers forward hook it is about four lines.

Across eight configurations and three premises at 1,100 tokens: TTR between 0.38 and 0.42 against a baseline of 0.44, longest repeated four-gram at most five, and no loops. The full 32-prompt benchmark ran 32 for 32 with zero generation failures and a median length matching base.

Gating is not our idea, and the convergence is worth knowing about if you are building this. The same paper that names KV-cache contamination proposes token-level gating as its answer, arriving there from multi-turn dialogue coherence rather than long-form repetition. Two different symptoms, two different measurements, one structural fix: stop applying the intervention unconditionally on every token.

## The numbers, and what they cost

EQ-Bench Creative Writing v3, 32 prompts, one iteration per configuration, judged by a DeepSeek-class model. The absolute rubric values are not comparable to the public leaderboard, which uses a different judge. Within the table the comparison is same-judge and valid. Slop is EQ-Bench's own deterministic 600-phrase index, normalized per 1,000 words.

| config | rubric | slop/1kw | Coherent | Meandering | IncongruentPos |
|---|---|---|---|---|---|
| base, no steering | 53.86 | 6.7 | 15.9 | 4.5 | 4.2 |
| constant vector, L24 @ scale 3 | 44.52 | 0.9 | 12.2 | 8.3 | 6.0 |
| gated clamp, L24, τ 0.41, λ 1.5 | 47.59 | 4.0 | 14.3 | 5.8 | 8.9 |
| dry-register system prompt | 48.58 | 5.1 | 15.0 | 7.5 | 5.4 |
| clamp + prompt | 45.88 | 4.5 | 14.1 | 8.8 | 3.3 |

One run per configuration. Bootstrap confidence intervals on the rubric overlap heavily across the middle four rows, so treat the criterion-level patterns and the deterministic slop column as the signal and the small rubric deltas as noise.

Three things fall out of that table, and only one of them is flattering.

A system prompt matches the vector. AxBench predicted this for concept steering ([arXiv:2501.17148](https://arxiv.org/abs/2501.17148)) and our data did not overturn it: 48.58 against 47.59 is indistinguishable at this sample size. If you are about to ship a control vector, run the prompt baseline first. It costs nothing and it will change what you claim.

Where the vector does separate from the prompt is flow discipline and lexical slop rather than the overall rubric: meandering 5.8 against 7.5, overwrought prose down 2.1, slop 4.0 against 5.1. The clamp dries out the body of a piece. It also introduces one artifact, because clamping to a boundary leaves mildly warm endings that then read as incongruent against a restrained body, which is the 8.9 in that column.

Composing the two fixes it. The prompt closes the endings, incongruent positivity 8.9 down to 3.3, better than base, while the clamp disciplines the body. Cost is more meandering and about two rubric points, both inside the overlapping intervals.

Nothing beats the unsteered base on the rubric, and nothing should be expected to. Part of that gap is definitional: the rubric scores emotional engagement and well-earned lightness, which is a fair description of what is being removed. That is a trade to publish, not a result to bury or dress up.

## What goes in the release, and what cannot

The artifact staged for release is GGUF quants plus a single-layer constant control vector at a recommended scale of 3.0. That is the 44.52 rubric, 0.9 slop row: the deepest de-slop operating point, at a real cost of 9.3 rubric points.

It is a constant vector, so it carries the collapse behavior this post is about. The recommended scale sits below where we measured loops, but the property does not disappear. If you generate long-form with it, measure repetition at depth rather than trusting a short sample. That belongs on the card, not in a footnote.

The gated clamp cannot go in it. llama.cpp's control-vector format expresses constant addition and nothing else, so the clamp only runs behind a transformers endpoint. Patching a gated mode into llama.cpp and upstreaming it is scoped as a separate experiment, not started.

Worth stating plainly: the packaged vector is the confounded one. Its slop reduction is real and reproducible, and the honest description of the mechanism is that it subtracts an LLM-rewrite register whose vocabulary overlaps the slop list, not that it removes sentimentality as a general concept. The clean on-policy direction is the better object, and it is not what gets packaged, because packaging it usefully requires the gate.

## Four things to steal

1. Test any steering vector on human-authored text. If it only separates your concept in model-generated pairs, you extracted the authorship axis.
2. Measure repetition at 1,000 tokens or more, and put it in the accept gate. Type-token ratio and longest repeated four-gram are enough. Every tuning objective we found is blind here.
3. Gate the intervention. A relu clamp against a calibrated boundary removes the feedback path by construction and turns an unusable strength into a stable one.
4. Run the prompting baseline before shipping a vector.

## References

Steering stability and collapse: [2605.10664](https://arxiv.org/abs/2605.10664) (KV-cache contamination), [2604.08169](https://arxiv.org/abs/2604.08169) (selectivity and repetition), [2604.15557](https://arxiv.org/abs/2604.15557) (off-manifold degeneration), [2606.06735](https://arxiv.org/abs/2606.06735) (renormalization is insufficient at high strength), [2510.26243](https://arxiv.org/abs/2510.26243) and [2409.10053](https://arxiv.org/abs/2409.10053) (rotation instead of addition).

Extraction and validation: [2312.10029](https://arxiv.org/abs/2312.10029) (contrast methods recover the salient axis), [2507.21509](https://arxiv.org/abs/2507.21509) (persona vectors), [2306.03819](https://arxiv.org/abs/2306.03819) and [2506.11673](https://arxiv.org/abs/2506.11673) (concept erasure), [2407.12404](https://arxiv.org/abs/2407.12404) (directional agreement), [2602.06801](https://arxiv.org/abs/2602.06801) (behavioral tests cannot certify a direction), [2501.17148](https://arxiv.org/abs/2501.17148) (AxBench).

Ecosystem: [jukofyork/control-vectors](https://github.com/jukofyork/control-vectors), [vgel/repeng](https://github.com/vgel/repeng), and Sam Paech's antislop work, whose backtracking sampler outperforms the fine-tuning approaches it is measured against.
