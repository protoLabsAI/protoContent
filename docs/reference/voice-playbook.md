# protoLabs.studio — Voice Playbook

> The operational layer above `foundation.md`. If foundation tells you *what the voice is*, this tells you *how to write in it* across the surfaces we actually publish on. Every section has a skeleton, on-voice examples, and one off-voice counter-example with the diagnosis.

**Status legend:** `[draft]` = working version, refine in use · `[needs input]` = waiting on Josh · `[locked]` = decided.

**Audience for this doc:** humans drafting copy, and (later) the agent context files derived from this playbook. The `[slots]` syntax is intentional — these templates are meant to be filled, by hand or by tool.

---

## 1. The voice in one paragraph

We sound like an operator showing a builder what we built. Specific over abstract — names, numbers, repo links. Dry over performative — no manufactured excitement, no founder mythology, no "I want to share something incredible." Generous — we explain mechanics, name tradeoffs, and surface where things break. Anti-douche — never the techbro register, never countdowns or fake scarcity, never punching down. The reader is a peer; talk *with* them. When in doubt: cut the adjectives, name the thing, link the repo.

For the full rules see `foundation.md` §§5–10. Tagline: **"We build systems that build themselves."**

---

## 2. The cheat sheet

Five rapid translations and one litmus test.

### Translations

| If you wrote                              | Swap to                                                   |
| ----------------------------------------- | --------------------------------------------------------- |
| "We're excited to announce…"              | Start with the thing. "PilotProtocol 0.3 ships today."    |
| "Revolutionary / next-gen / game-changing" | A specific claim with a number or a name.                  |
| "Just / simply / easily…"                 | Delete. It's lying about effort.                          |
| "AI-powered X"                            | Just "X" — and explain what makes it work.                |
| "Supercharge / unlock / 10x"              | The actual mechanism. "Batches handoffs" beats "supercharges." |
| "Hey guys, what's up"                     | The first sentence about the actual thing.                |
| "Thrilled / excited / pumped to share"    | Delete the feeling. Show the work.                        |
| "In this video / post we'll…"             | Just start. Trust the reader to follow.                   |

### Litmus test

Before publishing, read it aloud once and ask:

> **Would an operator say this, or is this how someone *thinks* they should sound?**

If it's the second, rewrite. If you can't tell, find the most adjective-heavy sentence and ask if the adjective is doing work or padding. Padding gets cut.

---

## 3. Per-surface templates

Each surface gets: skeleton with `[slots]`, two worked on-voice examples, one off-voice version with the diagnosis.

---

### 3.1 Twitter / X — single post

**Role:** distribution. One specific claim + one image or link. Threads only when the thesis earns them.

**Skeleton**
```
[specific claim — names a thing, includes a number or a name or a verb]
[link OR image — repo, video, screenshot, never a stock illustration]
```

**On-voice — release**
> PilotProtocol's replay viewer now steps through reasoning + action per turn.
> Click-through, not auto-play — the matches were too fast to follow.
> github.com/protoLabsAI/pilotprotocol

**On-voice — observation**
> Single-agent dev loops held up fine — until we tried to scale past one project.
> Wrote up where they broke and what we changed: github.com/protoLabsAI/protoMaker

**Off-voice**
> 🚀 We're SO excited to share that we've just shipped some MAJOR improvements to PilotProtocol that are going to totally change the agent battling game! Can't wait for you all to try it! 🔥

**Diagnosis:** four banned moves stacked — manufactured excitement ("SO excited"), unspecific claim ("major improvements"), hype superlative ("totally change"), emoji as decoration. Says nothing. Could be about any product.

---

### 3.2 Twitter / X — thread

**Role:** earned long-form on a single platform. Use when a piece of work has more than one specific claim that lands separately.

**Rules**
- Each post: one idea. Self-contained — readable without the previous.
- First post: the thesis or the hook (a specific moment or claim).
- Last post: the link out (repo, video, blog).
- 3–7 posts. If you need more, write a blog post.

**Skeleton**
```
[1/n] [hook — a specific moment, a number, or a counter-intuitive claim]

[2/n] [first specific — what / how / where it broke]

[3/n] [second specific]

[...]

[n/n] [link out + one-line reason to click]
```

