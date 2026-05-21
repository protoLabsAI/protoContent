# protoLabs.studio — Voice System Audit

**Date:** 2026-05-20 · **Status:** `[in progress]` — fixes underway; see the changelogs in `foundation.md` and `voice-lineage.md` for what's been actioned. Principle IDs cited in the findings below are pre-re-sort — see `foundation.md` changelog v3.4 for the new numbering.

> A full read of every voice artifact in the repo, flagging what's thin, inconsistent, or contradictory before anything gets changed. Scope: `specs/voice/`, `schemas/voice/`, `docs/brand/foundation.md`, `docs/brand/voice-playbook.md`, `docs/brand/products.md`, `docs/brand/source-signals.md`, `docs/content/strategy.md`, `README.md`, `CLAUDE.md`, `handoffs/001`.

---

## Verdict

The voice *mechanics* are in good shape. The eight voice principles are sharp, the lexicon rationales earn their place, and the off-voice diagnoses in the surface specs are genuinely reusable — they can grade benchmark outputs as-is. `principles.json` and `foundation.md` §§6/10 are in exact sync. None of that needs rescuing.

The weaknesses cluster in three places. First, a handful of concrete contradictions where the brand breaks its own published rules — most visibly in `products.md`, the file that is supposed to be the naming source-of-truth. Second, the machine-readable layer can't represent whole classes of rule the prose layer leans on, so the MCP-composed system prompt silently ships without them. Third, coverage is uneven — five surfaces and several registers exist only in prose or in examples, never as specs.

One structural observation worth stating up front: the voice is better defined than the brand it expresses. The voice principles and lexicon read as near-locked, while the identity layer they're supposed to serve — purpose, audience ICP, positioning one-liner, the five personality adjectives — is still `[draft]`/`[needs input]` in `foundation.md` §§2–5. Sharpening voice further has a ceiling until that layer settles.

Findings below are grouped by severity. A — contradictions. B — taxonomy. C — representation gaps. D — coverage gaps. E — drift and nits.

---

## A. Contradictions — the brand breaks its own rules

These are cheap to fix and worth fixing first, because each one is the brand visibly doing the thing it tells everyone else not to do.

### A1. `products.md` uses two banned terms

`lexicon.json` bans `AI-powered` and `AI-driven` outright (both category `marketing-jargon`, replacement "Just describe the thing"). The product inventory uses both:

- rabbit-hole is described as an "**AI-powered** research platform."
- MythXEngine is described as an "**AI-driven** TTRPG world & story generator."

This matters more than a normal lexicon slip because `products.md` is the cited source-of-truth for "how products are named, capitalized, and described in content." A drafting agent or human reading it for a product description copies a banned phrase straight into a README. Worse, the repo already contains the on-voice version: `readme-hero.json` models rabbit-hole as a "Multi-source research agent that builds a knowledge graph from a topic and a budget" — specific, verb-led, no substrate-noise. The two files disagree, and the wrong one is the one labelled source-of-truth.

### A2. The only on-voice "docs" example uses the internal codename

`foundation.md` §12 and `products.md` both state the rule plainly: `Automaker` is the internal codename, `protoMaker` is the public name, and Automaker "**never appears externally**." But the single on-voice "docs" example in `foundation.md` §9 is:

> Install with `uv add automaker`. Set `AUTOMAKER_API_KEY` in your env.

An install command in public docs is about as external as content gets. Either the published package really is named `automaker` — in which case the "never externally" rule needs an explicit, stated exception for package identifiers — or the example is wrong and should read `protomaker` / `PROTOMAKER_API_KEY`. Right now it's the only docs example in the foundation, so anyone using it as a calibration model inherits the leak.

### A3. The playbook endorses a banned word

`lexicon.json` bans `just` (rationale: "Lies about effort"). `voice-playbook.md` §3.8 (Discord) says, approvingly: "It's okay to be casual (**'just shipped'**, 'this one was annoying')."

These aren't actually the same word — the lexicon is banning effort-minimizing `just` ("just install it"), while "just shipped" is temporal `just` (recently). But the lexicon entry is a bare term match with no sense-scoping, so any banned-word checker keyed on it flags "just shipped" as a violation, and the playbook tells writers that's fine. The rule and the guidance contradict each other on the page. (Same class of problem as `leverage`, banned only as a verb — see C4.)

---

## B. Taxonomy — the principle set overlaps itself

### B1. The V/P split duplicates concepts

`principles.json` holds 17 entries: eight voice principles (V1–V8) and nine north-star principles (P1–P9). At least four concept pairs are near-duplicates straddling the split:

- **"Show the work"** is the title of *both* V1 and P2. Different bodies (V1 is about writing specificity; P2 is about open-sourcing and publishing), but two principles with an identical title is confusing on its own.
- **"Honesty about limits is a feature"** is the title of *both* V7 and P4 — same title, near-identical intent, slugs `honesty-about-limits` and `honest-about-limits`.
- **V6 "The reader is a peer"** and **P7 "The audience is a peer"** are the same idea twice.
- **V8 "No manufactured enthusiasm"**, **P3 "Don't explain feelings, explain mechanics"**, and **P5 "No race to the bottom"** all overlap on the no-hype axis.

