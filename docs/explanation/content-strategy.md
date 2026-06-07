# protoLabs.studio — Content Strategy

> How we turn the work into a feed. Channels, pillars, cadence, pipeline, constraints. Ladders up to the brand foundation; the foundation is the source of truth for *voice*, this doc is the source of truth for *what we ship and where*.

**Status legend:** `[draft]` = best inference · `[needs input]` = blocking · `[locked]` = decided.

---

## 1. North star `[locked]`

**Build → deploy → engage → repeat.** Audience-first. Monetization is **open core, paid edges** (`foundation.md` P8, v5.0): the open patterns stay free to fork; revenue comes from hosted/premium features, paid courses, and the experiences, with PWYW + donations alongside. Compulsion/dark-pattern mechanics are the explicit rejection — not payment itself.

Content is the funnel; the experiments are the substance; **open-sourced patterns** are the credibility (P7 — we ship infrastructure as patterns to study and steal, not as products to use). We are not running a marketing operation — we are running a build operation that publishes.

**Know which surface you're writing for (v5).** See `foundation.md` §3: the **free practitioner surfaces** (README, breakdowns, social) stay peer-voice — no intro-to, no hand-holding, explainer-preface bans (V9) apply at sentence level. The **paid learner surfaces** (courses, build-your-own-system guides) are teaching-voice, where explaining the basics is the product and those bans lift. Never blur the two.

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
| 7        | **Substack**  | Owned email audience, off-algorithm `[committed 2026-06-02]`. Digestible standalone pieces that funnel to the canonical blog deep-dive (the blog stays source-of-truth). Manual publish — newsletter, outside the Postiz social fan-out. Surface: `substack`. |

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
- **Intro-to / "AI for beginners" content on the free practitioner surfaces.** V9 violation *there*. (On the paid learner surfaces it's the product — v5, see §3.)
- **Hand-holding on free surfaces.** On the free README/breakdowns/social, quickstart + docs + example code is the entire onramp. Hand-holding belongs on the paid courses, not the free peer surfaces.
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
| Substack      | **1–2 / month** — a digestible cut of a blog deep-dive that funnels back to it |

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

**Scheduling / cross-posting tool:** **Postiz, self-hosted** `[locked]`. Open-source, multi-channel, fits patterns-over-products (P7). Validated and deployed in the homelab `stacks/studio/` on the ava node (postiz.protolabs.studio); the Payload pipeline publishes through it via the `Cuts.afterChange` hook → optimistic-publish + reconciliation poll (ADR 0003). Per-platform account wiring: [`docs/how-to/setup-postiz.md`](../how-to/setup-postiz.md). Self-hosted over hosted because we own the substrate and there's no per-seat cost; the one real recurring cost is X's API tier (see the how-to).

**AI-assisted drafting** `[locked]`. The studio runs **its own lightweight pipeline**, not protoMaker's `libs/flows/src/content/`. Ideas → Outlines → Drafts → Cuts → Publications live as Payload collections; the `/api/ai/{rewrite,generate,complete}` endpoints compose the voice system prompt from `specs/voice/` before every call. protoMaker's heavier multi-format-gen-with-antagonistic-review stays **inspiration, not a dependency** — if a piece ever needs that machinery we invoke it deliberately, but the default drafting loop is the studio's own + the `/cindi` skill.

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

## 7. Editorial calendar `[locked]`

**The `publications` Payload collection IS the calendar.** Filtering Publications by `scheduled_date` gives the editorial view; filtering by `pub_status` gives the queue/published view. No separate markdown/Linear/beads tracker — the calendar is a query over the same data the pipeline already produces, so it can't drift from reality.

- The markdown / Linear / custom-Python candidates are **rejected** — they'd be a second source of truth that desyncs from what's actually scheduled.
- The only remaining gap is a **view** over Publications (a calendar-shaped read in the admin or a small CLI). That's a build task, not a mechanism decision — tracked separately, not a strategy open-question.
- `beads` still tracks *operator/agent running-work* (voice gates, ops, decisions pending) — never content state. Content state is the pipeline; the two don't overlap (see CLAUDE.md).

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

Resolved (2026-05-28):

- [x] ~~Validate Postiz — self-host or hosted?~~ → **Self-hosted, deployed.** §5.
- [x] ~~Adopt/evolve/replace protoMaker's content pipeline?~~ → **Studio runs its own; protoMaker's stays inspiration.** §5.
- [x] ~~Editorial calendar mechanism?~~ → **The `publications` collection is the calendar.** §7.

Recommendation pending Josh's call:

- [ ] **Add Bluesky, Mastodon, HN?** Recommendation: **Bluesky + Mastodon as distribution mirrors only** (Postiz already supports both; near-zero marginal cost; not new *creation* surfaces — they receive cross-posts, they don't earn their own cadence target). **HN stays distribution-for-major-releases only** — manual `Show HN` on a real release, never a cadence target, never self-promoted into. This keeps the §2 "creation priority, not distribution volume" model intact. Default-to-no on anything beyond mirrors.

Still parked (correctly):

- [ ] **Tournament / showmatch — branded property or episodic?** Parked until ≥3 tournaments ship (foundation §14). Don't pre-commit. PilotProtocol3d breakdowns ship as episodic P1 content in the meantime.
- [ ] **Discord channel structure** (community vs. internal) — provisioned, layout TBD. Operational, not gating; Josh's call when the community arc activates.
- [ ] **First three YouTube breakdowns** — *Josh's pick.* Candidates now exist in the mined idea backlog (`apps/payload/src/scripts/seed-ideas.ts`); the released, demoable ones read as the strongest openers: **rabbit-hole.io** (topic+budget → knowledge graph), **protoVoice** (full-duplex, live at voice.proto-labs.ai), and **release-tools** (the release pattern, meta but concrete). Final call + ordering is Josh's.

---

## Changelog

- **2026-06-02** — v1.4. **Substack added as a committed distribution channel** (Josh): §2 priority 7 + §4 cadence (1–2/month). Owned-email funnel — digestible standalone pieces that point to the canonical blog deep-dive (blog stays source-of-truth). Manual publish, outside the Postiz social fan-out (newsletter, not a social cut). New `substack` voice surface registered (`specs/voice/surfaces/substack.json`, status: draft).
- **2026-05-28** — v1.3. Resolved three long-standing open questions against what's now built: Postiz locked as self-hosted + deployed (§5), AI-drafting locked to the studio's own pipeline with protoMaker's as inspiration only (§5), editorial calendar locked to the `publications` collection (§7, markdown/Linear/beads rejected as second sources of truth). §9 reorganized into resolved / recommendation-pending / parked. Bluesky + Mastodon recommended as distribution mirrors only; HN as major-release distribution only. First-three-breakdowns candidates surfaced from the mined idea backlog.
- **2026-05-20** — v1.2. Aligned with brand foundation locks v3.7–v3.9. North star (§1) cites the audience filter (§3), P7 patterns-over-products, P8 PWYW + donations. Pillar P3 renamed "Open-source patterns" (was "byproducts"). New "What we don't produce" subsection under §3 mirroring `foundation.md` §11 "What we reject." Production constraints (§6) gain a "no softening for accessibility" line citing V9. Antifragile-takes pillar (P5) reworded to drop the old "non-douche people who like technology" framing in favor of the §3 filter.
- **2026-05-19** — v1.1. Postiz noted as likely scheduling tool (pending validation). First-three-breakdowns question parked. SVGVal removed (abandoned).
- **2026-05-19** — v1. Initial strategy doc. Pulls forward "show the work," "one effort many surfaces," and the open-source-first revenue philosophy from the legacy brand bible. Inverts Twitter/YouTube priority. De-personifies the pipeline (no Cindi/Jon at the strategy level).