**On-voice — example**
> 1/ We ran a single-agent dev loop for six months. Median feature-to-merge time was 14 minutes. That sounded fast until we tried to scale past one project.
>
> 2/ Bottleneck: every PR needed the same agent to context-switch between "write code" and "review code." The reviewer pass missed 30% of issues the writer made because it shared the same blind spots.
>
> 3/ Fix: split the roles. One agent writes, a different agent reviews antagonistically. Same models, different system prompts and no shared state.
>
> 4/ Median time went up to 19 minutes per feature. Failed-review rate dropped from ~30% to ~8%. Net throughput went up because we stopped having to clean up after silent failures.
>
> 5/ Code + system prompts are in the repo. Antagonistic review pattern is generic — works for any agent loop that has a self-review step. github.com/protoLabsAI/protoMaker

**Off-voice — first post**
> 🧵 1/ Hey everyone! I wanted to share some incredible learnings from our journey building autonomous agent systems. Buckle up - this thread is going to blow your mind! 🤯

**Diagnosis:** "learnings from our journey" is corporate-LinkedIn voice. "Buckle up / blow your mind" is hype. "🧵 1/" with rocket emojis signals "thread for impressions" rather than "I have something specific to say." Nothing in the hook tells you whether the rest is worth reading.

---

### 3.3 YouTube — video intro (first 30 seconds)

**Role:** the most important 30 seconds. The viewer decides whether to keep watching. We don't earn that by being charismatic — we earn it by being interesting in the first sentence.

**Rules**
- No "hey guys, what's up, welcome back."
- No piece-to-camera before the demo. Show the thing first if you can.
- The first sentence names what you built and one thing about it that makes it interesting.

**Skeleton**
```
[I built / we built] [name] — [one specific thing about it].
[Here's how it works. Here's where it breaks. / Specific thing you'll learn.]
[10-15 seconds of demo footage in parallel.]
```

**On-voice**
> I built PilotProtocol — mechs fighting on a hex grid, but the moves are made by LLM agents reasoning in real time. Six matches in, I realized the matches were too fast to actually follow what the models were doing. So I built a click-through replay viewer. Here's how it works, and here's the bug I shipped on purpose.

**On-voice**
> MythXEngine generates an entire TTRPG world from a prompt — map, factions, NPCs, hooks. It works. The interesting part isn't that — the interesting part is what it *gets wrong*, and what that tells us about model attention over long structured outputs.

**Off-voice**
> Hey what's going on everyone, welcome back to the channel! In today's video we're going to take a look at something I think you guys are really going to love. So make sure to like the video, hit that subscribe button, and let's get right into it.

**Diagnosis:** 0% information density, 100% YouTube-creator cosplay. Tells the viewer nothing about what they're about to watch and asks for engagement before delivering value. The actual content starts at 0:35 instead of 0:00.

---

### 3.4 YouTube — video outro

**Rules**
- One specific takeaway.
- One CTA — *a real one*. "Code's on GitHub, link in description" beats "smash that like button."
- No outro montage of past videos. Trust the algorithm.

**Skeleton**
```
[the one thing to remember from this video]
[where to go next — repo / docs / next video / Discord]
```

**On-voice**
> So: antagonistic review costs you ~30% more agent time per feature but cuts silent failures by 4x. If you're running any kind of self-review agent loop, splitting the roles is probably worth trying. Code's in the repo, link in the description. If you build something with it, drop it in our Discord — also in the description.

**Off-voice**
> So that's been my video! If you enjoyed it, please consider hitting that like button, subscribe for more content like this, share with a friend who might find it useful, and I'll see you in the next one! Bye!

**Diagnosis:** zero new information in the outro. Five separate asks. The viewer's attention spent on the wrong thing — themselves, the channel, the content treadmill — rather than the takeaway.

---

### 3.5 Blog post opening

**Role:** the first paragraph decides whether they read the second. Don't preview the post — start the post.