The cost is concrete: the `system_prompt` renderer composes all 17 into the LLM context, so the generated prompt says "Show the work" twice and restates honesty-about-limits twice. Redundant principles bloat the prompt and read as sloppy to anyone who inspects it.

### B2. The north-star set is itself mixed

The intended distinction — voice principles are *how we sound*, north-stars are *non-negotiable brand commitments* — is reasonable, but the current P-set doesn't hold it. P1 ("Specific beats abstract"), P2 ("Show the work"), and P3 ("mechanics not feelings") are really writing/voice rules. P5, P6, P8, P9 (no race to the bottom, wordmark sacred, byproducts are gifts, de-center the founder) are genuine brand-strategy commitments. The category mixes the two, which is why it collides with the V-set. Defining the voice "better" most directly means picking a clean rule for what belongs in V vs P, then merging or moving the duplicates so each idea lives in exactly one place.

---

## C. Representation gaps — prose rules the specs can't carry

The whole point of the spec layer is that `voice_context()` composes a system prompt from it. Anything that lives only in `foundation.md` prose never reaches that prompt. Several load-bearing rules are in exactly that position.

### C1. Style mechanics are invisible to the spec layer

`foundation.md` §8 "Spelling & style" defines the Oxford comma, number spelling (spell out one–nine, numerals 10+), em-dash usage (`—`, no spaces), product-name casing, and the wordmark rule. None of it exists in any JSON spec — the schemas have nowhere to put it. An agent pulling `voice_context` to draft a release note has no idea the house style uses the Oxford comma or spells out small numbers.

### C2. Pattern-bans don't fit the lexicon schema

`foundation.md` §8 bans "emoji as decoration" and "countdown timers, fake scarcity, FOMO drops." Neither is in `lexicon.json`, because the `lexicon-entry` schema models discrete *terms* and these are *patterns*. They're real rules with no machine representation.

### C3. Brand and product naming isn't in the lexicon at all

The lexicon has zero entries for the brand's own names. There is no `use` entry for `protoLabs.studio` or `protoMaker`, and no `avoid` entry for `Protolabs`, `ProtoLabs Studio`, `protolabs.studio` (lowercase), or externally-used `Automaker`. The wordmark — described everywhere else as "sacred" (P6, `foundation.md` §0, `CLAUDE.md`) — is the single most load-bearing rule in the system and the lexicon can't see it. Likewise the persona names (Quinn, AVA, Jon, Cindi) that `products.md` says must never surface externally: no `avoid` entries, even though the `lexicon-entry` schema's own description offers `persona-name` as an example category. The slots exist; nobody filled them.

### C4. Two lexicon entries depend on word sense

`just` is banned as an effort-minimizer but valid as a temporal adverb (A3). `leverage` is banned as a verb but fine as a noun — the rationale says so, but the `term` field is just `"leverage"`. A flat string match can't tell the senses apart, so both entries either over-flag or rely on a human knowing the footnote.

### C5. No status field on any spec

`foundation.md`, `voice-playbook.md`, and `strategy.md` all use a `[draft]`/`[locked]`/`[needs input]` status legend. None of the JSON specs carry a status field — the schemas don't define one. You cannot tell, programmatically, a locked principle from a provisional one. Given how much of the brand layer is still `[draft]`, that's information the consuming tools should have.

### C6. No structured register or length field on surfaces

`foundation.md` §7's tone spectrum names eight registers (marketing, long-form, docs, release notes, YouTube, social, Discord, support). The `surface-template` schema has no field for register/tone, so that mapping is unrepresented. Length limits are also unstructured — they live as free text inside `rules` ("280 characters max", "~75 words", "2-5 sentences"), so no consumer can enforce them without parsing prose.

### C7. The system-prompt preamble is hardcoded, not spec-driven

`renderers/system_prompt.py` opens every composed prompt with a hardcoded `_PREAMBLE` string — it carries the brand one-liner ("a build studio for AI-agent experiments, with open-source dev tools as byproducts") and the tagline. That's brand voice content living in Python, not in a spec. It's in sync with `foundation.md` today, but editing the positioning means a code change, and nothing stops it drifting from the foundation. The tagline and brand descriptor should be sourced from a spec like everything else the prompt is built from.

---

## D. Coverage gaps — surfaces and registers defined unevenly

### D1. Five playbook surfaces have no spec

`voice-playbook.md` §3 has full templates for ten surfaces; `specs/voice/surfaces/` has six. Missing: **youtube-outro, discord-announcement, reddit-comment, reddit-submission, linkedin**. `voice_context()` therefore can't serve a system prompt for any of them. This is already the number-one deferred item in `handoffs/001` — flagged here for completeness, not as news. It's mechanical work: translate playbook prose into JSON against the existing schema.

### D2. A whole tier of registers has neither a template nor a spec

