# protoLabs.studio — Content Strategy

> How we turn the work into a feed. Channels, pillars, cadence, pipeline, constraints. Ladders up to the brand foundation; the foundation is the source of truth for *voice*, this doc is the source of truth for *what we ship and where*.

**Status legend:** `[draft]` = best inference · `[needs input]` = blocking · `[locked]` = decided.

---

## 1. North star `[locked]`

**Build → deploy → engage → repeat.** Audience-first. Monetization is **pay-what-you-want + donations only** (`foundation.md` P8); microtransactions and tiers are explicit rejections.

Content is the funnel; the experiments are the substance; **open-sourced patterns** are the credibility (P7 — we ship infrastructure as patterns to study and steal, not as products to use). We are not running a marketing operation — we are running a build operation that publishes.

**Audience filter applies to every piece.** See `foundation.md` §3: we make content for practitioners already operating in the space; we don't make intro-to or hand-holding content; the explainer-preface bans (V9) apply at sentence level.

Operating mantra (from the founding brand thread):
> "Front-load a shit ton of content, drip-feed over the next few weeks intermittently with the work happening in real-time."

---

## 2. Channels — priority and role `[draft]`

Listed in **creation priority**, not distribution volume. This is an inversion of the legacy brand bible (which led with Twitter). The new model: YouTube is where the work *lives*, everything else is distribution.

| Priority | Channel       | Role                                                                                                          |
| -------- | ------------- | ------------------------------------------------------------------------------------------------------------- |
| 1        | **YouTube**   | Hero channel. Icoso-style experiment breakdowns. Every shipped experiment gets one.                           |
| 2        | **GitHub**    | Releases *are* content. Every open-source pattern ships with a real README. Repos are billboards.             |
| 3        | **Reddit**    | Comment volume > post volume. Be present in relevant subs (r/MachineLearning, r/LocalLLaMA, r/gamedev, r/IndieDev, r/programming, r/agi, r/ChatGPTCoding, …). |
| 4        | **Discord**   | Community gravity. Already provisioned. Real-time, peer register.                                              |
| 5        | **Twitter/X** | Distribution surface, not creation surface. One specific claim + one image or repo link per post. Threads only when the thesis earns them. |
| 6        | **LinkedIn**  | Minimal. Cross-post substantive long-form. Skip if it'd require LinkedIn-flavored rewrite.                    |

> `[needs input]` Add `bluesky`, `mastodon`, `Hacker News` as creation surfaces? Or treat HN as a distribution play for major releases only?

---

## 3. Content pillars `[draft]`

Five pillars. Every piece of content fits one — if it doesn't, it shouldn't ship.

### P1. Experiment breakdowns
*What we built, why, how it works, where it breaks.* Hero pillar. Format: long-form YouTube + blog cross-post + GitHub repo + Twitter teaser. Reference: Icoso, Sebastian Lague.

### P2. Show the work
*Architecture decisions, agent design patterns, system breakdowns, failure modes.* Builders talking to builders. Format: blog + Twitter threads + occasional YouTube deep dive. Reference: Steve Yegge, Nate B Jones.

### P3. Open-source patterns
*Releases of infrastructure shipped as patterns to study and steal* (P7 — never as products to be used). Every release ships with: real README, Discord embed, Twitter post, occasional dedicated blog post. Patterns like `release-tools`, `rabbit-hole`, `create-protolab`, and the studio-brand monorepo itself.

### P4. Tournaments / showmatches
*Recurring AI-model benchmark content.* Idea-stage right now — PilotProtocol replay viewer + curated matchups. Eventually a branded property; currently parked. `[needs input]` — is this a named recurring property, or just episodic content?

### P5. Antifragile takes (occasional)
*What's broken with the discourse, with receipts.* Applied to specific industry moments where the §3 audience filter agrees something is broken. Use sparingly — drift toward this pillar = drift toward the thing we explicitly don't want to be. Cap at maybe 1 piece per month.

### What we don't produce
Direct application of `foundation.md` §11 "What we reject" + §3 audience filter:
- **Intro-to / "AI for beginners" content.** Ever. V9 violation.
- **Hand-holding tutorials.** Quickstart + docs + example code is the entire onramp; if that's not enough, the reader isn't our reader.
- **Founder-thirst content.** No selfies, no "my AI journey," no "shipped X in a weekend" reels (P6).
- **Sponsored content / paid placement.** The credibility isn't for rent.
- **Listicles / SEO-bait / hot-take arbitrage.** Algorithm-chasing is a P3 violation.

---

## 4. Cadence targets `[draft]`

These are *floors*, not ceilings. The cadence matters more than the polish.

| Channel       | Target                                                                |
| ------------- | --------------------------------------------------------------------- |
| YouTube       | **1–2 breakdowns / month** (more during heavy ship phases, frontloaded) |
| GitHub        | **Every release** gets release notes + Discord embed                  |
| Blog / docs   | **1–2 long-form / month** (often the script for the YouTube video)    |
| Reddit        | **Daily presence** in 2–3 priority subs (comment-driven)              |
| Discord       | Real-time, no quota                                                   |
| Twitter/X     | **2–3 substantive posts / week** (cross-posted from breakdowns)       |
| LinkedIn      | **As earned** — cross-post anything that survives a LinkedIn lens     |

