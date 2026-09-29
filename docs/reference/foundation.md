# protoLabs.studio — Brand Foundation

> The source-of-truth document for who **protoLabs.studio** is, who we serve, how we sound, and what we stand for. Every downstream content decision, agent prompt, and asset should be traceable back to this. Quotes and signals cited from `source-signals.md`.

**Status legend:** `[draft]` = best inference, edit freely · `[needs input]` = blocking question · `[locked]` = decided, change with intent.

---

## 0. The wordmark

- **protoLabs.studio** `[locked]`
- Lowercase `p`, capital `L`, lowercase `.studio` — the dot is part of the wordmark, not punctuation.
- Never: `Protolabs`, `ProtoLabs Studio`, `protolabs.studio`, `Protolabs.Studio`.
- Short form: **protoLabs** acceptable in second reference. Full `.studio` at first mention and in any standalone reference (logos, signoffs, social handles).
- Possessive: `protoLabs.studio's` — yes, the dot stays.

### Domain split `[locked]`

- **`protolabs.studio`** — public brand domain. Website, social bios, email. **All marketing surfaces point here.**
- **`proto-labs.ai`** — the **services TLD** for the homelab. Real TLS certs, Cloudflare DNS, Tailscale-protected write paths but routable. Live services: `api.proto-labs.ai` (LiteLLM gateway — the canonical inference API), `chat.proto-labs.ai` (Open WebUI), `langfuse.proto-labs.ai`, `voice.proto-labs.ai` (protoVoice), `secrets.proto-labs.ai` (Infisical). Practitioners poking at the stack will see the subdomains; we just don't lead with them in marketing copy. **Never substitute one TLD for the other.**
- **`protoLabsAI`** — GitHub org slug. Repos live here.

> `[needs input]` Logo lockup to reference?

---

## 1. Tagline

> **We build systems that build themselves.** `[locked — pending wordsmith pass]`

Lands the autonomous + self-improving angle without saying "AI." Recursive structure mirrors the work. Works as a literal description of protoMaker, MythXEngine, PilotProtocol — every flagship project is something that *generates more of itself*.

**Use:** signoff line on marketing surfaces, homepage hero, social bios, video outros.
**Don't use:** as a tagline-of-the-week. This is the line. If we change it, we change it everywhere.

`[needs input]` Confirm phrasing — "We build systems that build themselves" vs. "we build systems that build themselves" (sentence case) vs. variants.

---

## 2. Purpose `[locked]`

**Why protoLabs.studio exists.**

> protoLabs.studio is a small build studio for novel, fun, and weird applications of LLM agents — games, simulators, tournaments. We open-source the dev tools that fall out, publish the breakdowns, and grow a community of non-douche people who like technology. Monetization comes later, aimed at new users entering the space — never funded by inflating the early work.

The purpose has three legs:

1. **Build the experiments.** Games and agent-driven novelties — PilotProtocol, MythXEngine, the survival game, the tournaments. The work that walks out the front door.
2. **Run the dark factory.** **protoMaker** is the dark factory — a fleet of agents running autonomously to ship the experiments above. It is a **byproduct + production line**, not a product. We open-source it (and `release-tools`, etc.) as **a pattern**, not as a product — our audience builds its own productivity tools; we share the working demonstration. See north-star P7.
3. **Educate, in public.** YouTube breakdowns, code, replay viewers, design docs — show the work.

The dark-factory framing matters: when people see the experiments, the natural question is "how did one person ship that?" The answer is protoMaker. We let the work pull the curtain back instead of leading with the toolkit.

---

## 3. Audience `[v5 — gates open]`

> **Changed in v5.0.** The §3 filter was the load-bearing exclusion for v3.7–v4.3 — "people ready for where we are at; we are done hand-holding." v5 **opens the gates.** We now serve two audiences with two registers, because the monetization model (P8, open-core) now includes paid teaching that walks newcomers through building the system. The practitioner audience still gets peer-voice; the learner audience gets teaching-voice. Neither dilutes the other because they live on different surfaces. The historical filter is preserved below as the *free-practitioner-surface* register, not a wall at the door.

We serve **two audiences, segmented by surface — not turned away at the door.**

### Audience A — practitioners (free surfaces: README, breakdowns, release notes, social)

People already operating where we operate. The register here is unchanged from v4: peer-to-peer, assume competence (V9), no walkthroughs. The three old tests now describe *who this register is for*, not who we exclude from the studio:

- **If you don't need context or tokens explained — this register is for you.** You already understand the substrate.
- **If the quickstart, example code, and docs are enough — this register is for you.** You read code and docs as the primary interface.
- **If you read the experience via CLI output and raw data — this register is for you.** No UI required to see what's there.

### Audience B — learners (paid surfaces: courses, build-your-own-system guides, the hosted product)

People entering the agent space who want to be walked through building what we built. **This is the monetized audience, and serving them is now a product, not a brand violation.** The teaching register explains terms, shows the basics, and holds hands on purpose — because that's the thing being sold (P8, open-core). V9 does **not** apply here; explanation *is* the product on these surfaces.

The discipline that replaces the old wall: **know which surface you're on.** Never blur teaching-voice into the practitioner surfaces (it reads as condescension to peers), and never write peer-gatekeeping into the learner surfaces (it kills the thing they paid for). Two registers, cleanly separated.

