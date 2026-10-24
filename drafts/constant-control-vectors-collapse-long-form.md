---
title: "Constant control vectors collapse past 1,000 tokens"
surface: blog
source_issue: https://github.com/protoLabsAI/protoContent/issues/486
source_data: protoLabsAI/protoLab experiments/creative-writer/RESULTS.md @ 52add1f (Rounds 3/4/5)
companion: https://github.com/protoLabsAI/protoContent/issues/494
status: draft
date: 2026-08-19
---

# Constant control vectors collapse past 1,000 tokens

Every steering config we built that visibly changed a 24B model's register also degenerated into verbatim loops by roughly the 1,000th token. On its worst piece, type-token ratio fell to 0.09 against 0.32 for the unsteered model, and one four-gram repeated 205 times. The failure had nothing to do with the quality of the steering direction, which took three rounds and one thrown-away vector to establish, and everything to do with applying the intervention at constant strength on every token.

The fix we built for it, a gated clamp, does work: it takes the worst repeated four-gram from 205 down to 28. What it does not do is make the model shippable. That took one sampler parameter, and finding that out took two more measurement rounds. Both halves are in here.

## The direction was wrong first, which hid the real problem

The first vector came from the obvious contrast set: human-authored passages on one side, a model's sentimentalized rewrite of the same passage on the other. Difference of means, layer 24. It cut the deterministic slop score by 87% and looked like a win.

