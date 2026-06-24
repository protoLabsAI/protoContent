# protoLabs.studio — Voice anti-patterns & generative rules

**Date:** 2026-05-28 · **Status:** `[locked]` — accepted by operator 2026-05-28; encoded into `principles.json` (V10–V12), `lexicon.json` (`ai-tell` category), and `style.json` (`no-ai-tells`, em-dash cap). Foundation v4.0.

> The locked voice (`foundation.md`, `principles.json`) is defined almost entirely in the negative — what to cut. This is the missing half: an evidence-based catalog of the AI-writing tells to avoid *and* the positive techniques that make prose read as a person wrote it. Derived from a deep-research pass (2026-05-28) over primary sources, reconciled with the operator's standing priors. Feeds the AI drafting path (`/api/ai/*`, `/cindi`) — these are rules an agent applies before it writes, not a style guide a human skims.

## 0. The governing principle

**Optimize for genuinely good, human prose — never for beating AI detectors.** Detection is unreliable and a moving target: off-the-shelf detectors misclassify 61% of non-native-English essays as AI (driven by low perplexity), degrade sharply on newer models, and are defeated by a single paraphrase pass or a "use more literary language" self-edit. There is also a theoretical bound (best-possible-detector accuracy → coin-flip as models improve). So "would a detector flag this?" is the wrong question. The right one: "does this read like a specific person who knows the subject wrote it for a peer?"

*Sources: Liang et al., Cell Patterns 2023; Sadasivan et al., ICLR 2023 (arXiv:2303.11156); Krishna et al., NeurIPS 2023 (arXiv:2303.13408).*

## 1. AI tells to AVOID

Each item rated by evidence strength. **[strong]** = multiple primary peer-reviewed sources. **[operator]** = standing brand prior, not re-litigated. **[folklore]** = practitioner consensus, weaker evidence.

### Lexical — overused "style words" `[strong]`
Instruction-tuned models overuse a stable set of emotive/abstract words by 1–2 orders of magnitude. Current high-signal offenders: *delve, intricate, realm, pivotal, showcasing, underscores, tapestry, camaraderie, palpable, commendable, meticulous, notable, versatile, crucial, comprehensive, additionally, boasts, testament, navigating (the landscape), seamless, robust, leverage (v.), foster, elevate, vibrant.*
- **Rule:** treat as a *living* blocklist, not fixed (see §6 caveat — markers drift as models and writers coevolve). Reach for the plain, specific word. Most of these are abstraction standing in for a missing specific.

*Sources: Kobak et al., Science Advances 2025 (15M+ PubMed abstracts); Reinhart et al., PNAS 2025; Geng & Trotta, ACL 2025 Findings.*

### Syntactic
- **Present-participial-clause padding** `[strong]` — "Stuffing his mouth, Joe ran out," "Leveraging the pipeline, the team shipped…" Instruction-tuned models produce these at 2–5× the human rate. Rewrite as a plain main clause.
- **Nominalization stacking** `[strong]` — noun-heavy informational density ("the implementation of the optimization of…"). Use verbs; name the actor doing the thing.
- **Staccato / fragment cadence** `[operator]` `[strong]` — "Not demos. Not blog posts. Shipping." Both an operator prior and a symptom of mechanical uniformity. Never the default rhythm. (Reconciled with craft variation in §4.)
- **Rule-of-three lists** `[folklore]` — the reflexive tricolon ("fast, safe, and reliable"). Use the number of items the point actually has.
- **False antithesis** `[folklore]` — "It's not X — it's Y." A formulaic punch. Say the thing directly.
- **Signposting / meta-commentary** `[strong]` — "It's worth noting," "In conclusion," "Let's dive in," "Here's the thing." Delete; just say the next thing.

*Sources: Reinhart et al., PNAS 2025 (participials, nominalizations); Chakrabarty & Dhillon, CHI 2026 (signposting/over-exposition).*

### Structural `[strong]`
- **Formulaic intro/conclusion** — the throat-clearing opener and the summary-restatement close. Open on the substance; stop when done.
- **Summary-restatement** — restating in the conclusion what the body already said.
- **Listicle bias** — forcing prose into bullets when it's an argument.
- **False balance** — "on one hand / on the other" hedging when there's a real position to take.

*Source: Chakrabarty & Dhillon, CHI 2026.*

### Tonal
- **Forced positivity / hype** `[strong]` — already covered by the lexicon (`revolutionary`, `unlock`, etc.). AI defaults to upbeat; the brand doesn't perform enthusiasm.
- **Vague abstraction** `[strong]` — abstraction where a number, name, or example belongs. This is V1 restated; it's also the #1 AI defect.
- **Pacing beats / dramatization** `[operator]` — prose that performs instead of informs. Clever reversals or withholding setups that make the reader work through a beat before the fact ("the cheapest one cost the most"); dramatization verbs and tension asides ("drew blood," "a held breath," "detonate"); atmospheric scene-setting in place of the concrete symptom ("the consumer went quiet"). The fact is the payoff, not the buildup. If a sentence exists for rhythm, not information, cut it — we respect the reader's time. (Encoded as style.json `no-pacing-beats`.)
- **Sycophancy** `[folklore]` — agreeable filler, "great question," reflexive validation.
- **Founder-hero / personal-flex framing** `[operator]` — "I quit coding, here are my numbers, so can you." De-centered, per P6. The piece is what we learned, not what the author achieved.

*Sources: Chakrabarty & Dhillon, CHI 2026 (clichés, purple prose, homogenization); brand foundation §11 + P6.*