### Open-source carve-out

The filter applies to **who we make brand and content for** — the README hero, the breakdown video, the blog post, the docs. **The open-source code itself has no audience filter.** Anyone can fork `protoMaker` or `studio-brand`. The understanding around forks:

- We document **the pattern**, not your specific use case. If you want it to do something different, you bring your own hacking.
- The quickstart + example code + docs is the entire onramp. If that isn't enough, this isn't your tool yet.
- We don't take feature requests from people who haven't worked through the docs first.

### The content audience — today

Two audiences in sequence. This one is first.

**Practitioners already operating in the LLM-agent space.** Specifically:

- **Builders shipping LLM-agent work** — they recognize the dark-factory bottleneck because they're hitting it.
- **Operators running their own agent loops or dev systems** — they read `voice-server`'s endpoints and immediately get what's interesting about spec-driven voice, no walkthrough needed.
- **People forming opinions in public** in the AI/agent space — already deep, not surveying.

We earn their trust by being a peer with taste. Not by being patient with where they're not yet.

### The credibility engine — the risk we're accepting

The v4 brand argued credibility flows one way: practitioner content makes us credible → credibility pulls in newcomers → newcomers buy, but *we never re-tune content for the buyer* because that would alienate the audience that earned the credibility. **v5 deliberately accepts that risk.** We now do re-tune — on the paid learner surfaces. The bet is that two cleanly-separated registers (free peer-voice vs paid teaching-voice) let us sell to learners without the practitioner audience reading it as a sell-out, *as long as the free practitioner surfaces stay exactly as sharp as they were.* If the teaching-voice ever bleeds into the practitioner surfaces, this bet fails — that's the thing to watch.

### Who we're still not for

- **The decision-maker** evaluating AI through demo reels instead of repos.
- **Non-technical buyers** shopping for "an AI assistant" with no intent to build.
- **Enterprises** requiring procurement cycles.
- Anyone responsive to "supercharged," "revolutionary," or countdown timers.
- The Peter Steinberger marketing aesthetic. Explicitly.

(Note what left this list in v5: the AI-curious developer and the technical hobbyist wanting to learn the basics. They moved from "never our audience" to **Audience B — the people the paid teaching is built for.**)

---

## 4. Positioning `[locked]`

### Category

> **An indie studio running experiments in the open — and sharing the patterns that build them.**

This is the line (matches the marketing-site hero). Existing category (indie studio); the angle is running the work in public and open-sourcing the patterns that fall out. We're not coining a new category — we're a great citizen in one that already exists, with our own angle. (Supersedes the v3 "AI-native indie studio with an open-source habit" framing — see changelog v4.1.)

### One-liner

> **protoLabs.studio is a build studio for AI-agent experiments.** We ship games, simulators, and the open-source patterns that build them. Watch the work in public.

We ship **experiences as products** and **infrastructure as patterns** — never the other way around (north-star P7).

### What we are
- A **studio** — one operator and a fleet of agents, real taste, a portfolio of weird things.
- A **build-deploy-engage-repeat** operation — release first, monetize later, audience-funded eventually.
- A producer of **experiments + breakdowns + open-source patterns**, in that bundle.

### What we are not
- Not a SaaS platform.
- Not a model lab — we orchestrate frontier models, we don't train them.
- Not a "founder content" account that pretends shipping screenshots are insights.
- Not an IDE extension or a chat-based assistant.

### Closest neighbors (not us, but the company we keep)
- **AI experimentation channels** (Icoso, Sebastian Lague-adjacent) — but we ship products too.
- **Independent dev studios** — but our products are LLM-native, not just "indie games."
- **Open-source agent toolkits** — but we lead with games, not the toolkit.

---

## 5. Personality `[locked]`

Five adjectives describing protoLabs.studio as a person.

1. **Operator** — speaks from running things, not from theory. Specific over general.
2. **Genuine** — never manufactured-excited, never founder-thirst. If we say we like something, we like it.
3. **Dry** — wit lives in understatement. Lowercase starts and "fk" in chat; cleaner-but-still-dry on the site.
4. **Generous** — shows the work, names tradeoffs, open-sources the patterns.
5. **Independent** — runs by its own taste. Not running with the techbro herd, not chasing the hype cycle, not asking permission. **Writes to peers, not down** — won't trade sharpness for reach on the free surfaces; smoothing for newcomers is a paid product, not a refusal (§3, P8). The anti-douche stance from negative to positive — what we *are*, not what we're against.

**Anti-personality (what we are NOT):**
- Hypey, breathless, "game-changing"
- Cute / mascot-driven
- Apologetic, hedging, "just" / "simply" / "maybe"
- Corporate-formal
- Founder-influencer
- Joining-the-techbro-herd

---

## 6. Voice principles

Voice is the **constant** — how every sentence sounds, whatever the surface or register. Tone shifts; voice doesn't. These nine rules govern the writing itself; the brand commitments behind them live in §10.

### V1. Specific over abstract
A number, a name, a repo link, a version. Vague claims are weak — "faster" loses to "median feature-to-merge dropped from 14m to 9m on the reference repo." Always reach for the specific.