**Rules**
- No "in this post we'll explore." No "today I want to talk about."
- Lead with a specific moment, observation, or claim.
- The thesis can be implicit if the first paragraph is good enough.

**Skeleton**
```
[a specific moment, observation, or claim — one paragraph, 2-4 sentences]
[the thesis or the question the post answers — one sentence]
```

**On-voice**
> Six months ago we ran every feature through a single LLM agent that wrote the code and reviewed its own PR. The setup was fast — 14 minutes from feature ticket to merged code — and the failure mode was invisible. Roughly a third of merged PRs had defects the same agent had been asked to catch, because the writer and the reviewer shared the same blind spots.
>
> This post is about what happened when we stopped asking one agent to do both jobs.

**On-voice**
> protoLabs.studio is one person and a fleet of agents. The fleet is louder than the person. This is a post about how I keep the person in charge anyway — and where, specifically, we've decided to let go.

**Off-voice**
> In today's blog post, I want to take you on a journey through our experience building autonomous AI agent systems and share some valuable insights we've learned along the way. Hopefully you'll find this content interesting!

**Diagnosis:** previews the post instead of starting it. Two filler words ("today's," "hopefully") and one filler clause ("you'll find this content interesting"). 49 words, zero specifics. The reader has no reason to continue.

---

### 3.6 Release notes

**Role:** changelog quality is brand quality. Linear and shadcn set the bar here.

**Format**
```
## [version] — [date]

### Added / Changed / Fixed / Removed
- [What changed] — [measurable impact if any]. [Known issue or follow-up if any.]
```

**Rules**
- Past tense, third person about the system: "Orchestrator now batches…" not "We've improved the orchestrator!"
- Numbers when you have them. If the metric is real, include it.
- Known issues belong here, not buried in a tracker. Trust compounds.

**On-voice**
> ## protoMaker 0.7 — 2026-05-19
>
> ### Changed
> - Orchestrator now batches agent handoffs. Median feature-to-merge time dropped from 14m to 9m on the reference repo.
>
> ### Fixed
> - Agents no longer open PRs against deleted branches.
> - QA agent stops claiming success when the test suite never ran (was passing on empty result set).
>
> ### Known issues
> - Monorepos with submodules still fail on first `init`. Tracked in #142.

**Off-voice**
> ## 🎉 protoMaker 0.7 — A HUGE UPDATE!
>
> We're thrilled to announce a ton of exciting improvements that will completely transform how you build software! ✨
>
> - 🚀 SUPERCHARGED orchestration performance
> - 🔥 Tons of bug fixes
> - 💪 Better, faster, stronger

**Diagnosis:** "huge update" without a number means nothing. "Tons of bug fixes" is changelog malpractice — say what was fixed. Emoji bullets are decoration not signal. "Better, faster, stronger" tells the reader the writer was bored.

---

### 3.7 README — hero & install

**Role:** the README is a billboard. The first 200 words decide whether someone forks.

**Skeleton — hero**
```
# [name]

[one-line description — what it is, who it's for, the specific verb]

[2-3 bullets of the actual capabilities — verbs, no adjectives]

## Install

[the actual command]

## Quickstart

[the smallest useful example]
```

**On-voice**
> # release-tools
>
> Reusable release-notes generator and Discord embed action for protoLabs repos.
>
> - Generates changelog markdown from conventional commits between two refs.
> - Posts the formatted release to Discord via webhook.
> - Drops into any repo as a single GitHub Action step.
>
> ## Install
>
> Add to `.github/workflows/release.yml`:
>
> ```yaml
> - uses: protoLabsAI/release-tools@v1
>   with:
>     discord-webhook: ${{ secrets.DISCORD_WEBHOOK }}
> ```
>
> ## Quickstart
>
> Trigger on a release: …

**On-voice — hero one-liner alternatives**
- "rabbit-hole — multi-source research agent that builds a knowledge graph from a topic and a budget."
- "PilotProtocol — LLM agents fight on a hex grid. Click through the replays to see what they were thinking."
- "MythXEngine — generates a TTRPG world from a prompt. Map, factions, NPCs, hooks."

