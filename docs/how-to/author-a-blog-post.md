# Author a blog post

Blog bodies are written in **Markdown** and converted to Lexical at seed time. You write prose; `markdownToLexical` (`apps/payload/src/seed/lib/markdown.ts`) turns it into the editor state Payload stores. The database stays on Lexical, so the admin editor, the `RichText` renderer, and the `@protolabsai/ui/markdown` renderer all keep working — you just stop hand-building node trees.

A post lives as a seed file that creates the pipeline chain (Idea → Outline → Draft → Cut → Publication) and is wired into the seed runner. The published body in the DB is the source of truth; the seed never overwrites it.

## 1. Draft the body

Draft against the surface first — `/cindi`, or pull the system prompt directly:

```
mcp__studio_brand__voice_context(surface="blog-opening")
```

The body is peer-voice (V9): open on the thing, no explainer prefaces. The opener is the `blog-opening` surface; the rest is long-form. See [`add-a-voice-spec.md`](add-a-voice-spec.md) for the voice surfaces.

## 2. Copy the seed template

Copy `apps/payload/src/seed/agent-first-web.ts` — it's the reference. The body is one Markdown string:

```ts
import { markdownToLexical } from "./lib/markdown";

const BODY_MD = `Opening paragraph with a [link](https://example.com) inline.

## A heading

Second paragraph. **Bold**, \`code\`, lists, blockquotes, and fenced code blocks all convert.`;

// inside the seed function, after resolving the surface:
const body = await markdownToLexical(payload, BODY_MD);
```

Use `body` for both the Draft and the Publication `create` calls.

Markdown covers headings, links, bold/italic, lists, blockquotes, and fenced code. External (`http`/`https`) links are flipped to open in a new tab automatically — Markdown can't carry a target.

## 3. Set the fields that matter

- **`slug`** — anchored kebab-case; the post lives at `/blog/<slug>`.
- **`published_date`** (and `scheduled_date`) — set explicitly. Don't default to the run date if the post should carry a different date (e.g. dating a breakdown to the day a paper dropped). A fixed string keeps a re-seed from drifting it.
- **`excerpt`** — one sentence. It's the `og:description`, the page lede, and the blog-index summary.
- **`channel: "blog"`**, **`pub_status: "published"`**.
- **`ai_origin`** on the Draft — `human-written`, `ai-draft`, or `ai-draft-human-edited`. Be honest: operator-directed revision + approval is `ai-draft-human-edited`.

Guard every `create` with a find (by title; by slug for the publication) so a re-seed is idempotent and never clobbers a live, edited body.

## 4. Wire it into the runner

Add the import and call in `apps/payload/src/seed/index.ts`, after the other content seeds:

```ts
const { seedYourPost } = await import("./your-post");
// …
await seedYourPost(payload);
```

## 5. Verify locally, then ship

```bash
cd apps/payload
PAYLOAD_DB_PUSH=true pnpm seed     # local sqlite has no migrations — push the schema
pnpm dev                           # open http://localhost:3000/blog/<slug>
```

Check the body renders, the date is right, and links resolve. Then PR → merge → the image builds.

## 6. Seed prod

The container runs `migrate` on boot, not `seed`, so publish by running the on-demand seed service after the image is live:

```bash
ssh josh@ava
cd ~/dev/homelab-iac/stacks/studio
infisical run --env=prod -- docker compose run --rm seed
```

Idempotent — existing posts skip, the new one is created. Verify at `https://protolabs.studio/blog/<slug>`.

A hero image is optional: upload one in the admin (Media → set on the post's `hero_image`) and the responsive renditions + per-post `og:image` light up. Without one, the generated per-post OG card is the fallback.

## Related

- [Seed the voice DB](seed-the-voice-db.md) — the local + prod seed mechanics in full.
- [Recover content](recover-content.md) — version history + the nightly mirrored backups, and why the seed never overwrites a published body.
- [Intake a blog idea from GitHub](intake-blog-ideas-from-github.md) — promote a proposal issue into the pipeline.