### V2. Verbs over adjectives
"Ships," "merges," "verifies," "generates," "fails." Verbs do the work; adjectives are taxed.

### V3. One idea per sentence
Long sentences signal we haven't found the point yet. Short sentences signal confidence.

### V4. Earned jargon only
"Multi-agent orchestration" is earned. "Synergy" is not. If our audience uses the term, we use the term.

### V5. Plain over clever
If the clever phrasing slows comprehension, kill it. Cleverness is a bonus, never the goal.

### V6. The reader is a peer
Never talk down. Never explain what they already know — assume they've shipped before. We write with the reader, not at them.

### V7. Mechanics over feelings
Don't perform emotion — describe the thing. "We're excited to announce" is banned; "excited" is forbidden, "shipped" is required. If the thing is good, the thing being good is the announcement.

### V8. Ground every abstraction
An abstraction stated plainly is still abstract. Ground it — in a worked example, a step-by-step walkthrough, or an analogy that does real explanatory work. A conveyor belt for an automation pipeline earns its place because it makes the idea graspable in one image. The test is V5's test: if the device speeds comprehension, keep it; if it's only a flourish, cut it.

### V9. Assume competence
The reader is operating where we operate — they know what context windows and tokens are, they read CLI output and JSON without UI handholding, they fork code and hack it to do what they need. Don't define terms the audience uses. Don't explain mechanics they already operate. *"For those unfamiliar…," "If you're new to…," "Let's start with the basics," "Imagine you're a developer who…"* — all delete and find a different way in. V9 is the §3 audience filter enforced at sentence level.

---

## 7. Tone spectrum

Same voice, different registers.

| Context              | Register           | Example feel                                                                 |
| -------------------- | ------------------ | ---------------------------------------------------------------------------- |
| Marketing site       | Confident, terse   | "We build systems that build themselves. Watch the work in public."          |
| Long-form / blog     | Operator, generous | "We tried single-agent loops for six months. Here's where they broke."       |
| Docs / reference     | Precise, neutral   | "Returns the feature's Kanban column. Raises `FeatureNotFound` if unknown."  |
| Release notes        | Dry, factual       | "Fixed: agents no longer open PRs against deleted branches."                 |
| YouTube breakdowns   | Curious, explainer | "Here's a thing I built. Here's why it's interesting. Here's where it breaks." |
| Social (X, LinkedIn) | Operator, dry      | One specific claim + one image or repo link. No threads-of-platitudes.       |
| Discord / community  | Peer, casual       | First-name energy. Direct answers. No moderator voice.                       |
| Support / failure    | Honest, owning     | "That's on us. Here's what happened and what we changed."                    |

---

## 8. Lexicon

### Use
- **build** / **ship** / **merge** / **verify** — verbs that mean something
- **agent**, **fleet**, **board**, **workflow**, **handoff**, **skill**
- **autonomous** — used when it's true, not as a brand prefix
- **studio**, **experiment**, **breakdown**, **replay**
- **pattern** — what our infrastructure ships as (study-and-steal demonstration; see P7)
- **byproduct** — descriptive: how the infrastructure came to exist (side effect of building experiences). "Pattern" is the strategic framing, "byproduct" is the descriptive one — both are valid in context.
- **open source** (two words, no hyphen)

### Avoid
- "AI-powered," "AI-driven," "AI-first" — empty signal
- "Revolutionary," "game-changing," "next-gen," "cutting-edge," "state-of-the-art"
- "Just," "simply," "easily" — these lie about effort
- "Synergy," "leverage" (verb), "unlock," "supercharge," "10x"
- Emoji as decoration (community Discord context excepted, and even there: sparingly)
- "We're excited to announce…" — start with the thing
- "Founder-led," "the future of X," "transforming Y"
- Countdown timers, fake scarcity, FOMO drops
- "For those unfamiliar…," "If you're new to…," "Let's start with the basics" — V9 violations on the free surfaces (these belong on the paid learner surfaces)
- "Before we dive in," "A quick primer on," "Imagine you're a developer who…" — same family

### Spelling & style
- Oxford comma: **yes**
- Title case for product names (`protoMaker`, `PilotProtocol`, `MythXEngine`); sentence case for headlines.
- Repo-style names stay lowercase, hyphenated (`release-tools`, `studio-brand`).
- Numbers: spell out one through nine, numerals for 10+. Exceptions for version numbers and metrics.
- Em dash: `—` (no spaces around it). We use them; they're part of the voice.
- The wordmark `protoLabs.studio` is *always* styled that way, even at the start of a sentence.

> The mechanical rules in this section are also machine-readable in `specs/voice/style.json` (new `style-rule` schema), so the voice tooling composes them into every system prompt. Brand, product, and persona naming lives in `specs/voice/lexicon.json`.

---

## 9. Voice in action

Short before/after snippets.

**Off-voice (marketing):**
> 🚀 We're excited to announce protoLabs.studio — a revolutionary AI-powered platform that's transforming how teams build software!

**On-voice (marketing):**
> protoLabs.studio. We build systems that build themselves. Agents that ship games. Games that get refined by agents. The open-source tools fall out along the way.

---

**Off-voice (docs):**
> Simply install the package and you'll be up and running in minutes!