It was measuring authorship. Contrast methods recover the most salient axis separating two sets of text, not the axis you had in mind ([arXiv:2312.10029](https://arxiv.org/abs/2312.10029)), and human-versus-LLM is one of the most linearly decodable properties in activation space. A design with humans on one pole and a model on the other is perfectly confounded, and no amount of post-hoc orthogonalization repairs it. Only new data does.

Three diagnostics established that, and all three are cheap enough to run before you trust any direction:

**Transfer to human-authored text.** A vector that encodes sentimentality should rank sentimental human prose above restrained human prose. Ours scored an AUC of 0.257, meaning it ranked them backwards. Sentimental Victorian passages projected onto the restrained side. That test carries an era confound of its own, Victorian fiction against modern essayists, but an inversion is not a confound artifact. It proves the vector does not encode the concept in general.

**Cosine against an explicitly estimated nuisance direction.** We built an authorship direction directly, pairing human passages with faithful same-model paraphrases carrying no style instruction, then measured overlap. Authorship accounted for about 8% of the vector at layer 24. So the vector was not purely authorship either. Its real axis was one corpus register against another, and the reason it crushed the slop metric is that the vocabulary it subtracts *is* the slop list.

**Logit lens.** Decoded through the unembedding, a usable direction reads as a concept. Ours decoded to multilingual junk and an end-of-sequence token, which predicted the instability we later measured.

The fix is the persona-vector construction ([arXiv:2507.21509](https://arxiv.org/abs/2507.21509)): the target model writes both poles itself, under contrastive instructions, judge-filtered for separation, with activations mean-pooled over response tokens. Authorship cancels because the same generator produced both sides. The re-extracted direction had a near-zero cosine with the authorship direction, cross-distribution separation of 1.00, human-text transfer of 0.653, and decoded cleanly to `fragile / vulnerable / softly` against `said / anyway / plus`. Mean pooling beat last-token pooling decisively on the transfer test, 0.653 against 0.386.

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

Gating is not our idea, and the convergence is worth knowing about if you are building this. The same paper that names KV-cache contamination proposes token-level gating as its answer, arriving there from multi-turn dialogue coherence rather than long-form repetition. Two different symptoms, two different measurements, one structural fix: stop applying the intervention unconditionally on every token.

## Measure the worst piece, not the average one

Our first report on the clamp said zero loops. That was wrong, and the way it was wrong is the most portable thing in this post.

We were reading medians. Median type-token ratio under the clamp is 0.39 against a base of 0.42, and median longest-repeated-four-gram is 3 in both. On those numbers the clamp looks clean. Per piece it is not:

| config | slop/1kw | TTR median | TTR min | pieces with a 4-gram repeated ≥10× | worst |
|---|---|---|---|---|---|
| base, no steering | 6.7 | 0.42 | 0.32 | 0/32 | 8 |
| constant vector, L24 @ scale 3 | 0.9 | 0.34 | 0.09 | 7/32 | 205 |
| gated clamp, L24, τ 0.41, λ 1.5 | 4.0 | 0.39 | 0.13 | 3/32 | 28 |
| clamp + dry system prompt | 4.5 | 0.36 | 0.08 | 6/32 | 146 |
| τ ramped to −1.0 over the tail | 3.6 | 0.40 | 0.13 | 6/32 | 131 |
| τ ramped to 0.0 over the tail | 3.8 | 0.36 | 0.12 | 4/32 | 51 |
| λ ramped 1.5 → 4.0 over the tail | 4.6 | 0.37 | 0.13 | 4/32 | 40 |

Every column here is a deterministic function of the generated text. No judge is involved, so none of it moves when a judge does.

Three things follow. The gate is a large real improvement on the catastrophic form, 205 down to 28 and 7 pieces down to 3. It is not a solution, because 3 of 32 still degenerate. And **base is the only configuration in the table at zero**, which means every intervention strong enough to change the register also degenerates 3 to 7 pieces in 32, whichever knob you turn.

We turned four of them. Lowering τ, ramping τ over the tail, ramping λ over the tail, and stacking a dry system prompt on the clamp all fix the one artifact the clamp introduces, warm endings against a dried body, and all four degenerate. The λ-ramp failure is the instructive one, because the argument for it was that it preserves the gate: austere tokens stay untouched, so nothing compounds. That half held. But the clamp overshoots the tokens it does hit, `h·d → τ + (1−λ)(h·d − τ)`, so at λ=4 a sentimental token lands at `τ − 3·excess`, driven well below the pole and off-manifold. The gate stayed selective about which tokens it touched and stopped being gentle about how far it threw them. Same degeneration, different route.

Clamp geometry was not where the remaining win was.

## The sampler cleared the gate that four geometries could not

`repetition_penalty 1.15`, on top of the clamp, is the first configuration to hit 0 of 32 with a worst repeated four-gram of 2. That is cleaner than base's own worst of 8.

This is a correction to something we said earlier in this same project. "Repetition penalty does not save it" was measured against full constant-vector collapse at a worst four-gram of 205, where it is true. Against 3 of 32 at a worst of 28 it is a different problem, and it is a tractable one. We screened `repetition_penalty` at 1.05, 1.10, 1.15 and `no_repeat_ngram_size=12` on the degeneration-prone prompt subset; only 1.15 was qualitatively different. Blocking 12-grams does not stop a four-gram recurring in varying contexts.

Then we ran the controlled three-way, three arms and three runs each, every sampling knob stated explicitly in every arm:

| arm | rubric mean | sd | slop/1kw | degenerate | words |
|---|---|---|---|---|---|
| base | 52.99 | 0.33 | 6.8 | 3/96 | 1109 |
| base + rep 1.15 | 59.37 | 1.87 | 5.8 | 0/96 | 795 |
| clamp + rep 1.15 | 59.21 | 2.11 | 4.7 | 0/96 | 757 |

Pooled run-to-run standard deviation is 1.44 rubric points, so anything under about 2.9 is noise. Decomposed:

- **Sampler alone**, base to base+rep: **+6.38 rubric**, 4.4 standard deviations above the noise floor, and degeneration eliminated outright.
- **Steering alone**, base+rep to clamp+rep: **−0.16 rubric**. Nothing. Slop 5.8 to 4.7.

Six weeks of clamp geometry is worth one sampler parameter plus a slop dial. If you are about to attribute a result to a mechanism you built, run the sampler baseline first, the same way AxBench tells you to run the prompting baseline ([arXiv:2501.17148](https://arxiv.org/abs/2501.17148)). Both baselines are nearly free and both change what you are allowed to claim.

The methodology behind these tables is its own post: the judge defect that invalidated an earlier set of rubric numbers, the base arm that silently inherited the lane's sampler defaults, the underpowered null that nearly got the clamp deleted, and the scheduling defect that made the first version of the powered run non-concurrent while every write-up of it claimed otherwise. This one is about the mechanism.

## So what did the clamp buy

One thing, and it is measurable and it is narrow.

Its remaining claim after the three-way was a further slop reduction, resting on one number per arm. At n=3 that delta sits 1.4 standard deviations out with overlapping ranges, which is a statement about power rather than about the effect. So we ran it at 9 per arm: 576 pieces from two lanes on identical weights and an identical launch script, differing in one environment variable, interleaved so neither arm owns a stretch of wall clock.

**−1.50 slop per 1,000 words, −25.9%, exact permutation p = 0.00004.** That is 2 of the 48,620 splits of C(18,9), which is the smallest two-sided p the test can express at this n. Every one of the nine clamp-on runs sits below every one of the nine clamp-off runs. The ranges do not touch: 3.33 to 5.13 against 5.32 to 7.00.

That is the clamp's marginal contribution on top of `repetition_penalty 1.15`, not its distance from an unsteered model. The earlier table has the latter, 6.7 down to 4.0, which is a 40% cut. But it is one run per config against a base that has no sampler help, and the config posting it degenerates 3 pieces in 32. The marginal number is smaller and it is the one that survives a powered test, so it is the one to quote.

It also is not an artifact of fitting the metric. The operating point was tuned on the top 600 phrases of the slop index, which is the same 600 the headline number reports. The list has 50,084 entries, so re-analysing the same pieces against bands the tuning never saw tests the underlying claim rather than the fitted one:

| band | phrases | off | on | delta | perm p |
|---|---|---|---|---|---|
| tuned-on, top 600 | 600 | 5.79 | 4.29 | −25.9% | 0.00004 |
| held out, 600–1200 | 600 | 3.35 | 2.24 | −33.2% | 0.00004 |
| held out, 1200–5000 | 3,800 | 13.55 | 10.59 | −21.9% | 0.00004 |
| held out, 5000–20000 | 15,000 | 45.50 | 39.82 | −12.5% | 0.00004 |

It holds on all 19,400 phrases the operating point never saw, at the same floor p-value and the same perfect separation. The percentage declines across wider bands because broader bands admit progressively more ordinary English that any prose contains, which dilutes the signal without reversing it.

So: **the clamp is a slop dial.** It moves lexical register measurably and generalizably, and it contributes nothing measurable to judged craft. Whether that is worth an inference-time intervention that cannot be baked into weights is a product call, not a measurement question.

## What goes in the release, and what cannot

The staged artifact is `abliterated-de-slop-test-24b`: GGUF quants plus a single-layer constant control vector. Not the served model. The gated clamp is nonlinear, llama.cpp's control-vector format expresses constant addition and nothing else, so the clamp runs only behind a served endpoint. Patching a gated mode into llama.cpp and upstreaming it is scoped as a separate experiment, not started.

Which leaves an obvious tension to state on the card rather than around it: **the artifact is a constant control vector, and this post is about constant control vectors collapsing.** That row is the 0.9 slop, 7-of-32-degenerate row. The collapse is scale- and length-dependent and a lower recommended scale sits under it, but the property does not go away, and a recommended scale carries an obligation to say what it was derived from and on what length.

The packaged vector is also the confounded one. Its slop reduction is real and reproducible, and the honest description of the mechanism is that it subtracts an LLM-rewrite register whose vocabulary overlaps the slop list, not that it removes sentimentality as a general concept. The clean on-policy direction is the better object, and it is not what gets packaged, because packaging it usefully requires the gate.

## Five things to steal

1. Test any steering vector on human-authored text. If it only separates your concept in model-generated pairs, you extracted the authorship axis.
2. Gate the intervention. A relu clamp against a calibrated boundary removes the feedback path by construction and turns an unusable strength into a merely imperfect one.
3. Measure repetition at 1,000 tokens or more, per piece, and put the worst case in the accept gate. Medians are identical between a clean run and one containing a 131-times loop. Every tuning objective we found is blind here.
4. Run the sampler baseline, not only the prompting baseline. A single decoding parameter can eat your entire intervention.
5. Check judge coverage, not only judge liveness. Our bench averaged over 19 to 29 of 32 pieces depending on the run, and reported the mean without saying so.

## References

Steering stability and collapse: [2605.10664](https://arxiv.org/abs/2605.10664) (KV-cache contamination), [2604.08169](https://arxiv.org/abs/2604.08169) (selectivity and repetition), [2604.15557](https://arxiv.org/abs/2604.15557) (off-manifold degeneration), [2606.06735](https://arxiv.org/abs/2606.06735) (renormalization is insufficient at high strength), [2510.26243](https://arxiv.org/abs/2510.26243) and [2409.10053](https://arxiv.org/abs/2409.10053) (rotation instead of addition).

Extraction and validation: [2312.10029](https://arxiv.org/abs/2312.10029) (contrast methods recover the salient axis), [2507.21509](https://arxiv.org/abs/2507.21509) (persona vectors), [2306.03819](https://arxiv.org/abs/2306.03819) and [2506.11673](https://arxiv.org/abs/2506.11673) (concept erasure), [2407.12404](https://arxiv.org/abs/2407.12404) (directional agreement), [2602.06801](https://arxiv.org/abs/2602.06801) (behavioral tests cannot certify a direction), [2501.17148](https://arxiv.org/abs/2501.17148) (AxBench).

Ecosystem: [jukofyork/control-vectors](https://github.com/jukofyork/control-vectors), [vgel/repeng](https://github.com/vgel/repeng), and Sam Paech's antislop work, whose backtracking sampler outperforms the fine-tuning approaches it is measured against.

Rubric numbers are EQ-Bench Creative Writing v3, 32 prompts, judged by a DeepSeek-class model at a 16k budget. Absolute values are not comparable to the public leaderboard, which uses a different judge; within-table comparisons are same-judge. Slop is EQ-Bench's deterministic 600-phrase index normalized per 1,000 words. Source data and the re-analysis scripts are in `experiments/creative-writer/` in protoLab.
