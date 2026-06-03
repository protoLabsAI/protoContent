# protoLabs.studio — The Story

> The narrative-architecture layer of the brand. Foundation tells you *what we believe* (§§2–10); voice-playbook tells you *how to write a sentence*; this doc tells you *what we're saying and to whom*. The bet, the cast, the opposition, the arc.
>
> **Status legend:** `[draft]` = working version · `[needs input]` = blocking · `[locked]` = decided, change via the decision ledger at bottom.

---

## 1. The through-line `[locked]`

> **Most AI work runs on someone else's stack. We went the other way — six layers, all open, growing a community of practitioners doing the same.**

This is the bet. Every piece of content protoLabs.studio ships is, at some level, a chapter of this bet. The substrates are the proof; the experiences are what walks out the door; the community is where the bet scales.

Don't deform it for design convenience. The variant we use depends on the surface, but the *content* of the bet doesn't change.

---

## 2. The canonical story `[locked]`

Three paragraphs. The version we tell when someone asks "what is this?"

> Most AI work in 2026 runs on someone else's stack. Venture-funded inference, venture-funded models, venture-funded dev tools, venture-funded roadmaps. The platforms set the terms; the work coming out of them blurs together.
>
> protoLabs.studio went the other way. Six substrates we own end-to-end: a Proxmox cluster, a local model gateway, a multi-agent dev orchestrator, a deterministic worlds substrate, a planning pipeline with hard-gated decision records, and a voice-as-code system that holds the studio's language. Each substrate is open source. The games and experiences they ship are what we sell. Each fork is one more node in an owned-stack AI ecosystem.
>
> The bet: owned-stack AI work, done in the open, outpaces the commodity-stack default. The studio is the seed of the proof. The community is where it compounds.

When you need a shorter version, cut paragraph 1 first. When you need a longer version, the substrate table + the numbers + the experiences + the community section are the expansion. The bet stays the bet.

---

## 3. The cast `[locked]`

**The protagonist is the practitioner who recognizes the move.** Sometimes that's us — the people writing the breakdown, shipping the release, running the dark factory. Sometimes it's a contributor forking a substrate and adapting it. Sometimes it's a community member showing up in Discord with a question that turns into a pattern.

The protagonist is **never the founder narrative.** "Two years ago I…" / "When I started…" / "What I learned shipping X" — founder voice. Doesn't scale, doesn't include, violates north-star P6.

### Operator-I vs founder-I

First-person `I` is allowed when it describes **concrete work** (operator-I). Forbidden when it describes **the founder** (founder-I).

| Operator-I (allowed) | Founder-I (banned) |
|---|---|
| "I shipped this overnight." | "I want to share something incredible." |
| "I broke this twice before I noticed." | "When I founded protoLabs…" |
| "I forked Icoso's evolution sim for our turn-based replay viewer." | "Three years deep in agentic AI…" |
| "I'm not sure this approach scales past 10 agents — open to ideas." | "My journey building autonomous systems…" |

The difference: operator-I describes the *work*; founder-I describes the *founder*. Operator-I positions the writer as a peer in the community; founder-I positions them as the center of attention.

### "We" vs "I"

Default to **we** when describing studio-level work (decisions, ships, positions). Default to **I** only when the work is genuinely one person's (a specific debug session, a personal opinion that isn't yet studio policy). When in doubt, **we** is safer — it foregrounds the studio, not the writer.

---

## 4. The opposition `[locked]`

We define ourselves against **the commodity-stack default** — AI work that runs on a venture-funded stack the developer doesn't own, on a roadmap they don't control, with content shaped by an algorithm they didn't choose. The opposition isn't any specific company. It's the *posture* of renting your AI stack from someone else and accepting whatever shape the platform gives you.

Adjacent oppositions, in order of importance:

- **The techbro register.** Manufactured enthusiasm, founder-thirst content, "AI for beginners" courses sold to people who can't yet build with what they're being sold. See `foundation.md` §11 "What we reject" for the full rejection list.
- **Roadmap-by-platform.** Building tools that wait for OpenAI's next release to be useful.
- **Marketing-driven development.** Shipping things that look good in tweets but break in real use.
- **Audience-as-funnel.** Treating practitioners as conversion targets instead of peers.