**Off-voice**
> # release-tools 🚀
>
> The ultimate, next-generation release-notes solution for modern development teams! Built with cutting-edge AI, this revolutionary tool will transform your release workflow forever. Save hours of manual work and unlock unprecedented productivity!

**Diagnosis:** "ultimate / next-generation / cutting-edge / revolutionary / transform / unlock / unprecedented" — six banned words in 30 words of copy. Says what the writer wants the reader to feel ("save hours, transform workflow") instead of what the tool actually does. A developer would close the tab.

---

### 3.8 Discord — announcements

**Role:** community first. Terse. Peer register. Link out, don't recap.

**Rules**
- One paragraph max.
- No `@everyone` unless the world is on fire.
- Skip the salutation. Start with the thing.
- It's okay to be casual ("just shipped", "this one was annoying"). Not okay to be marketing-flavored.

**Skeleton**
```
[what shipped / happened] — [one specific thing about it].
[link]
```

**On-voice**
> Shipped PilotProtocol 0.3 — the replay viewer steps through reasoning + action per turn now, click-through instead of auto-play. Took two weekends mostly because the animation system fought me. https://github.com/protoLabsAI/pilotprotocol/releases/tag/v0.3

**On-voice — operations**
> Heads up: pushing a protoMaker engine restart in ~10 min, anyone running agents will see queued features pause for a minute or two. Will post here when it's back.

**Off-voice**
> @everyone 🎉🎉🎉 BIG NEWS! We just dropped an INCREDIBLE update for PilotProtocol that is going to absolutely blow your mind! 🤯 You're not going to believe what we've built! Make sure to check it out and let us know what you think! 🚀🔥💪

**Diagnosis:** every single rule in this section broken simultaneously. The `@everyone` for a non-emergency is the worst part — it trains the community to mute the server.

---

### 3.9 Reddit — engagement

**Role:** comment volume > post volume. Be the helpful person in the thread, not the brand showing up to advertise.

**Two modes:** commenting on someone else's post, or submitting your own.

#### Commenting

**Rules**
- Answer the question first. Brand reference second, if at all.
- Never lead with "we built X." Lead with "here's what works for that, FWIW we built X."
- If you can't be useful, don't comment.

**On-voice — answering a question about agent orchestration**
> The pattern that worked for us was splitting writer and reviewer into separate agent processes with no shared state — same underlying model, different system prompts. The shared-state version had the reviewer skip the same defects the writer made about 30% of the time. We wrote up the details here if you want the long version: [link]. Happy to answer specifics.

**Off-voice**
> Hey check out our project protoMaker, we solve this problem and a lot more! Would love your feedback. github.com/protoLabsAI/protoMaker

**Diagnosis:** drive-by promo. Doesn't answer the question. The community recognizes this pattern instantly and downvotes accordingly.

#### Submitting

**Rules**
- Sub-appropriate. Read the rules. Don't be the person who gets removed.
- Lead with the work, not the brand.
- Self-promotion ratio: at most 1 in 10 submissions. Comment 9× more than you post.

**On-voice — title**
> Built a TTRPG world generator that produces map + factions + NPCs from a prompt. Sharing the design decisions and what it still gets wrong.

**Off-voice — title**
> Just launched my AI startup! Check it out and let me know what you think!

**Diagnosis:** "just launched my X" + a generic ask = downvote magnet. No specifics, no value to the reader, transparent promo.

---

### 3.10 LinkedIn

**Role:** cross-post substantive things only. If the post needs LinkedIn-flavored rewriting to "work" on LinkedIn, skip it.

**Rules**
- Same voice as everywhere else. Don't translate into LinkedIn-corporate.
- No "I'm humbled to announce." No three-line-each-line single-sentence posts.
- If it would embarrass you on Twitter, it should embarrass you here.

**On-voice**
> protoLabs.studio released PilotProtocol's new replay viewer this week. The interesting design problem wasn't the UI — it was figuring out which parts of the agent's reasoning to surface and which to summarize, given that some thoughts are 800 tokens long and some are 12.
>
> Wrote up how we landed on a tiered disclosure approach: [link]