## 2. Positive techniques to ADOPT

The generative half. AI prose fails by being *homogenized* — low burstiness, low lexical variety, no idiosyncrasy. Good prose is the inverse, and it's measurable.

- **Lead with what we learned.** `[operator]` Open on the specific thing figured out, handed to a peer who might hit the same wall. Not the author's arc; the knowledge.
- **Vary sentence length for meaning** `[strong]` — human prose has higher *burstiness* (variance in sentence length) than AI. Let a long sentence carry a full thought and a short one land a point — driven by what the sentence means, never as a mechanical pattern (that's how it becomes staccato).
- **Specificity raises the right kind of surprise** `[strong]` — concrete nouns, real numbers, named parts, actual examples. This is V1, and it also raises perplexity/lexical variety in the way that reads as human (vs. the "purple prose" failure of surprise-for-its-own-sake).
- **One real voice, idiosyncratic but de-centered** `[strong]` — a consistent point of view with specific opinions. The author's *judgment* shows; the author's *self* doesn't take the stage.
- **Cut clichés and ornament** `[strong]` — the single highest-yield edit. Ornamental adjectives, stock metaphors, and decorative phrasing are what fine-tuning removes to make AI prose read as human.

*Sources: Liang et al. 2023 (perplexity/burstiness as the operative signals); DetectGPT, Mitchell et al. 2023 (AUROC results only — its curvature *mechanism* was refuted in verification, do not cite it); Chakrabarty & Dhillon, CHI 2026.*

## 3. The em-dash, specifically

**Cap, don't ban.** Em-dash frequency is a provider artifact, not a defect: human writers average ~3.2 per 1,000 words and the human *maximum* (17/1K) exceeds every model. The studio style keeps em-dashes (no spaces around them) — the rule is to stay near the human rate, not to purge them. Over-frequency is the tell; presence is not.

*Source: Freeburg 2026 (arXiv:2603.27006), 12 models / 5 providers / suppression experiment.*

## 4. Reconciling "avoid AI cadence" with craft advice on rhythm

There is no real conflict. The craft rule (vary sentence length — Provost-style) targets *meaning-driven* rhythm; the AI tell is *mechanical uniformity* (every sentence the same length) **or** a *formulaic tic* (fragment cadence, the tricolon). So: vary lengths organically because the content demands it, and refuse the mechanical defaults. Burstiness yes; staccato no.

*(Medium confidence: the named craft authorities — Strunk & White, Zinsser, Orwell, Provost — were not independently verified in this research pass. The reconciliation is inferred from the AI-distribution evidence plus the operator prior. Flagged as an open item for a primary-source craft pass.)*

## 5. The machine — why the corpus matters

The strongest documented method for de-AI-ing prose is **distribution fine-tuning on high-quality human writing**, not prompt engineering. Fine-tuning a frontier model on real authors' complete works *reversed* expert preference — experts preferred the human 83% of the time under prompting, but preferred the fine-tuned model's output 62% of the time — specifically by removing clichés, purple prose, awkward structure, and homogenized voice.

This is the evidence base for the corpus pipeline: capturing the operator's real writing as corpus entries (`origin="human-written"`) isn't bookkeeping — it's the training set that eventually makes a model write in this distribution. A composed system prompt (this doc + the specs) gets us close; the corpus is what gets us the rest of the way. Caveats: the study used short excerpts and one fine-tunable frontier model; treat fine-tuning as the long-term play, the system prompt as the now.

*Source: Chakrabarty & Dhillon, CHI 2026 (arXiv:2601.18353); 28 MFA experts + 131 lay judges, blind pairwise.*

## 6. Caveat — this is a living spec

Markers **drift**. Once "delve" was publicly flagged in early 2024, writers edited it out and its frequency fell; a banned-word list eventually becomes a tell of *awareness* rather than of AI. Refresh the lexical catalog against current excess-frequency studies rather than treating it as fixed. The syntactic and em-dash figures are tied to specific model versions and will move with new releases. The principles in §0–§4 are stable; the specific word/figure lists are perishable.

*Source: Geng & Trotta, ACL 2025 Findings (human–LLM coevolution).*

## Sources

| # | Source | Used for |
|---|---|---|
| 1 | Kobak et al., *Science Advances* 2025 — excess vocabulary in 15M+ PubMed abstracts | lexical tells |
| 2 | Reinhart et al., *PNAS* 2025 — Biber 66-feature stylometry | syntactic tells, instruction-tuning cause |
| 3 | Geng & Trotta, *ACL 2025 Findings* — consolidated word lists + coevolution | lexical tells, drift caveat |
| 4 | Chakrabarty & Dhillon, *CHI 2026* (arXiv:2601.18353) — MFA-expert preference study | defect catalog, fine-tuning, positive techniques |
| 5 | Liang et al., *Cell Patterns* 2023 — detector bias + perplexity | detector unreliability, burstiness |
| 6 | Sadasivan et al., *ICLR 2023* (arXiv:2303.11156) — detection theoretical bound + paraphrase evasion | don't-game-detectors |
| 7 | Krishna et al., *NeurIPS 2023* (arXiv:2303.13408) — detector degradation | don't-game-detectors |
| 8 | Freeburg 2026 (arXiv:2603.27006) — em-dash provider study | em-dash cap |
| 9 | Mitchell et al. 2023 — DetectGPT (AUROC results only; mechanism refuted) | quantitative signals |

*Full research transcript: deep-research run `wf_9351d7d2-8ac`, 2026-05-28.*