We name the opposition when it sharpens a point. We don't make the opposition the subject — that's still letting them set the terms.

---

## 5. The arc `[draft]`

Where the bet pays off.

**Short-term (now → ~6 months):** The studio is the seed. We ship substrates. We ship breakdowns. We engage with the practitioners who show up. The community is small but real; the patterns get forked enough to validate the bet at single-fork scale.

**Mid-term (~6 → ~24 months):** Forks of studio-brand and protoMaker become the same shape of decision as forking a popular static-site-generator template was in 2020 — common, ordinary, what you do. The owned-stack option is visible enough that other small teams choose it without us having to advocate. PWYW / donation revenue starts to support specific projects (the experiences, not the substrates).

**Long-term (~2+ years):** Owned-stack AI work is the default move for small teams with taste, not the exception. The community of practitioners running their own substrates is large enough that the platforms have to compete with *self-hosted, open-source, owned-stack* as a real alternative. The original studio is one node in that ecosystem, not the center.

The arc's success metric is not follower count, not GitHub stars, not subscriber count. It's **what the community ships** — the second, third, tenth derivative substrate someone builds on top of ours.

### The shape of success `[locked — D8]`

A reference trajectory, named because it helps us think — not because it's a target to optimize for.

The shape looks like:

1. **Personal experiment that gets shared.** A practitioner ships something they needed for themselves, in the open. Other practitioners recognize the shape and start running it.
2. **Community forms around the work.** Not around the author — around the work. Forks, derivatives, satellite projects emerge because the patterns are forkable and the audience is competent enough to fork.
3. **Satellites take on their own gravity.** Something the community builds on top of the original becomes a thing in its own right — its own audience, its own decisions, sometimes its own institutional shape. The original studio becomes one node in an ecosystem it helped seed, not the center of one.
4. **Validation moments arrive.** A satellite is acquired by someone who values it. The original moves into a foundation to preserve neutrality. The author moves into an adjacent role and the project continues without them. None of these is the goal — they're observable signals that the work is real.

Reference patterns of this shape (in the AI-tooling space alone): viral OSS dev-assistant projects that spawned satellite registries, ecosystems, and social/identity layers; long-running OSS labs that became foundations; agent-tooling startups that grew the open community alongside the company. **We are not any of these.** We are pointing at a shape, not picking a winner.

The validation outcomes — acquisition, foundation, hand-off — sit comfortably with **P8** (open core, paid edges). The open core stays forkable and free; what's monetized is the edge — hosted/managed access, premium features, paid teaching, the productized experiences. The thing P8 keeps clean is the *open core* — the substrate the community can always fork and stand around without paying. The paid layers ride on top of that floor, they don't replace it. *(Updated v5.0 — superseded the v3.9 "money is voluntary" framing; see foundation.md changelog.)*

### What this trajectory needs that we don't yet do

Implied by the shape; flagged here so we don't drift past them.

- **A visible community surface from the marketing site.** Discord is real, the community is real, but a first-time visitor doesn't see them. A `/community` page or a "join the build" CTA at the bottom of the homepage makes the community legible from the first moment.
- **A reliable cadence the community can rally around.** The content strategy names Friday output; once it runs, every Friday is a community moment. Until the cadence kicks in, there is no rhythm for satellites to align to.
- **A spotlight on derivative work.** When someone forks a pattern and builds on it, the original repo notices. A monthly "what people built on top of the substrates" content type — Discord highlights, blog posts, a `/community/built-with` page — makes satellites visible to other satellites.
- **An explicit gesture at what we're building toward.** The story doc says it; the marketing surface mostly doesn't. The audience deserves to read "this is the shape we think this is" once, in plain language, on a page they can find.

These are operational gaps the cadence + content work fills as it ramps. Captured here so the work that closes them is recognizable when it lands.

---

## 6. The community `[locked]`

The inclusion-positive companion to `foundation.md` §3's audience filter. Where the filter says "if X, not our audience," this section says **who we're building with**.

### Who we're building with

- **Forkers** who recognize a pattern and reshape it for their own work. We optimize the patterns to be hackable. We don't take feature requests from forkers, but we do read PRs.
- **Contributors** who push back on the substrates with specifics — code, repros, alternative approaches. We respond in-thread, name the contribution, and treat the pattern as theirs too when they extend it. Contributors who land work are credited in the docs, not just the commit log.
- **Audience-as-peers** who watch the work and engage from a position of having shipped before. They don't need the on-ramp; they need the work. Discord is where they live; the breakdowns are how we talk to them at scale.