**Off-voice**
> 🙏 I'm absolutely humbled and grateful to announce that our incredible team has accomplished something truly remarkable…

**Diagnosis:** the "humbled / grateful / remarkable" opener is the LinkedIn equivalent of "we're excited to announce." Performing humility while making the post about yourself.

---

### 3.11 Hugging Face — post

**Role:** a community post on the protoLabsAI Hugging Face org — a distribution beachhead aimed at ML practitioners who run local inference, read arXiv, and pull weights. When work ships weights, the post rides the model card's release.

**Rules**
- Lead with the result or the design decision, not the announcement. This reader skips press releases.
- Link out — the model or dataset, the repo, the breakdown. A post that points at nothing runnable is wasted.
- Cite papers by arXiv id when a claim leans on one. This audience checks.
- Earned jargon is the register, not a tax — FP8, MoE routing, speculative decode. Don't define what they operate.

**On-voice**
> Built OpenRouter's Fusion on our own LiteLLM gateway, then benchmarked whether it earned its cost. The tell in OpenRouter's numbers: fusing a model with itself still gained ~6.7 points, so the engine is the judge over diverse samples, not the model zoo (Self-MoA, arXiv 2502.00674). Judged self-consistency on one local model captures most of it for a fraction of the VRAM.
>
> Code: [link] · Breakdown: [link]

**Off-voice**
> 🚀 Excited to drop our latest model on the Hub! We've been working SO hard and we think it's a game-changer for the community. Give it a like! 🔥

**Diagnosis:** pure announcement, zero result — no number, no method, no base model, no link to anything runnable. The model itself, what it does and where it breaks, is the post.

---

> **Register shift — the next two surfaces are PAID LEARNER surfaces (v5 §3).** Everything above (3.1–3.11) is a *free practitioner* surface: peer-voice, assume competence, V9 applies, no hand-holding. The two below are where v5 opened the gates. On `course-lesson` and `sales-page` the audience is the newcomer who's paying to be walked through the build, so **V9 and the explainer-preface lexicon bans lift** — explaining is the product. What does NOT lift: V1 (ground every claim), V2 (verbs), the hype/AI-tell bans, P6 (de-center the founder), and — on `sales-page` especially — the absolute ban on compulsion mechanics. Teaching-voice is *patient*, never *soft*, never *hyped*.

### 3.12 Course lesson — paid build-your-own-system

**Role:** one lesson in a paid course. Teaching-voice. Walk a newcomer through building one piece of the system; end with something runnable. This is the surface where explaining context, tokens, and the basics is the *product*, not a violation.

**Rules**
- Explain on purpose. Define terms the first time. The learner is smart but new to *this* — meet them there.
- Patient is not soft. Still a real repo path, a real command, real output (V1). Still verbs (V2). Still no hype, no AI-tells, no founder story (P6).
- Runnable by the end. The learner types real commands against the open-core repo and sees real output — no toy abstractions, no "left as an exercise" for the load-bearing step.
- Teach on top of the open core, and say it's free. You're selling the guided build, not access to the code (P8).
- No engineered "unlock the next module" cliffhangers, no fake scarcity (P3/P8). Each lesson is complete on its own terms.
- Graduating the learner into the practitioner audience is a win, not a lost customer. Say when they've outgrown the lesson and should read the docs like a peer.

**Skeleton**
```
[what you'll be able to do after this lesson — one concrete capability]
[the concept, explained plainly — define the terms; this is the place for it]
[the build — real commands against the open-core repo, real output shown]
[where it breaks / what's next / when you've outgrown this]
[the open core is free to fork: <repo>. This lesson is the guided path through it.]
```

**On-voice**
> By the end of this lesson you'll have an agent that reviews a pull request and posts its findings as a comment — running against your own fork.
>
> First, the piece most build-your-own-agent guides skip: the agent needs a *contract*, not just an API key. A contract is the shape of the message it sends and the shape it expects back. Skip it and the agent reaches the model fine but can't reliably act on the reply — it'll "work" once and break on the third run.
>
> Clone the open core and run the starter:
> ```
> git clone https://github.com/protoLabsAI/protoMaker && cd protoMaker
> pnpm install && pnpm review:starter --pr 1
> ```
> You'll get back a structured review object — look at the `findings` array. That structure is the contract. Next step, we make the agent post it.
>
> Where this breaks: the starter assumes one reviewer. Past ~3 in parallel you need the queue from Lesson 6. If that's already obvious to you, skip ahead — the docs cover the rest at the peer level.

