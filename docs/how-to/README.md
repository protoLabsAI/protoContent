# How-to guides

Task-oriented recipes. Each guide answers a specific question — *"how do I X?"* — assuming you already understand the basics. Skim the relevant guide; copy the commands; move on.

If you're brand new, start at [Tutorials](../tutorials/). If you want to know the exact spec for a field or endpoint, see [Reference](../reference/).

## Available guides

- **[Run the stack](run-the-stack.md)** — boot Payload, run the seed, verify endpoints.
- **[Add a voice spec](add-a-voice-spec.md)** — add a principle, lexicon entry, style rule, or surface template.
- **[Author a blog post](author-a-blog-post.md)** — write the body in Markdown (converted to Lexical at seed time), wire the seed, ship to prod. The Markdown-first workflow — no hand-built node trees.
- **[Seed the voice DB](seed-the-voice-db.md)** — make a spec change live (local `pnpm seed` + the prod on-demand `seed` service). Voice is DB-driven, so editing a spec does nothing until it's seeded.
- **[Recover content](recover-content.md)** — get a post back: version history (admin Versions tab), the nightly mirrored backups, and the rule that the seed never overwrites a published body.
- **[Use the MCP tools](use-the-mcp-tools.md)** — drive studio-brand from Claude Code.
- **[Issue agent API keys](agent-api-keys.md)** — create per-agent identities so the MCP server authenticates to Payload with role scope.
- **[Set up Postiz](setup-postiz.md)** — connect X / LinkedIn / Reddit / Discord etc. to self-hosted Postiz (per-platform OAuth apps) and wire it into the pipeline.
- **[Cut a release](cut-a-release.md)** — tag a version; release-tools posts the summary to Discord.
- **[Mine content ideas](mine-content-ideas.md)** — turn any source into grounded Ideas: the automated miner (repos + media — YouTube/blog/PDF via rabbit-hole) and manual single capture.
- **[Intake a blog idea from GitHub](intake-blog-ideas-from-github.md)** — promote a `documentation` blog-proposal issue into the Idea → Outline → Draft pipeline and close the loop on the issue. GitHub is an intake channel, not the source of truth.
- **[Brand a VitePress site](brand-a-vitepress-site.md)** — style any studio docs site from the design tokens via `@protolabsai/vitepress-theme` (one source, no drift).
- **[Deep research with `gap-research`](deep-research.md)** — the gap-filling research workflow (LangGraph built-in + Claude twin) and the research → grounded-Ideas content flow.
- **[Prep a podcast](prep-a-podcast.md)** — voice-aligned talking-points template + example.

## What's coming

- *Capture a corpus entry by hand* — when the auto-capture from `accept-ai-draft` isn't the right path.
- *Backdate historical content* — option (b) staggered backdates with transparency markers (story.md D7).
- *Add a new MCP tool* — extend `apps/mcp-server/`.

Add a guide when you find yourself doing the same task twice.