### The growth mechanism

Community grows when **the bet pays off for individual practitioners.** Someone forks a substrate and ships something they couldn't have otherwise. Someone reads a breakdown and saves a month on an infrastructure decision. Someone takes a pattern and extends it into a derivative their own audience adopts.

We don't acquire community; we attract it. Selection mechanism is the §3 filter — competent practitioners self-identify, drift-in, and stay if the work compounds for them.

### What we owe the community

- **Working patterns** — every shipped substrate has a working quickstart and honest docs.
- **Visible decisions** — the decision ledgers (this doc, foundation.md changelog, ADRs in `docs/decisions/`) make our reasoning auditable.
- **Responsive presence** — Discord is real-time; PRs get read; named contributors get named.
- **No surprises** — we don't pivot the brand or the stack without flagging it (this is what decision ledgers are for).

We don't owe: a polished onboarding, a feature roadmap, a support SLA, a community manager, a free hour to debug a stranger's fork.

---

## 7. Opening moves by surface

How the story shows up at the *start* of different surfaces. The voice playbook covers sentence-level moves; this section covers *story-shaped openers* — the first move that puts the bet in motion.

### `readme-hero` — owned-stack framing

> Most X runs on someone else's stack. [Name of the project] is [the alternative posture]. [Specific verb-led capability]. [Install command].

Example (real, from voice-server):

> Most voice-config systems are Notion docs that drift. voice-server is queryable voice-as-code — JSON Schema → JSON specs → composed system prompts per surface. `uv run voice-server` and you're at port 8765.

### `blog-opening`

> [A specific moment, observation, or claim — three sentences at most.] [The thesis the post will land — one sentence.] [Trust the reader to keep reading.]

Example (hypothetical):

> Six months ago we ran every PR through one agent that wrote the code and reviewed itself. Median feature time was 14 minutes; the failure rate looked great until we noticed about a third of merged PRs had defects the same agent had been asked to catch. The fix wasn't a better prompt; it was a different shape.
>
> This is a post about what happens when you give the writer and the reviewer different system prompts and a queue between them.

### `youtube-intro`

> "[I/we] built [thing]. [One thing about it that's interesting.] Here's how it works, here's where it breaks, here's the repo."

Example (real, PilotProtocol):

> I built PilotProtocol — mechs fighting on a hex grid, but the moves are made by LLM agents reasoning in real time. Six matches in, I realized the matches were too fast to follow what the models were doing. So I built a click-through replay viewer. Here's how it works, here's where it breaks, here's the repo.

### `twitter-single`

> [One specific claim with a number or a name.] [Link out or image.]

Example:

> Single-agent dev loops broke for us at the 14-feature-per-day mark. Wrote up the antagonistic-review pattern that unblocked it: github.com/protoLabsAI/protoMaker

### Podcast pitch (the on-air opener)

> "We're an indie studio building AI-agent experiments on infrastructure we own end-to-end. Six layers, all open source. The patterns are how we work; the work is what we ship."

Variants by audience:
- Productivity / PM audience → lead with the dark factory and the substrate stack.
- AI-research audience → lead with the deterministic worlds substrate and antagonistic review.
- Indie-dev audience → lead with PilotProtocol / MythXEngine and how the substrates make them possible.

The bet doesn't change; the *entry point* into the bet does.

---

## 8. What this doc isn't

- It isn't a style guide — see `voice-playbook.md`.
- It isn't the brand commitments — see `foundation.md` §§2–10.
- It isn't a content schedule — see `docs/explanation/content-strategy.md`.
- It isn't a portfolio reference — see `docs/explanation/portfolio.md`.
- It isn't a sales pitch — but as of v5.0 there *is* something to sell (open core, paid edges: hosted/premium features, paid courses, the experiences). The narrative still leads with the bet, not the pitch; the pitch lives on the paid surfaces.

This doc is the **narrative architecture** — the through-line, the cast, the opposition, the arc, the community, the opening moves. It feeds every other piece of writing without being any of them.

---

## Decision ledger