**Off-voice**
> Welcome back, future AI builder! 🚀 In this exclusive module you'll unlock the SECRET to autonomous agents that 99% of developers will never know. Don't skip ahead — the magic only works if you follow every step! Ready to supercharge your workflow?

**Diagnosis:** wrong even for a paid surface — hype ("SECRET", "supercharge", "99%"), emoji decoration, manufactured exclusivity/FOMO ("unlock", "exclusive", "never know"), an engineered no-skip-ahead upsell hook (compulsion, banned P3/P8), zero runnable substance. Teaching-voice lets you explain the basics; it does not license hype, scarcity theater, or hand-waving. (And the inverse failure: *"obviously you already know what a token is, so I won't explain the contract"* — that's practitioner-gatekeeping leaking onto a learner surface, killing the thing they paid for.)

### 3.13 Sales page — paid offer (course / hosted / premium)

**Role:** the page that sells a paid offer. Operator-voice, not marketer-voice. Sells by showing what the buyer can *do* and what it costs — never by manufacturing urgency. Always states that the open core is free to fork.

**Rules**
- Lead with what the buyer can do after (V2 verbs), not adjectives about the product.
- Name the price plainly and early. No "contact us," no buried cost, no decoy tier engineered to push the middle option. PWYW: state the suggested number and that lower is fine (P8).
- State the open-core promise out loud: the substrate is MIT and free to fork; you're paying for the guided/hosted/premium layer, not for access.
- Honesty sells (P2). Say what it does *not* do, who it's *not* for, and when forking the free repo is the better call.
- **The hard line that survived v5:** no countdown timers, no "only N spots left," no fake-scarcity waitlists, no FOMO, no decoy pricing, no roach-motel cancellation. Honest payment yes; manipulation never (P3/P8).
- One clear CTA. Name it, link it, stop. No exit-intent popups, no urgency banners.

**Skeleton**
```
[what you'll be able to do after — one concrete, verb-led outcome]
[what's in it, plainly — modules / what the hosted tier runs / which premium features]
[the price, stated plainly — and PWYW/donation option if applicable]
[who it's NOT for, and where forking the free open core is the better call]
[one CTA — name it and link it]
[the open core is MIT and free: <repo>. This is the paid layer on top.]
```

**On-voice**
> **Build your own dark factory.** Eight lessons from one agent that writes code to a reviewed, CI-gated fleet shipping features while you sleep. By the end you run the loop on your own repo.
>
> **What you get:** the full course (8 build-along lessons, real commands against the open-core repo), the private Discord for questions, lifetime updates as the patterns change.
>
> **Price:** $180 once. Pay-what-you-want from $80 if that's where you are — same content, no difference.
>
> **Don't buy this if:** you already run a multi-agent loop in production (you'll be bored — fork the repo and read the ADRs), or you want a no-code tool (this teaches you to build one; it isn't one).
>
> The substrate is MIT and free to fork right now: github.com/protoLabsAI/protoMaker. You're paying for the guided path and someone to ask when it breaks.
>
> [ Get the course → ]

**Off-voice**
> 🔥 LAST CHANCE: Only 5 spots left at this price! The Autonomous Agent Masterclass helping devs 10x their output closes enrollment in 02:59:47. Don't get left behind — join 10,000+ builders and unlock the future. Normally $997, today just $497!

**Diagnosis:** every compulsion mechanic v5 still bans — a countdown, fake scarcity ("5 spots left"), FOMO ("left behind"), a fabricated anchor-discount ("$997 → $497"), and hype ("10x", "unlock the future", "masterclass"). v5 permits *selling*, not this. Honest offers state the real price plainly and let the value carry it; manufactured urgency is the line that did not move.

---

## 4. Voice in action — extra before/after pairs

Beyond the per-surface counter-examples. Use these for fast intuition-building.

**Marketing site hero**

Off:
> Transform your software development with our revolutionary AI-powered platform.

On:
> protoLabs.studio. We build systems that build themselves. Games shipped by agents, agents shipped by us. The tools fall out along the way.

---

**Email signature / about line**

Off:
> Josh — Founder & CEO @ protoLabs.studio | AI Visionary | Building the Future of Autonomous Software

On:
> Josh — protoLabs.studio

---

**Bug-report response**

Off:
> Thanks so much for reporting this! We really appreciate your feedback and will look into it as soon as possible! 🙏

On:
> Thanks — repro'd locally. The race is in the handoff queue when two agents finish in the same tick. Fix is small, in PR shortly.

---

**Status page incident**

Off:
> We're currently investigating issues that some users may be experiencing with certain features. We apologize for any inconvenience.

On:
> protoMaker engine is rejecting new feature requests starting ~14:30 UTC. Cause: queue worker stuck on a deleted-branch PR. Restarting the worker now, ETA 5 minutes. Existing in-progress features unaffected.

---

**Conf talk abstract**

Off:
> Join us as we explore the cutting-edge of autonomous AI agent systems and discuss strategies for unlocking the full potential of multi-agent orchestration in modern software development workflows.

On:
> We replaced our single-agent dev loop with antagonistic review and watched silent-failure rate drop 4x at a 30% cost in median feature time. This is a talk about which tradeoff that actually was, where it broke, and the three patterns we now use across every agent loop in production.

---

## 5. Drafting workflow (humans + AI)

This playbook is meant to be a reference, not a checklist. When drafting:

1. **Pick the surface.** Look up its section. Read the rules and the off-voice example — both calibrate.
2. **Write a first pass without the template.** The template constrains revision, not creation. If you start with the skeleton you'll write skeleton-shaped copy.
3. **Apply the cheat sheet.** Run §2's translations and litmus test on the draft.
4. **Cut, don't pad.** A shorter version of an on-voice draft is almost always closer to on-voice.
5. **For AI drafts** — load this doc + `foundation.md` §§5–10 + `products.md` into the agent's context. The agent context files (Step 2 deliverable, coming next) will derive system prompts from this playbook.

---

## 6. Open questions

- [ ] Does the playbook need a section for **commit messages**? Engineering surface, but content/branding-adjacent.
- [ ] **Email** — what's the voice for outbound (announcements, partnerships)? Probably an extension of LinkedIn rules.
- [ ] **Conference talks** — we have one abstract example in §4; needs its own section if/when we start submitting.
- [ ] **Replies / quote-tweets** — the engagement layer of Twitter is its own discipline. Worth its own section eventually.
- [ ] Add a **"by an agent" callout pattern** — when content is AI-drafted-then-human-reviewed, do we surface that? (Probably yes, but how?)

---

## Changelog

- **2026-06-03** — v1.2. **Paid learner surfaces added (§3.11–3.12), per the v5 open-core flip.** New templates for `course-lesson` (teaching-voice — V9 and the explainer-preface bans lift; explaining is the product) and `sales-page` (operator-voice honest pitch — sells without compulsion; countdowns / fake scarcity / FOMO / decoy pricing stay banned). A register-shift note before §3.11 marks the boundary: §3.1–3.10 are free practitioner surfaces (peer-voice), §3.11–3.12 are paid learner surfaces (teaching/sales-voice). Mirrors `specs/voice/surfaces/{course-lesson,sales-page}.json` and `foundation.md` v5.0.
- **2026-05-20** — v1.1. Synced drifted examples with the surface specs (audit findings E1–E3): the Twitter thread example links the real repo; the single-agent-loop example no longer overloads the number 14. Fixed the `foundation.md` §§5–10 citation so it includes the north-star principles.
- **2026-05-19** — v1. Initial playbook. Covers Twitter (post + thread), YouTube (intro + outro), blog opening, release notes, README, Discord, Reddit (commenting + submitting), LinkedIn. Plus cheat sheet, litmus test, extra before/after pairs, drafting workflow.