**On-voice (docs):**
> First run scans the repo, reports any missing prerequisites, and exits without writing changes. Re-run with `--apply` once the prerequisites are met.

---

**Off-voice (release notes):**
> 🎉 Exciting news! We've supercharged the orchestrator with cutting-edge improvements!

**On-voice (release notes):**
> Orchestrator now batches agent handoffs. Median feature-to-merge time dropped from 14m to 9m on the reference repo. Known issue: monorepos with submodules still fail on first init.

---

**Off-voice (YouTube intro):**
> Hey guys, what's up, welcome back to the channel, today we're going to be talking about an AMAZING new AI tool that will absolutely BLOW YOUR MIND...

**On-voice (YouTube intro):**
> I made a thing where AI agents fight each other on a hex grid. Here's how it works, here's where it broke twice, here's the code.

---

## 10. North-star principles

Brand commitments — not writing rules. Where the voice principles (§6) govern how a sentence sounds, these govern what protoLabs.studio does and doesn't do. Non-negotiable: if a piece of content violates one of these, kill it.

1. **Show the work.** Open source what we can. Document what we can't. Breakdowns over reveals.
2. **Honesty about limits is a feature.** Where it breaks, what it can't do — say it first. "Where it breaks" goes in the README, not the bug tracker; limitations stated up front make the working parts more believable.
3. **No race to the bottom.** No FOMO, no countdowns, no manufactured hype, no founder-thirst posts.
4. **The wordmark is sacred.** `protoLabs.studio` — never deformed for design convenience.
5. **Byproducts are gifts.** When we open-source a tool, the README assumes the reader is smart and busy.
6. **De-center the founder.** The brand foregrounds the work, the team, and the community — not founder mythology. "I" voice fits operator-tone breakdowns; founder-influencer narratives ("Three years deep in agentic AI, 10x'd my workflow…") do not.
7. **Patterns over products (open core).** Two kinds of output: **experiences** (games, simulators) ship as products to be consumed; **infrastructure** (protoMaker, voice-as-code, the dark factory) ships as **open patterns** to be studied, forked, and stolen — MIT-licensed, free to hack. The open core stays open. *On top of* it we also build paid layers — a hosted/managed version, premium features, and guided teaching (courses that walk newcomers through building the system). The free pattern and the paid on-ramp coexist: forkers get the working demonstration with no roadmap owed to them; buyers get convenience, support, and the guided build. Roadmaps and support are part of the *paid* layer, not a debt to free forks. (Revised in v5 — "no smoothing for newcomers" is retired; smoothing for newcomers is now a product, governed by P8.)
8. **Open core, paid edges.** The core stays open — patterns and substrates ship MIT-licensed and forkable (P1, P7); **you can always fork the substrate, the core is never paywalled.** Revenue comes from the *edges* built on top: gated/licensed premium features, a hosted or managed version, paid educational products (build-your-own-system courses, deep guides), and the productized experiences (games). **Pay-what-you-want and donations stay available alongside** the paid paths, for those who'd rather support voluntarily — and they still double as interest gauges. Professional services (consulting, contract work, paid speaking) remain a separate channel. What we still refuse: paywalling the open core itself, and *compulsion* mechanics — dark-pattern upsells, manufactured scarcity, FOMO countdowns. Honest paid tiers: in. Manipulation: out. (Supersedes the v3.9 "money is voluntary, never gated" lock — see changelog v5.0.)

---

## 11. Operating guidelines

Hard constraints that shape what we ship and how. Lock-in rate is high — these are decisions we've made because we want momentum, not paralysis.

### Production
- **No in-house 3D animation.** `[locked]` Voxels reserved for one specific case (physics game). Otherwise, no.
- **2D pixel art is the default visual register** for games and game-like experiments.
- **Stack lightness > production fidelity.** If a heavier tool would look slightly nicer but slows us 2×, skip it.
- **Educational content > production polish.** Icoso-style breakdowns, not Beeple-grade renders.

### Release & community
- **Build → deploy → engage → repeat.** Cadence matters more than launch theatrics.
- **Open-source the patterns.** Infrastructure we use to build the experiments gets published with real READMEs — as patterns to study and steal (see P7), not products to be used.
- **Front-load content; drip-feed releases.** Bank a backlog, ship steadily.

### Monetization `[v5 — open core]`
protoLabs.studio runs an **open-core** model (see P8). The open patterns and substrates stay free to fork; revenue comes from the paid layers built on top.