**Frontload + drip model:** during heavy build phases, bank a backlog of content drafts. Release at steady cadence even when in deep work. The work itself is the source material — don't try to write evergreen content disconnected from what's actually shipping.

---

## 5. Pipeline `[draft]`

One effort, many surfaces. A single piece of work fans out to channel-specific cuts.

```
Work shipped
    ↓
Breakdown drafted (script / blog post / changelog)
    ↓
Cross-channel cuts:
    • YouTube video (full breakdown)
    • Blog post (often = video script)
    • GitHub release (notes + repo updates)
    • Twitter thread (3–5 posts, one specific claim per)
    • Reddit submission (where genuinely relevant — never spam)
    • Discord announcement (community-friendly, terse)
    • LinkedIn (if it survives the lens)
    ↓
Schedule (drip across days/weeks, not a launch-day burst)
    ↓
Engage (Josh + partner monitor responses, answer in-thread)
```

**Scheduling / cross-posting tool:** likely **[Postiz](https://postiz.com)** (`[draft]` — pending validation). Open-source, multi-channel, fits the patterns-over-products ethos (P7) better than Buffer/Hootsuite/Hypefury. Worth a real evaluation before commit.

> `[needs input]` Where does AI-assisted drafting fit? The existing protoMaker content pipeline (`libs/flows/src/content/` inside the engine) is a real piece of software that already does multi-format content gen with antagonistic review. Do we adopt it, evolve it, or treat it as inspiration for a lighter studio-brand tool?

---

## 6. Production constraints `[locked]`

Hard guidelines for any content we produce.

- **No in-house 3D animation.** Game/experiment content uses 2D pixel art.
- **Educational substance > production polish.** Icoso-style is the model. We don't compete on render fidelity.
- **Real screenshots > stock illustrations.** Real terminals, real PRs, real Kanban boards. CLI output and raw JSON are valid demos (§3 filter).
- **No founder-influencer voice.** No piece-to-camera "what's up guys." Demo + explanation + receipts.
- **No emoji as decoration.** Discord chat and one-off community moments excepted.
- **Open-source what we can.** If the repo can be public, default to public — as a pattern, not a product (P7).
- **No softening for accessibility.** V9 applies — the audience is the audience; we don't translate down for newcomers.

Voice rules and lexicon: see `docs/brand/foundation.md` §§5–8. Brand-level rejection list (the bar for any new content idea): `foundation.md` §11 "What we reject."

---

## 7. Editorial calendar `[needs input]`

The mechanism for tracking what's drafted, scheduled, and shipped. To be defined.

Candidates:
- Lightweight markdown files in `docs/content/calendar/YYYY-MM.md`
- A linked Linear project (matches the existing "Linear as high-level planning" pattern)
- A `beads_rust` task graph if we adopt it (matches Chukz's stated direction)
- A `studio-brand` Python tool that we build (most aligned with the monorepo's reason to exist)

> `[needs input]` Pick a mechanism. Recommendation: ship the smallest thing now (markdown in-repo), upgrade to a built tool as a future package once the workflow is real.

---

## 8. Reference shelf

Creators and formats worth studying, copying, or evolving.

| Reference | What to take                                              |
| --------- | --------------------------------------------------------- |
| **Icoso** — *I Made an Evolution Simulator* | Tone, length, "I built a thing, here's how" framing. Hero reference for P1. |
| **Nate B Jones** — *5 Levels of AI Coding* | How to land a thesis in a video without being didactic. |
| **Sebastian Lague** — game/sim breakdowns   | Production approach for technical demos.                |
| **Steve Yegge** — long-form developer blogging | Voice / length for P2 written breakdowns.            |
| **Linear changelog**                        | The bar for release-notes-as-content.                  |
| **shadcn** — README and announcements       | Operator-tone, no-hype release voice.                  |

Add to the shelf as we find more.

---

## 9. Open questions

- [ ] Add Bluesky, Mastodon, HN to channel list? (§2)
- [ ] Tournament / showmatch — branded recurring property or episodic content? (§3 P4)
- [ ] Validate **Postiz** as the scheduling tool — self-host or hosted? (§5)
- [ ] Adopt/evolve/replace the existing protoMaker content pipeline? (§5)
- [ ] Editorial calendar mechanism — markdown, Linear, beads, custom tool? (§7)
- [ ] Discord channel structure for community vs. internal — provisioned but layout TBD
- [ ] First three breakdowns to seed the YouTube channel — *parked, Josh working out thoughts*

---

## Changelog

- **2026-05-20** — v1.2. Aligned with brand foundation locks v3.7–v3.9. North star (§1) cites the audience filter (§3), P7 patterns-over-products, P8 PWYW + donations. Pillar P3 renamed "Open-source patterns" (was "byproducts"). New "What we don't produce" subsection under §3 mirroring `foundation.md` §11 "What we reject." Production constraints (§6) gain a "no softening for accessibility" line citing V9. Antifragile-takes pillar (P5) reworded to drop the old "non-douche people who like technology" framing in favor of the §3 filter.
- **2026-05-19** — v1.1. Postiz noted as likely scheduling tool (pending validation). First-three-breakdowns question parked. SVGVal removed (abandoned).
- **2026-05-19** — v1. Initial strategy doc. Pulls forward "show the work," "one effort many surfaces," and the open-source-first revenue philosophy from the legacy brand bible. Inverts Twitter/YouTube priority. De-personifies the pipeline (no Cindi/Jon at the strategy level).
