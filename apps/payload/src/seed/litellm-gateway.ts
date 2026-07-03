/**
 * Seed the "self-hosting a LiteLLM gateway" show-the-work post into the pipeline.
 *
 * The operational-layer breakdown flagged in docs/explanation/portfolio.md
 * ("Self-hosting LiteLLM + Langfuse + vLLM ... exact stack, what broke"). Thesis:
 * the value of a self-hosted gateway isn't the diagram, it's one OpenAI-compatible
 * endpoint + tracing + budget-scoped keys collapsing provider sprawl into one
 * base_url. Grounded in the real ~/dev/gateway repo (config.yaml + docs/user-access.md
 * + the "fix:" git history). Receipts are inline snippets, NOT a repo link — the
 * gateway repo is private (docs/reference/products.md), so this is pattern-not-product.
 *
 * Creates the chain Idea -> Outline -> Draft -> blog Cut -> Publication, plus a
 * twitter teaser Cut + Publication (scheduled, operator posts by hand).
 *
 * The body is authored in Markdown (litellm-gateway.body.md) and converted to
 * Lexical via markdownToLexical, same as seed/fusion-gateway.ts.
 *
 * Idempotent: skips any record whose title (or slug for the publication) already
 * exists; a published body is the source of truth and is never overwritten.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Payload } from "payload";

import { markdownToLexical } from "./lib/markdown";

const here = path.dirname(fileURLToPath(import.meta.url));

const PUBLISHED_AT = "2026-07-01T09:00:00.000Z";

// Sentence case per the voice rule; product names (LiteLLM, Langfuse, Infisical) keep casing.
const BLOG_TITLE =
  "We route every LLM call through one self-hosted LiteLLM gateway — here's the stack and what broke";
const BLOG_SLUG = "self-hosting-a-litellm-gateway";

const EXCERPT =
  "One OpenAI-compatible endpoint in front of local vLLM and six cloud providers, with tracing and budget-scoped keys behind it. The payoff isn't the diagram — it's one base_url and cost for free. Here's the stack and the five things that actually broke.";

// Teaser — the spoke that drives to the deep dive. One claim + the link.
// No real endpoint in the copy; the post is the pattern, not our URL.
const TWITTER_SLUG = `${BLOG_SLUG}-twitter`;
const TEASER = `Every LLM call in the studio goes through one self-hosted LiteLLM gateway: local vLLM + six cloud providers behind a single OpenAI-compatible endpoint, with Langfuse traces and budget-scoped keys.

The value isn't the diagram. It's one base_url, one key format, and cost tracking for free. Here's the stack and the five things that broke standing it up:
https://protolabs.studio/blog/self-hosting-a-litellm-gateway`;

async function resolveSurfaceId(payload: Payload, slug: string): Promise<string | number | null> {
  const res = await payload.find({
    collection: "surface-templates",
    where: { surface_id: { equals: slug } },
    limit: 1,
    depth: 0,
  });
  return res.docs.length > 0 ? res.docs[0].id : null;
}

export async function seedLitellmGateway(payload: Payload): Promise<void> {
  payload.logger.info("[seed-litellm-gateway] starting");

  const blogSurfaceId = await resolveSurfaceId(payload, "blog-opening");
  if (!blogSurfaceId) {
    payload.logger.error("[seed-litellm-gateway] blog-opening surface not found — run `pnpm seed` first");
    return;
  }

  const twitterSurfaceId = await resolveSurfaceId(payload, "twitter-single");

  const BODY_MD = await readFile(path.join(here, "litellm-gateway.body.md"), "utf-8");
  const body = await markdownToLexical(payload, BODY_MD);

  // ── Idea ──
  const ideaExisting = await payload.find({
    collection: "ideas",
    where: { title: { equals: BLOG_TITLE } },
    limit: 1,
  });
  let ideaId: string | number;
  if (ideaExisting.docs.length > 0) {
    ideaId = ideaExisting.docs[0].id;
    payload.logger.info(`[seed-litellm-gateway] idea exists: ${ideaId}`);
  } else {
    const idea = await payload.create({
      collection: "ideas",
      data: {
        title: BLOG_TITLE,
        idea_status: "promoted",
        source:
          "repo:protoLabsAI/gateway (private) — config.yaml + docs/user-access.md + the 'fix:' git history; the operational-layer post flagged in docs/explanation/portfolio.md",
        summary:
          "Show-the-work breakdown of the studio's self-hosted LiteLLM gateway: one OpenAI-compatible endpoint over local vLLM + Ollama + six cloud providers, Langfuse tracing, Infisical secret injection, budget-scoped virtual keys. The thesis is the collapse of provider sprawl into one base_url; the payload is five real failures from standing it up (wildcards leaking catalogs, openai/auto 404, os.environ resolution, hex-only passwords, Langfuse UTC/64-hex/callback landmines). Pattern-not-product: the gateway repo is private, so receipts are inline snippets, no repo link.",
        candidate_surfaces: [blogSurfaceId],
        tags: [
          { tag: "P2-show-the-work" },
          { tag: "litellm" },
          { tag: "gateway" },
          { tag: "self-hosting" },
          { tag: "vllm" },
          { tag: "langfuse" },
          { tag: "model-serving" },
        ],
      } as never,
    });
    ideaId = idea.id;
    payload.logger.info(`[seed-litellm-gateway] created idea: ${ideaId}`);
  }

  // ── Outline ──
  const outlineExisting = await payload.find({
    collection: "outlines",
    where: { title: { equals: BLOG_TITLE } },
    limit: 1,
  });
  let outlineId: string | number;
  if (outlineExisting.docs.length > 0) {
    outlineId = outlineExisting.docs[0].id;
    payload.logger.info(`[seed-litellm-gateway] outline exists: ${outlineId}`);
  } else {
    const outline = await payload.create({
      collection: "outlines",
      data: {
        title: BLOG_TITLE,
        outline_status: "locked",
        idea: ideaId,
        thesis:
          "A self-hosted LLM gateway's value isn't the architecture — it's collapsing every app's provider decision (SDK, key, base URL, cost meter) into one OpenAI-compatible endpoint. The honest teaching is the five failures that stood between the README and a working stack.",
        opening_move:
          "Without a gateway, every app that touches a model carries its own provider sprawl. The gateway collapses that into one base_url and one key format, and gives you cost tracking and traces for free. The happy-path README is the easy part — here's what broke.",
        beats: [
          { title: "The problem a gateway kills", notes: "Per-app provider sprawl vs. one base_url; change the model string, not the client." },
          { title: "The stack", notes: "LiteLLM proxy + vLLM/Ollama + six cloud providers + Langfuse + Infisical. The --served-model-name local trick; agents-as-models." },
          { title: "What actually broke", notes: "Wildcards leak catalogs; openai/auto 404s; os.environ only resolves if the var is really present; hex-only passwords; Langfuse UTC + 64-hex key + callback ordering." },
          { title: "Secrets without keys on disk", notes: "Infisical machine identity + `infisical run -- docker compose up`; os.environ/ reads at boot." },
          { title: "Access is scoped virtual keys", notes: "Master key stays in Infisical; per-user keys are budget/model/rate-scoped and expiring; Cloudflare tunnel + Access." },
          { title: "What to copy", notes: "Enumerate models, stable local name, hex passwords, inject secrets, scope virtual keys." },
        ],
        closing_turn:
          "The gateway is the least glamorous layer in the studio and the one every other repo leans on. One endpoint, one key format, cost and traces for free.",
        primary_surface: blogSurfaceId,
        target_length: "~1000 words (blog breakdown)",
      } as never,
    });
    outlineId = outline.id;
    payload.logger.info(`[seed-litellm-gateway] created outline: ${outlineId}`);
  }

  // ── Draft ──
  const draftExisting = await payload.find({
    collection: "drafts",
    where: { title: { equals: BLOG_TITLE } },
    limit: 1,
  });
  let draftId: string | number;
  if (draftExisting.docs.length > 0) {
    draftId = draftExisting.docs[0].id;
    payload.logger.info(`[seed-litellm-gateway] draft exists, skipping: ${draftId}`);
  } else {
    const draft = await payload.create({
      collection: "drafts",
      data: {
        title: BLOG_TITLE,
        draft_status: "locked",
        outline: outlineId,
        body,
        voice_spec_revision: "v5.0",
        // Model-drafted from the real gateway repo, operator-reviewed. Not a
        // line-by-line human rewrite; ai-draft-human-edited is the honest tag.
        ai_origin: "ai-draft-human-edited",
      } as never,
    });
    draftId = draft.id;
    payload.logger.info(`[seed-litellm-gateway] created draft: ${draftId}`);
  }

  // ── Blog Cut ──
  const blogCutTitle = `${BLOG_TITLE} — blog`;
  const blogCutExisting = await payload.find({
    collection: "cuts",
    where: { title: { equals: blogCutTitle } },
    limit: 1,
  });
  let blogCutId: string | number;
  if (blogCutExisting.docs.length > 0) {
    blogCutId = blogCutExisting.docs[0].id;
    payload.logger.info(`[seed-litellm-gateway] blog cut exists: ${blogCutId}`);
  } else {
    const blogCut = await payload.create({
      collection: "cuts",
      data: {
        title: blogCutTitle,
        cut_status: "approved",
        draft: draftId,
        surface: blogSurfaceId,
        content: "Full blog post — body rendered from draft.",
      } as never,
    });
    blogCutId = blogCut.id;
    payload.logger.info(`[seed-litellm-gateway] created blog cut: ${blogCutId}`);
  }

  // ── Blog Publication ──
  const pubExisting = await payload.find({
    collection: "publications",
    where: { slug: { equals: BLOG_SLUG } },
    limit: 1,
  });
  if (pubExisting.docs.length > 0) {
    const doc = pubExisting.docs[0] as { id: string | number; body_markdown?: string | null };
    if (!doc.body_markdown) {
      await payload.update({ collection: "publications", id: doc.id, data: { body_markdown: BODY_MD } as never });
      payload.logger.info(`[seed-litellm-gateway] backfilled body_markdown: ${doc.id}`);
    } else {
      payload.logger.info(`[seed-litellm-gateway] publication exists, skipping: ${doc.id}`);
    }
  } else {
    await payload.create({
      collection: "publications",
      data: {
        title: BLOG_TITLE,
        pub_status: "published",
        cut: blogCutId,
        channel: "blog",
        slug: BLOG_SLUG,
        excerpt: EXCERPT,
        body,
        body_markdown: BODY_MD,
        scheduled_date: PUBLISHED_AT,
        published_date: PUBLISHED_AT,
      } as never,
    });
    payload.logger.info(`[seed-litellm-gateway] created blog publication: slug=${BLOG_SLUG}`);
  }

  // ── Teaser: twitter Cut + Publication (the spoke to the deep dive) ──
  // pub_status stays "scheduled" — the operator posts it by hand and flips it to
  // "published". The copy lives on the Cut; edit it in the admin.
  if (twitterSurfaceId) {
    const teaserCutTitle = `${BLOG_TITLE} — teaser`;
    const teaserCutExisting = await payload.find({
      collection: "cuts",
      where: { title: { equals: teaserCutTitle } },
      limit: 1,
    });
    let teaserCutId: string | number;
    if (teaserCutExisting.docs.length > 0) {
      teaserCutId = teaserCutExisting.docs[0].id;
      payload.logger.info(`[seed-litellm-gateway] teaser cut exists: ${teaserCutId}`);
    } else {
      const teaserCut = await payload.create({
        collection: "cuts",
        data: {
          title: teaserCutTitle,
          cut_status: "approved",
          draft: draftId,
          surface: twitterSurfaceId,
          content: TEASER,
        } as never,
      });
      teaserCutId = teaserCut.id;
      payload.logger.info(`[seed-litellm-gateway] created teaser cut: ${teaserCutId}`);
    }

    const teaserPubExisting = await payload.find({
      collection: "publications",
      where: { slug: { equals: TWITTER_SLUG } },
      limit: 1,
    });
    if (teaserPubExisting.docs.length > 0) {
      payload.logger.info(
        `[seed-litellm-gateway] teaser publication exists, skipping: ${teaserPubExisting.docs[0].id}`,
      );
    } else {
      await payload.create({
        collection: "publications",
        data: {
          title: `${BLOG_TITLE} — teaser`,
          pub_status: "scheduled",
          cut: teaserCutId,
          channel: "twitter",
          slug: TWITTER_SLUG,
          scheduled_date: PUBLISHED_AT,
        } as never,
      });
      payload.logger.info(`[seed-litellm-gateway] created teaser publication: slug=${TWITTER_SLUG}`);
    }
  }

  payload.logger.info("[seed-litellm-gateway] done");
}