- **The open core is never paywalled.** Anyone can fork the substrate and run it themselves. That's the floor and it doesn't move.
- **Paid layers are in:** licensed/gated premium features, a hosted or managed version, paid educational products (build-your-own-system courses, deep guides), and the productized experiences (games).
- **Pay-what-you-want + donations stay** as a voluntary path alongside the paid ones, and still double as **interest gauges**.
- **Compulsion mechanics stay out.** Dark-pattern upsells, manufactured scarcity, FOMO countdowns, scarcity-theater waitlists. (Waitlists because we genuinely can't admit everyone yet are fine; engineered scarcity is not.) Honest paid tiers are in; manipulation is out.
- **Professional services** (consulting, contract work, paid speaking) remain a separate channel.

### What we reject `[updated v5]`
When new strategies or content ideas surface, we test them against the locked brand (§§2–10) before anything else. The following classes of idea are **explicit rejections** — don't re-litigate without flagging a foundation change first.

- **Compulsion / dark-pattern monetization.** Manufactured scarcity, FOMO countdowns, dark-pattern upsells, scarcity-theater waitlists (see P8). *Note: honest paid tiers, licenses, and gated premium/hosted features are no longer rejected — they're the v5 open-core model. What stays rejected is manipulation, not payment.*
- **Sponsored content.** Paid product placement in breakdowns or videos. The credibility we earn isn't for rent.
- **Hand-holding on the free practitioner surfaces.** Intro-to padding, "what's a token?" explainers, and walkthroughs **do not belong on the peer-facing surfaces** (README, breakdowns, social) — there they're still a V9 violation. On the *paid learner surfaces* (courses, guides), teaching the basics is the product, not a violation. The rejection is now surface-scoped, not absolute (see §3, P8).
- **Founder-thirst content.** Selfies, "my AI journey," "I built a fleet of agents in a weekend" reels (see P6).
- **Algorithm chasing.** SEO-first content, listicles tuned to search, trending-topic chasing, hot-take arbitrage (see P3).
- **Influencer-loop tactics.** Follow-for-follow, drama-bait, ragebait, parasocial cultivation.
- **Mascots and personas in brand.** Internal agent personas stay internal (see `products.md`).

If a proposal doesn't appear in this list but doesn't clearly fit the locked brand, default to **no**. The brand is locked enough that the next decision pass is closing open questions (§14), not adding new strategies on top.

### Reference shelf
- `[reference]` Icoso — *I Made an Evolution Simulator* — model for what a "breakdown" video feels like.
- `[reference]` Nate B Jones — *The 5 Levels of AI Coding* — model for how to land a thesis in a video.

---

## 12. Products

See `products.md` for the running inventory of experiments, dev tools, and their naming conventions.

Cross-references commonly needed in content:
- **protoMaker** — public name for our autonomous-engineering engine. Use this in marketing, docs, content, social, READMEs.
- **Automaker** — internal codename for the same thing. Lives in code only (`@protolabsai/*` packages, `.automaker/` directories, internal docs). **Never appears externally.**
- **PilotProtocol**, **MythXEngine**, **AGI-4X**, **release-tools**, **rabbit-hole** — public-facing experiments and tools.

> Agent personas (Quinn, AVA, Jon, Cindi, etc.) live inside the engine internals but are explicitly **out of scope** for this brand overhaul. Don't lead with them in external content.

---

## 13. Visual identity

**Source of truth:** [`docs/reference/visual-identity.md`](visual-identity.md) for the rules; [`@protolabsai/design`](../../packages/design-system/) (`packages/design-system/src/tokens.js`) for the exact token **values** every site consumes (CSS vars + Tailwind preset + assets). This section is the summary.

### North stars
**Linear** for restraint, **Vercel** for clean monochrome + Geist typography, **shadcn/ui** for the token discipline. Competence through restraint. The content is the hero, not the chrome.

### Typography `[locked]`
- **Geist Sans** — body, UI, headings.
- **Geist Mono** — code, accents, metric tags.
- Base size **14px**. Tools-grade density.
- Weights: 400 body, 500 labels/nav, 600 headings.

### Color philosophy `[locked]`
**One accent, maximum restraint.** Everything else is gray.

- **Color space:** OKLCH for tokens; hex for the brand palette (since the deployed logos and the marketing site speak hex).
- **Brand accent:** **lavender `#9b87f2`** (≈ `oklch(0.70 0.158 290)`), with **indigo `#6366f1`** as the second anchor. The accent is the icon background, the tagline gradient, brand moments. Not button fills: primary buttons ship as a strong border (brand restraint), the lavender stays reserved. *Lineage: the brand shipped a saturated violet `#7c3aed` (v4.2) — itself a correction of an even earlier Linear-style indigo `#5E6AD2` (hue 265, a UI-system token from the legacy automaker philosophy). v4.3 lifts the accent from that dark violet to lavender, keeping indigo as the gradient end. The SVG marks are recolored; the raster PNGs still bake `#7c3aed` pending regeneration. See [reference/visual-identity.md](visual-identity.md) for the full color set including the gradient (`#9b87f2 → #818cf8 → #6366f1`) and the lavender glow.*
- **Neutrals:** chroma 0.005–0.01 — a subtle cool undertone, never visibly tinted.
- **Ground:** `#0a0a0c`. Foreground: `#ededed` (never pure white — eye strain).
- **Status colors** (low chroma, 0.12–0.16 — never neon):
  - Success — hue 145
  - Warning — hue 75
  - Error — hue 25
  - Info — hue 230

### Surface hierarchy (Studio Dark) `[locked]`
Dark mode first. Light mode is a fully-designed alternative, not an afterthought.

| Surface    | Lightness | Purpose                             |
| ---------- | --------- | ----------------------------------- |
| Background | 0.13      | Canvas — warm charcoal, not black   |
| Sidebar    | 0.11      | Recessed, solid — no glass morphism |
| Card       | 0.16      | Slight lift above background        |
| Popover    | 0.19      | Floating, clear separation          |
| Input      | 0.14      | Inset, slightly darker than card    |
| Muted      | 0.20      | Subtle backgrounds, badges          |

Primary foreground is `oklch(0.93 0 0)`, never pure white (eye strain).

### Geometry `[locked]`
- **Border radius:** 4px base (`--radius: 4px`). Reads as "engineered." Never 0 (harsh); 12px only as `--pl-radius-xl` on large overlays, nothing above except the pill — see the [radius scale](visual-identity.md#border-radius).
- **Spacing:** 4px grid with half-steps — 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 48 — see the [spacing scale](visual-identity.md#spacing).
- **Borders:** 1px solid, low contrast (`oklch(0.22 0.005 260)`). Borders for structure; shadows reserved for popovers, command palette, toasts.
- **Density target:** compact — rows 32–36px, card padding 12–16px. We build tools for power users.

### Motion `[locked]`
- Hover: 150ms ease
- Page/dropdown: 200ms ease
- Theme switch: 400ms ease
- **No bounce, no spring, no overshoot.** Professional tools don't bounce.
- `prefers-reduced-motion: reduce` disables non-essential animation.

### What we do NOT do
- No gradients on UI surfaces (gradients reserved for brand moments — logo, landing-page hero).
- No glass morphism.
- No high-chroma neutrals — gray means gray.
- No decorative shadows on flat content.
- No rounded-full on rectangles (pills are for badges/avatars only).
- No color for color's sake — every non-gray pixel must communicate meaning.

### Brand hooks (greenfield, not locked)
The dot in `.studio` is the design opportunity — a recurring single accent dot (status indicator, cursor, separator). 2D pixel-art from the games can bleed into brand surfaces *if it stays operator-dry, not cute*.

> `[needs input]` Logo design, hero illustration approach, social-card template. The token system is locked; the brand mark on top of it is greenfield.

### Reference quote
From the design philosophy doc, worth keeping as a north-star principle for visual decisions:
> **"When in doubt, make it grayer and smaller."**

---

## 14. Open questions

Living list. As things get answered, move the answer into the relevant section and delete from here.

- [x] ~~Logo / wordmark design (§0, §13)~~ — **resolved 2026-05-20.** Pulled the deployed assets from `~/dev/automaker/apps/ui/public/` into `docs/assets/brand/`. Full reference at [`docs/reference/visual-identity.md`](visual-identity.md). Brand color is `#7c3aed`, not the Linear-style `#5E6AD2` an earlier draft had documented.
- [x] ~~Tagline capitalization (§1)~~ — **resolved 2026-05-20.** Title-leading: *We build systems that build themselves.* Period at the end. Added as a style rule (`tagline-casing` in `specs/voice/style.json`) so the voice tooling auto-enforces it.
- [ ] Tournament / benchmark series — branded recurring property or episodic content? Parked until at least 3 tournaments have shipped — defer the brand decision until there's enough to brand.

---

## Rebrand notes (what's changing from the legacy brand bible)

For traceability. The previous brand source-of-truth at `~/dev/automaker/docs/internal/protolabs/brand.md` is now legacy reference; studio-brand supersedes it. Key shifts:

| Old framing                                                                                  | New framing                                                                              |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| "protoLabs is the AI-native development agency" — agency + tool + methodology rolled into one | **protoLabs.studio** — a build studio for AI-agent experiments; dev tools are byproducts |
| "intelligent product engine" as the category                                                 | indie studio with an open-source habit                                                   |
| Twitter/X primary, YouTube secondary                                                         | YouTube experiment breakdowns lead; Twitter is distribution, not creation                |
| Founder-positioning central ("Three years deep in agentic AI, 10x'd workflow…")              | **De-centered** (locked, §10 P6). The brand foregrounds work + team + community over founder mythology |
| Persona roster (Cindi, Jon, AVA) named at the brand level                                    | Personas are internal protoMaker concerns; brand stays persona-free                      |
| `protoMaker` was repo-slug-only ("lineage, never a product name")                            | **`protoMaker` is the public name** for the engine; `Automaker` is internal-only codename |
| `protoLabs` (no dot) as primary mark                                                         | **`protoLabs.studio`** — the dot is part of the wordmark                                 |
| No tagline                                                                                   | **"We build systems that build themselves."**                                            |

What we kept:
- Voice direction (technical, direct, pragmatic, authentic, opinionated)
- Open-source-first revenue philosophy
- MIT license
- Visual identity system (Linear+Vercel+shadcn inspirations, OKLCH, Geist, hue 265)
- "Show the work" as a north-star principle

---

## Changelog

- **2026-06-03** — v5.0. **Monetization model flipped: open core + paid edges, gates open.** Supersedes the v3.9 "money is voluntary, never gated" lock. Operator decision (Josh): the studio now monetizes. **P8 reframed** from *Money is voluntary* → **Open core, paid edges** — the open patterns/substrates stay MIT-licensed and forkable (the core is never paywalled), but revenue now comes from the edges: licensed/gated premium features, a hosted/managed version, paid educational products (build-your-own-system courses), and the productized experiences. PWYW + donations stay *alongside* the paid paths (mixed model, not replaced). **§3 Audience opens the gates** — the v3.7 exclusion filter ("done hand-holding," "not the AI-curious") is retired as a wall and reframed as the *register for the free practitioner surfaces*; a second audience (learners) is now served by paid teaching-voice surfaces. **P7 revised** — "no smoothing for newcomers" retired; smoothing is now a paid product. **V9 scoped** — "assume competence" now applies to practitioner surfaces only; explanation is the product on the paid learner surfaces. **§11 Monetization + What-we-reject rewritten** — the line moved from "no paid anything" to "no *compulsion/manipulation*"; honest paid tiers/licenses/gated premium features are in, dark patterns stay out. **Risk recorded:** v4's §3 explicitly warned that re-tuning content for buyers could alienate the credibility audience; v5 accepts that risk, betting that two cleanly-separated registers hold the line — contingent on the free practitioner surfaces staying exactly as sharp. *Follow-ups: re-run `pnpm seed` (P7/P8/V9 spec bodies changed); lexicon `explainer-preface`/`hand-holding` bans need surface-scoping (free vs paid); add paid-surface voice surfaces (course-lesson, sales-page) when those surfaces ship; rebuild VitePress `dist/`.*
- **2026-05-31** — v4.3. **Brand accent shifts to lavender.** The accent lifts from the saturated violet `#7c3aed` to lavender `#9b87f2` (≈ `oklch(0.70 0.158 290)`); indigo `#6366f1` stays as the second anchor / gradient end. Renamed the design tokens to match the brand truth: `brand.violet`/`violetLight` → `brand.lavender`/`lavenderLight` (CSS vars `--pl-color-brand-violet*` → `--pl-color-brand-lavender*`) — a **breaking change** for downstream consumers of `@protolabsai/design`. Brand gradient now `#9b87f2 → #818cf8 → #6366f1`; glow halo re-tinted to the lavender. Updated across `src/tokens.js` (source of truth), the Tailwind preset, the VitePress theme, the Payload frontend aliases, the Storybook Foundations story, `visual-identity.md`, and this section. The SVG marks (icon, outline, wordmark, banner, favicon) across all three asset copies were recolored to lavender. *Follow-up: the raster PNGs (neon icon, README banner, 256/512 icons) still bake the legacy violet and need regeneration from source.*
- **2026-05-29** — v4.2. **Design system shipped as code.** New [`@protolabsai/design`](../../packages/design-system/) package (`packages/design-system`) is the machine source of truth for token *values* — one `src/tokens.js` generates the `--pl-*` CSS custom properties + a Tailwind preset + `tokens.json`, and bundles the brand assets. Every site consumes it, so the brand can't drift across surfaces. Reconciled the spec-vs-shipped token drift (shipped won): radius 6px→4px, ground `#09090b`→`#0a0a0c`, foreground `#fafafa`→`#ededed`, primary buttons bordered (not violet fills). §13 + `visual-identity.md` updated to the locked values and now point at the package for exact values (they remain source of truth for the *rules*).
- **2026-05-29** — v4.1. **Positioning + team-size reconciled to reality.** §4 Category updated to match the marketing-site hero: *"An indie studio running experiments in the open — and sharing the patterns that build them."* Supersedes the v3.6 framing *"AI-native indie studio with an open-source habit"* (operator: that line is out of date). Team size corrected throughout — **one operator and a fleet of agents**, not two; the second operator isn't onboarded yet, so the internal multi-operator (two-dark-factory) model is reframed as built-for-but-only-the-first-active. Swept "two people" → "one person" across the org README, voice specs/examples, podcast prep, portfolio, and story; consulting-page + org-README stats refreshed to current GitHub aggregates (6,795 merged PRs, 82 repos, ~14k contributions/yr). Rebrand-notes table + v3.6 entry left as historical record.
- **2026-05-28** — v4.0. **The voice gains its generative half.** The locked voice was defined almost entirely in the negative (what to cut); v4 adds what to *do* and names the AI-writing tells to avoid, grounded in a deep-research pass over primary sources (Science Advances, PNAS, Cell *Patterns*, CHI 2026). New reference doc [`voice-anti-patterns.md`](voice-anti-patterns.md) is the cited catalog. Three new voice principles: **V10 Lead with what we learned** (de-centered knowledge-sharing — the piece is what we figured out, not what the author achieved; reinforces P6), **V11 Vary for meaning, never mechanically** (burstiness from content, not staccato — resolves the "no fragments" prior against legitimate rhythm-variation craft), **V12 No AI tells** (avoid style-words, participial padding, rule-of-three, false antithesis, signposting; optimize for good prose, not for evading detectors). Lexicon gains an `ai-tell` category (delve, intricate, realm, showcasing, underscores, tapestry, boasts, testament, …) flagged as a *living* list that drifts as models coevolve. Style: em-dash rule changed from "use freely" to **cap near the human rate** (~3/1k words; over-frequency is the tell, not presence), plus a `no-ai-tells` pattern-ban. Operator priors held: no staccato, no founder-flex. Total voice principles now 12 (V1–V12); north-stars unchanged (P1–P8); 20 principles total. *Follow-ups: sync the §6 prose enumeration to V10–V12; re-derive surface `off_voice` examples to include AI-tell failures; re-run `pnpm seed`.*
- **2026-05-20** — v3.10. **Tagline casing locked** (§1) — title-leading, period at end. Added as `tagline-casing` style rule in `specs/voice/style.json` (8 style rules now). §14 logo/wordmark item also resolved (assets pulled into `docs/assets/brand/`, full reference at `docs/reference/visual-identity.md`). Tournament-series item refined: parked until ≥3 tournaments have shipped, so we have something to brand by.
- **2026-05-20** — v3.9. **Monetization model locked: pay-what-you-want + donations only.** Microtransactions explicitly out (no roadmap, no maybe). New north-star **P8 Money is voluntary** — audience-facing monetization is opt-in, never gated; PWYW + donations are the only paths; professional services are a separate channel. §11 gains a **Monetization** subsection codifying the method and a **What we reject** subsection codifying the classes of idea that default to "no" without further debate (compulsion monetization, sponsored content, hand-holding, founder-thirst, algorithm-chasing, influencer-loop tactics, mascots). Total principles now 17 (9 voice V1–V9, 8 north-star P1–P8).
- **2026-05-20** — v3.8. **Patterns over products** locked as north-star **P7** (now 7 north-stars: P1–P7). Two kinds of output: experiences (games, simulators) ship as products; infrastructure (protoMaker, voice-as-code, the dark factory) ships as patterns to study and steal, never as products to be used. The audience builds its own productivity tools; we provide the working demonstration. §2 leg 2 and §4 one-liner updated to thread the same framing. Total principles now 16 (9 voice V1–V9, 7 north-star P1–P7).
- **2026-05-20** — v3.7. **Audience filter locked.** §3 now leads with the filter statement: *"people who are ready for where we are at in it"* + three concrete tests (substrate knowledge, code/docs as primary interface, raw-output evaluation). Open-source carve-out explicit — anyone can fork the code; the brand and content are filtered; forks are expected to hack to fit. New voice principle **V9 Assume competence** — sentence-level enforcement of the §3 filter (15 principles now: 9 voice V1–V9, 6 north-star P1–P6). Personality §5 #5 tightened: Independent is now explicitly "doesn't court the unready." Lexicon adds the **explainer-preface** category — bans on "For those unfamiliar…," "If you're new to…," "Let's start with the basics," "Before we dive in," "A quick primer on," "Imagine you're a developer who…"
- **2026-05-20** — v3.6. Brand-identity decision pass — §§2–5 all moved from `[draft]` to `[locked]`. §2 Purpose: protoMaker is the **dark factory + production line** (byproduct, not product); the experiments are what walks out the front door. §3 Audience: split into the *content audience* (deep-in-the-space, today) and the *monetization audience* (new users entering the space, later). §4 Positioning: locked as **"AI-native indie studio with an open-source habit"** — sit in an existing category, don't try to coin a new one. §5 Personality: replaced "Anti-douche" (defined by negation) with **Independent** (the positive form). Open-questions list trimmed accordingly; tagline-capitalization moved into it as the small remaining fork.
- **2026-05-20** — v3.5. Style mechanics and pattern-bans from §8 are now machine-readable in `specs/voice/style.json` (new `style-rule` schema), so the voice tooling composes them into every system prompt. Brand, product, and persona naming added to `specs/voice/lexicon.json`. Added optional `status` to principles/lexicon/surfaces and `register`/`length` to surfaces (audit finding C).
- **2026-05-20** — v3.4. Voice/north-star taxonomy re-sorted (audit finding B). §6 now states the boundary: voice principles govern how a sentence sounds; north-stars (§10) govern brand commitments. Merged four duplicate pairs — old V1+P1 → V1 (Specific over abstract); old V8+P3 → V7 (Mechanics over feelings); old V6+P7 → V6 (The reader is a peer); old V7+P4 → P2 (Honesty about limits, now a north-star). Result: 8 voice (V1–V8), 6 north-star (P1–P6), down from 9+9. North-stars renumbered — de-center-the-founder is now P6 (was P9). Replaced the §9 docs example that used the internal codename `automaker` (audit finding A2).
- **2026-05-20** — v3.3. Added voice principle V9 (Ground every abstraction) to §6, derived from the pre-rebrand essay craft documented in `docs/brand/voice-lineage.md`. Archived the three pre-rebrand Substack essays in `docs/brand/reference/`.
- **2026-05-19** — v3.2. Founder-positioning question resolved: **de-centered** (added as north-star principle §10 P9). Engine rebrand locked: **protoMaker** is the public name (was repo-only in the legacy bible); **Automaker** becomes internal-codename only. SVGVal removed (abandoned). Stray `MythxEngine` typos fixed to `MythXEngine`.
- **2026-05-19** — v3. Visual identity §13 fully populated from the legacy design-philosophy.md. Domain split (§0) clarified: proto-labs.ai is internal infra, never public. Personas removed from foundation per scope decision. Rebrand-notes section added documenting deltas from the legacy Automaker brand bible. Tagline confirmed locked.
- **2026-05-19** — v2. Rewritten from source-signals.md (Discord brand thread). Tagline locked. Audience reframed. Operating guidelines added.
- **2026-05-19** — v1. Initial scaffold draft with working hypotheses across all sections.
