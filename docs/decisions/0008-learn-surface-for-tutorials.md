# 0008 — A `/learn` surface for tutorials (the v5 teaching register gets a home)

**Status:** Accepted (decision locked; thin build to follow)
**Date:** 2026-06-24
**Decider:** Josh
**Drafter:** agent, content-architecture session
**Relates to:** [foundation.md §3 + P7/P8](../reference/foundation.md) (the two-register model) · [content-strategy.md](../explanation/content-strategy.md) · [ADR 0005](0005-orbis-first-paid-product.md) (first paid product) · [ADR 0007](0007-content-versioning-and-backups.md) (content machine) · WebMCP release kit (`handoffs/007`, bead `studio-brand-2yw`)

## Context

The v5 brand model serves **two audiences on two surfaces** (foundation.md §3):

- **Free practitioner surfaces** — README, breakdowns, social. Peer-voice, V9 (assume competence, no hand-holding).
- **Paid learner surfaces** — courses, build-your-own-system guides. Teaching-voice, where explaining the basics *is* the product.

The practitioner surface is built and live (the blog at `/blog`). The **learner surface was specced but never built.** foundation.md §3 names "Audience B — learners (paid surfaces: courses, build-your-own-system guides)"; P8 lists "paid educational products (build-your-own-system courses, deep guides)" as an open-core edge; the voice specs `course-lesson.json` and `sales-page.json` already exist with no destination; the v5.0 changelog records "add paid-surface voice surfaces… when those surfaces ship" as an open follow-up.

The trigger: a WebMCP piece split into a peer-voice **blog hub** (home: `/blog`) and a teaching-voice **step-by-step how-to** that has **nowhere public to live.** Its only options today are `docs/how-to/` (operator docs for this repo, not audience content) or `/blog` — where teaching-voice would blur the peer register.

That blur is the exact failure the v5 bet is built to avoid. foundation.md §3 flags it directly: the two registers coexist *only* as long as they never mix — "if the teaching-voice ever bleeds into the practitioner surfaces, this bet fails — that's the thing to watch." Right now there is **no structural separation**: a tutorial would land on the blog next to peer-voice breakdowns. A separate surface is the fix.

## Decision

Build **`/learn`** — the audience-facing teaching surface (Audience B), separate from `/blog`. The separation is structural, enforced by URL and collection, not by author discipline alone.

1. **A dedicated `Tutorials` collection**, not a Publications `channel`. Tutorials carry fields blog posts don't: `order`/sequence, `est_time`, `difficulty`, `prerequisites`, an optional `series`/path grouping, and an **`access: free | paid`** flag.

2. **Routes** `/learn` (index, grouped by series/path) + `/learn/[slug]`. Mirror the blog SEO stack — a per-guide OG card with a `learn` eyebrow, structured data as `HowTo` / `LearningResource`, sitemap entries (the existing dynamic sitemap + robots already cover a new route).

3. **A `tutorial` voice surface** (free teaching register) in `specs/voice/surfaces/`, alongside the existing paid `course-lesson`. Teaching-voice: walking the steps and explaining mechanics is allowed; the audience still knows the domain. `course-lesson` stays the deeper, beginner-inclusive paid register.

4. **Free at launch, paid built in.** `/learn` opens with **free** guides (the WebMCP how-to as entry #1). The `access` flag ships from day one so paid build-your-own-system courses ride the same collection later (P8: open core, free guides as the funnel, paid courses as the edge). PWYW + donations stay alongside.

5. **`/learn` ≠ `docs/how-to/`.** `docs/how-to/` is **operator** documentation for this repo ("author a blog post," "seed the voice DB"). `/learn` is **audience-facing** teaching content on the marketing site. The WebMCP how-to is audience-facing → `/learn`.

Naming: `/learn` over `/guides` or `/tutorials` — one front door broad enough for free guides and paid courses, and it names the audience's intent.

## Consequences

- The teaching register gets a structural home; the "never blur the registers" discipline is enforced by surface, not just by the writer remembering. The blog stays peer-voice pure.
- The WebMCP how-to (and every future tutorial) has a correct destination instead of being wedged into the blog or buried in repo docs.
- Reuses the existing stack: a Payload collection + a Next route + the Markdown authoring path (`markdownToLexical`) + content versioning (add `Tutorials` to the `versions` list per ADR 0007) + the sharp OG renditions.
- New work to build it: the `Tutorials` collection + migration, the `/learn` routes + per-guide OG/JSON-LD, a seeded `tutorial` voice surface, and nav. The ADR 0007 migration-snapshot-drift caveat applies — trim the generated SQL to the real diff.
- Paid **enforcement** is deliberately *not* built now. The `access` flag exists; gating + payment is a later edge (P8). Launching everything free avoids the one line v5 still refuses — paywalling the open core — while leaving the paid edge a flag-flip away.

## Rejected

- **A Publications `channel` instead of a collection** — tutorials need sequencing, difficulty, prerequisites, and an access flag that don't fit the blog model; and a shared collection invites the register-blur this ADR exists to prevent.
- **Tutorials in `docs/how-to/` or the VitePress docs site** — those are developer/operator docs, wrong register and wrong audience, and not on the marketing site.
- **Paid-gating at launch** — no payment/edge infrastructure yet, and gating teaching now risks the "paywall the open core" line. Launch free, build the flag, add the paid edge deliberately later.
- **A full course platform now (modules, lessons, progress tracking)** — over-scoped. Start with flat guides + optional series grouping; the course machinery layers on when paid courses actually ship.