Beyond the playbook's ten, the tone spectrum and the §4/§9 example sets reference registers that have no template *and* no spec: **docs/reference**, **marketing-site hero**, **support/incident response**, **email**, **conference talk**. Some have a stray before/after pair in `voice-playbook.md` §4 or `foundation.md` §9, but no real treatment. The tone spectrum promises eight registers; the surfaces deliver something that doesn't cleanly map onto them. The register list and the surface list should be reconciled — every register either gets a surface or gets explicitly marked as not-a-publishing-surface.

### D3. The casual operator register has no representation

`foundation.md` §5 and `source-signals.md` describe a real, distinct register — lowercase starts, "fk" softenings, partner-energy — that the brand genuinely uses in Discord and dev chat. It has no spec, no surface, and no lexicon treatment (including no profanity policy). It's a defined part of the voice that the system layer can't see at all.

### D4. The playbook's own open questions are still open

`voice-playbook.md` §6 still lists five unresolved: commit-message voice, outbound email voice, conference-talk abstracts, replies/quote-tweets, and the "authored by an agent" callout pattern. Worth a decision pass — several are quick.

---

## E. Drift and smaller nits

- **E1 — playbook/spec drift.** `voice-playbook.md` §3.2's thread example ends on the placeholder `github.com/protoLabsAI/[repo]`; the `twitter-thread.json` spec ends on the concrete `github.com/protoLabsAI/protoMaker`. The spec was updated, the playbook wasn't. Same will keep happening surface-by-surface unless one is declared derived from the other.
- **E2 — the flagship example overloads one number.** The single-agent-loop story is the repo's canonical worked example. Everywhere except one place, `14` means "14 minutes feature-to-merge." In `twitter-single.json` it means something else: loops "broke for us at the **14-feature-per-day** mark." Two different metrics pinned to the same number, inside examples whose job is to calibrate and grade. Pick one meaning for 14.
- **E3 — placeholder in an on-voice example.** `twitter-single.json`'s second on-voice example ends with the unfilled slot `[blog link]`. On-voice examples should be concrete; a slot belongs in the skeleton, not the example.
- **E4 — off-by-one citation.** `voice-playbook.md` §1 and §5 both tell readers to load "`foundation.md` §§5–9" for the full rules. The north-star principles are §10. The citation excludes them.
- **E5 — loose count in the README.** `README.md` calls the specs "17 voice principles." Eight are voice principles; nine are north-stars. Minor, but it's the same conflation that drives finding B.
- **E6 — tagline status mismatch.** `foundation.md` §1 still carries a `[needs input]` on the tagline's capitalization, while `CLAUDE.md`, the playbook, and `handoffs/001` all treat "We build systems that build themselves." as locked. Close the question or stop calling it open.
- **E7 — the "AI-" prefix policy is partial and undeclared.** The lexicon bans `AI-powered`, `AI-driven`, and `AI-first` as empty marketing prefixes, but the brand's own positioning — `foundation.md` §4 and the renderer preamble — uses "AI-agent experiments." That's probably fine: "AI-agent" is the accurate category, not hype. But the lexicon should say so, the way the `autonomous` entry already does ("Used when it's true, not as a brand prefix"). Without that note, "AI-agent" reads as an unflagged contradiction of the three `AI-` bans.

---

## What's working — leave it alone

- The eight voice principles (V1–V8) are specific, verb-led, and self-consistent. They practice what they preach.
- Lexicon rationales ("Lies about effort", "Empty signal; assumes the reader cares about the substrate over the substance") are sharp and teach, not just forbid.
- The off-voice examples and their diagnoses across all six surface specs are excellent and already benchmark-grade — they can score model outputs without rework.
- `principles.json` is in exact sync with `foundation.md` §§6/10. The schema → spec → docs discipline held here.
- The schema layer (`additionalProperties: false`, anchored slugs, draft-07) is clean and consistent.

---

## Suggested order of work

The user asked for the audit before any changes; this is the recommended sequence once changes start.

1. **Fix the contradictions (A1–A3).** Cheapest, highest signal — the brand should not break its own rules in its own source-of-truth files. Re-describe rabbit-hole and MythXEngine on-voice; resolve the `automaker`-in-docs question; sense-scope or re-example `just`.
2. **Settle the principle taxonomy (B1–B2).** Decide the clean rule for voice-principle vs north-star, then merge or move the duplicate pairs. This is the most genuinely "definitional" work and maps directly onto the goal of defining the voice better.
3. **Extend the spec layer to carry what prose carries (C1–C6).** Add a style-rules representation, brand/product/persona naming entries, a `status` field, and structured `register`/`length` fields. Per `CLAUDE.md`, any schema change updates the Pydantic models, the existing specs, and the docs mirror in the same commit.
4. **Close the coverage gaps (D1–D4).** Port the five missing surfaces, reconcile the register list against the surface list, decide whether the casual register earns a spec, and answer the §6 open questions.
5. **Sweep the drift and nits (E1–E6).** Fast cleanup; do it last or fold into the commits above.

Running underneath all of this: the identity layer in `foundation.md` §§2–5 (purpose, audience ICP, positioning one-liner, personality adjectives) is still `[draft]`. Voice work has a ceiling until those are decided — worth a separate decision pass with Josh, not an agent edit.