Append-only record of decisions about this doc. Don't rewrite history; add new entries below.

### 2026-05-20 — D1. Through-line locked
Locked: *"Most AI work runs on someone else's stack. We went the other way — six layers, all open, growing a community of practitioners doing the same."*

Candidates considered and dropped:
- *"One person, a homelab, a fleet of agents, no permission asked."* — P6 violation; founder-thirst even when humble.
- *"Vertical integration is back."* — Correct but incomplete; didn't carry the open-source + community move.
- *"Owned-stack AI is the new shape."* — Too close to vague trend framing without the community part.

The locked version names the opposition (someone else's stack), the move (six layers, all open), and the multiplier (community).

### 2026-05-20 — D2. Founder framing dropped
"One person" framing as a story hook is out. The story centers the work + the community, not the founder count. Numbers (4000+ commits, $8.56/feature, etc.) stay as evidence; operator-count as headline goes.

Enforces north-star P6 (de-center the founder) at the narrative level, not just the sentence level.

### 2026-05-20 — D3. Operator-I vs founder-I
First-person `I` is allowed in operator-I mode (describes the work) and banned in founder-I mode (describes the founder). Codified in §3 of this doc and reinforced as a content-strategy filter.

### 2026-05-20 — D4. Audience filter gets an inclusion-positive companion
§3 of this doc adds "who we're building with" — forkers, contributors, audience-as-peers — as the positive sister statement to `foundation.md` §3's audience filter. The filter still applies; the inclusion statement makes the membership visible.

### 2026-05-20 — D5. Architectural pivot noted: Payload CMS + TypeScript consolidation
The studio's marketing site / blog will be a self-hosted **Payload CMS** app, deployed via `homelab-iac`. The Python libs in this repo (`voice-core`, `voice-server`, `notes-server`, `corpus-core`, `studio-brand-mcp`) will be **converted to TypeScript** and consolidated with Payload and `protoMaker` — removing the Python island in the studio.

Full decision + scope + tradeoffs + implementation order in [`docs/decisions/0001-payload-cms-and-ts-consolidation.md`](../decisions/0001-payload-cms-and-ts-consolidation.md). This entry exists in the story ledger because the pivot changes *which substrate ships the brand* — the brand substrate moves from a Python stack to a TypeScript+Payload stack, and the *content* of the bet stays the same.

### 2026-05-20 — D6. Pivot accelerated: Python ditched now; this repo IS the marketing hub
Per Josh: "build in payload, ditch python now. pull voice and whatever else is needed as spec into payload and we build from there. this becomes our marketing hub."

What changed from D5:
- No graceful migration window. **Hard cutover.** Python packages moved to `legacy/` in the same session; `apps/payload/` scaffolded; pnpm workspace replaces uv workspace at the root.
- `studio-brand` is now **the marketing hub**, not just the brand-strategy repo. Payload IS the studio's marketing site + blog + content pipeline; everything funnels through here.
- The content pipeline (idea → outline → draft → cuts → publication) is built **in Payload**, not as a separate Python layer. Pipeline collections are Phase 5 of the revised implementation order in ADR 0001.

### 2026-05-20 — D7. Output is the prime objective
The repo's purpose tightens: **output content.** Brand foundation, voice tooling, portfolio docs, story doc — all of these serve the pipeline that ships content. The pipeline owns idea → outline → blogpost + marketing + voice end-to-end.

### 2026-05-21 — D8. The shape of success

Locked an explicit trajectory framing in §5: **personal experiment → community forms around the work → satellites take on their own gravity → validation moments arrive (foundation, acquisition, hand-off, or none).**

Validation outcomes are observable signals that the work is real, not targets to optimize for. They sit comfortably with P8 (open core, paid edges) — the open core stays free to fork; revenue comes from the edges on top.

This is one of many reference patterns in the AI-tooling space; we're not picking a winner, we're pointing at a shape. The studio's job is to ship an open core the community can stand around and fork without paying — and to sell the edges on top (hosted/premium, teaching, experiences) to fund the work. The rest follows or doesn't.

§5 also captures four operational gaps this trajectory implies: a visible community surface from the marketing site, a reliable cadence, a derivative-work spotlight, and an explicit gesture at what we're building toward. They're flagged so the work that closes them is recognizable when it lands.

Retroactive absorption strategy locked: **option (b) — staggered backdates.** Historical content gets dates roughly aligned to when it was written, spaced out evenly across the calendar. Transparency markers (small "originally written YYYY-MM-DD" footers) appear where the published date doesn't match the written date. Drip-feed mixes historical content between new pieces so there's never a 7-day gap on any priority channel.

### 2026-05-25 — D9. Domain model locked: Tools · Experiments · Sites · Products · Internal

The "six substrates" framing is **retired.** The studio's surface area now sorts into five domains, defined by intent rather than by layer:

- **Tools** — patterns people can follow, **bespoke to us.** The dark-factory machinery (protoMaker, protoCLI [carries protoSDK], protoAgent, protoWorkstacean, protoBanana, release-tools, pwnDeck). Built to be reused; the shape transfers.
- **Experiments** — patterns people can follow, **not products.** What we build with the tools (protoLab, mythxengine-sdk, PilotProtocol3d, escape-from-qud, ORBIS, protoVoice, rabbit-hole). Built to learn; the pattern transfers, the thing doesn't.
- **Sites** — funnels + marketing surfaces (wip). `protolabs.studio`, blog, social.
- **Products** — things to bring to market. **Empty.** First experiment→product graduation is unscoped.
- **Internal** — not public-facing. homelab-iac, protoContent (this repo), avaLab.

Why it matters for the story: "Tools vs Experiments" makes the P7 patterns-over-products commitment legible. Both are patterns to study and steal — the split tells a forker *why* each exists (reuse the tool, learn from the experiment), and reserves "Product" for the rare thing we actually take to market. It also kills the "substrate" jargon that read as a system pretending to have architecture (cf. the customer-facing copy strip).

Reshapes recorded with the lock:
- **This repo: `studio-brand` → `contentMachine` → `protoContent`** (the content machine; went private with the rename). The earlier separate `protoContent` repo (the sandboxed nanobot content agent) was renamed away to free the name. So `protoContent` now = this Payload/marketing/content-pipeline repo, not the old engine.
- `protoSDK` is a package **inside protoCLI**, not a standalone repo.

INTERNAL-ONLY (not public story): the studio is built for two dark factories (only the first active today) — Josh's primary + **Matt's Dark Factory** (own protoMaker/protoCLI/protoAgent instance, own experiments like tidyBot). Public brand stays at the "one person and a fleet of agents" framing; it does not name the operator split. Full map in `docs/explanation/portfolio.md`.

### 2026-06-03 — D10. Monetization flipped: open core + paid edges; gates open

**Operator decision (Josh).** The studio now monetizes. This overturns D8's P8-reconciliation and the v3.9 "money is voluntary, never gated" lock. The canonical change lives in `foundation.md` v5.0 (P7, P8, V9, §3, §11); this entry records the *narrative* consequence.

What changed:
- **Open core, paid edges.** The open patterns/substrates stay MIT-licensed and forkable — the core is never paywalled, "all open" survives in the through-line. Revenue now comes from the edges: licensed/gated premium features, a hosted/managed version, **paid educational products** (build-your-own-system courses), and the productized experiences. PWYW + donations stay *alongside* the paid paths.
- **Gates open (§3).** The exclusion filter ("done hand-holding," "not the AI-curious") is retired as a wall. Two audiences now: free practitioner surfaces in peer-voice; paid learner surfaces in teaching-voice. The newcomer the brand used to turn away is now the buyer the paid teaching is built for.

The risk being accepted, recorded so it's a chosen bet not an oversight: **v4's §3 explicitly warned that re-tuning content for buyers could alienate the credibility audience that the whole brand runs on.** v5 accepts that risk and bets that two cleanly-separated registers hold the line — *contingent on the free practitioner surfaces staying exactly as sharp as they were.* If teaching-voice ever bleeds into the practitioner surfaces, this bet fails. That's the watch item.

Downstream still open (flagged, not yet done): re-seed Payload (spec bodies changed); surface-scope the lexicon's `explainer-preface`/hand-holding bans (free vs paid); add paid-surface voice surfaces (`course-lesson`, `sales-page`) when those surfaces ship; the "Products" domain now has a live first graduation (ORBIS) so D9's "Products — Empty" is stale.
