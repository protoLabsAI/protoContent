/**
 * Seed the "fusion on your own gateway" breakdown into the content pipeline.
 *
 * A breakdown of OpenRouter's Fusion, rebuilt on our own LiteLLM gateway. Thesis:
 * the gain is the judged synthesis over diverse samples, not the model zoo — so
 * we built judged self-consistency on one strong local model (a ~360-line
 * CustomLLM provider) and shipped a benchmark to decide whether a diverse panel
 * was ever worth the 4-5x cost. Receipts: the public `fusion-gateway` repo.
 *
 * Creates the chain Idea -> Outline -> Draft -> blog Cut -> Publication, plus a
 * twitter teaser Cut + Publication (scheduled, operator posts by hand).
 *
 * The body is authored in Markdown and converted to Lexical via markdownToLexical.
 * Unlike the other seeds the body lives in a sibling .md file (fusion-gateway.body.md)
 * rather than an inline template literal — the post is dense with backticks and a
 * code-fence diagram, which a template literal would force us to escape. Read it
 * with fs the same way seed/voice.ts reads its spec files.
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

// "We just set up Fusion on the gateway" — published the day the work landed.
const PUBLISHED_AT = "2026-06-29T09:00:00.000Z";

// Sentence case per the voice rule; product names (OpenRouter, Fusion, LiteLLM) keep their casing.
const BLOG_TITLE =
  "We built OpenRouter's Fusion on our own LiteLLM gateway — here's the due diligence first";
const BLOG_SLUG = "fusion-on-your-own-litellm-gateway";

const EXCERPT =
  "Multi-model deliberation looks magic on the benchmark slide. The 2025–2026 literature says the magic is the synthesis step, not the model zoo. So we built the cheap version, on our own gateway, and benchmarked whether diversity was even worth it.";

// Teaser — the spoke that drives to the deep dive. One claim + the link.
const TWITTER_SLUG = `${BLOG_SLUG}-twitter`;
const TEASER = `OpenRouter's Fusion fans your prompt out to a panel of models and has a judge synthesize one answer. The research says the gain is the synthesis over diverse samples, not the model zoo — and mixing weaker models often hurts. So we built the cheap version on our own gateway and benchmarked it:
https://protolabs.studio/blog/fusion-on-your-own-litellm-gateway`;

// Hugging Face spoke — the practitioner beachhead. Local-inference angle + the arXiv ref the HF crowd checks.
const HF_SLUG = `${BLOG_SLUG}-huggingface`;
const HF_POST = `Built OpenRouter's Fusion on our own LiteLLM gateway, then benchmarked whether it earned its cost.

The detail that decides the design: in OpenRouter's own numbers, fusing a model with itself still gained ~6.7 points. So the engine is the judge synthesizing over diverse samples, not the mix of models. Self-MoA ("Rethinking Mixture-of-Agents", arXiv 2502.00674) backs it — aggregating samples from one strong model beats mixing in weaker ones, which usually dilutes quality.

That maps cleanly onto local inference. A multi-model panel means holding N models resident, a non-starter on one shared card. Judged self-consistency needs only one, and ours already runs as two load-balanced replicas, so the samples spread across both GPUs for free.

~360-line CustomLLM provider, every sub-call looped back through the gateway so it keeps routing, fallbacks, and cost tracking, and a 29-prompt blind-ranked benchmark with an explicit ship rule. All MIT.

Breakdown: https://protolabs.studio/blog/fusion-on-your-own-litellm-gateway
Code: https://github.com/protoLabsAI/fusion-gateway`;

async function resolveSurfaceId(payload: Payload, slug: string): Promise<string | number | null> {
  const res = await payload.find({
    collection: "surface-templates",
    where: { surface_id: { equals: slug } },
    limit: 1,
    depth: 0,
  });
  return res.docs.length > 0 ? res.docs[0].id : null;
}

export async function seedFusionGateway(payload: Payload): Promise<void> {
  payload.logger.info("[seed-fusion-gateway] starting");

  const blogSurfaceId = await resolveSurfaceId(payload, "blog-opening");
  if (!blogSurfaceId) {
    payload.logger.error("[seed-fusion-gateway] blog-opening surface not found — run `pnpm seed` first");
    return;
  }

  const twitterSurfaceId = await resolveSurfaceId(payload, "twitter-single");
  const huggingfaceSurfaceId = await resolveSurfaceId(payload, "huggingface-post");

  const BODY_MD = await readFile(path.join(here, "fusion-gateway.body.md"), "utf-8");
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
    payload.logger.info(`[seed-fusion-gateway] idea exists: ${ideaId}`);
  } else {
    const idea = await payload.create({
      collection: "ideas",
      data: {
        title: BLOG_TITLE,
        idea_status: "promoted",
        source:
          "OpenRouter Fusion launch + the 2025–2026 mixture-of-agents / self-consistency literature; built and benchmarked on our own LiteLLM gateway",
        summary:
          "Breakdown of OpenRouter Fusion, rebuilt on our gateway. Thesis: the gain is the judged synthesis over diverse samples, not mixing different models — and mixing weaker models often hurts (Self-MoA). So we built judged self-consistency on one strong local model and gated a diverse panel behind a benchmark. Receipts: the MIT fusion-gateway repo (provider + config + bench harness).",
        candidate_surfaces: [blogSurfaceId],
        tags: [
          { tag: "P1-show-the-work" },
          { tag: "litellm" },
          { tag: "mixture-of-agents" },
          { tag: "self-moa" },
          { tag: "gateway" },
          { tag: "self-hosting" },
        ],
      } as never,
    });
    ideaId = idea.id;
    payload.logger.info(`[seed-fusion-gateway] created idea: ${ideaId}`);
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
    payload.logger.info(`[seed-fusion-gateway] outline exists: ${outlineId}`);
  } else {
    const outline = await payload.create({
      collection: "outlines",
      data: {
        title: BLOG_TITLE,
        outline_status: "locked",
        idea: ideaId,
        thesis:
          "Fusion's gain comes from the judge synthesizing over diverse samples, not from mixing different models — so judged self-consistency on one strong model captures most of it at a fraction of the cost, and you should benchmark a diverse panel before paying for it.",
        opening_move:
          "OpenRouter's Fusion fans a prompt out to a panel and has a judge write one answer. The tell is that fusing a model with itself still gains ~6.7 points — the synthesis is the engine. So before aliasing a 4-5x cost multiplier into prod, we did the due-diligence and built the cheap version.",
        beats: [
          { title: "The pitch, and the reflex", notes: "Fusion is clean; the reflex is to just alias it. We checked first." },
          { title: "What the research says", notes: "Self-MoA > mixed MoA; synthesis is the engine; extra samples plateau and cost scales." },
          { title: "Why building beat buying", notes: "No vendor markup; our fan-out is VRAM-bound, so self-consistency on one resident model fits the hardware." },
          { title: "The build", notes: "CustomLLM provider, loopback through /v1, judge at T=0, recursion guard, single-candidate short-circuit." },
          { title: "Measure, don't trust", notes: "A 29-prompt blind-ranked bench with an explicit ship rule for diverse vs self-moa." },
          { title: "What to copy", notes: "Self-MoA first, gate behind an alias, loop back through the gateway, benchmark diversity." },
        ],
        closing_turn:
          "The code is MIT at fusion-gateway. 'More models' is a hypothesis, not a feature — benchmark it before you pay for it.",
        primary_surface: blogSurfaceId,
        target_length: "~750 words (blog breakdown)",
      } as never,
    });
    outlineId = outline.id;
    payload.logger.info(`[seed-fusion-gateway] created outline: ${outlineId}`);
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
    payload.logger.info(`[seed-fusion-gateway] draft exists, skipping: ${draftId}`);
  } else {
    const draft = await payload.create({
      collection: "drafts",
      data: {
        title: BLOG_TITLE,
        draft_status: "locked",
        outline: outlineId,
        body,
        voice_spec_revision: "v5.0",
        // Model-drafted, operator-reviewed (number corrections + sentence-case title);
        // not a line-by-line human rewrite. ai-draft-human-edited is the honest tag.
        ai_origin: "ai-draft-human-edited",
      } as never,
    });
    draftId = draft.id;
    payload.logger.info(`[seed-fusion-gateway] created draft: ${draftId}`);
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
    payload.logger.info(`[seed-fusion-gateway] blog cut exists: ${blogCutId}`);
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
    payload.logger.info(`[seed-fusion-gateway] created blog cut: ${blogCutId}`);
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
      payload.logger.info(`[seed-fusion-gateway] backfilled body_markdown: ${doc.id}`);
    } else {
      payload.logger.info(`[seed-fusion-gateway] publication exists, skipping: ${doc.id}`);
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
    payload.logger.info(`[seed-fusion-gateway] created blog publication: slug=${BLOG_SLUG}`);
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
      payload.logger.info(`[seed-fusion-gateway] teaser cut exists: ${teaserCutId}`);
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
      payload.logger.info(`[seed-fusion-gateway] created teaser cut: ${teaserCutId}`);
    }

    const teaserPubExisting = await payload.find({
      collection: "publications",
      where: { slug: { equals: TWITTER_SLUG } },
      limit: 1,
    });
    if (teaserPubExisting.docs.length > 0) {
      payload.logger.info(
        `[seed-fusion-gateway] teaser publication exists, skipping: ${teaserPubExisting.docs[0].id}`,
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
      payload.logger.info(`[seed-fusion-gateway] created teaser publication: slug=${TWITTER_SLUG}`);
    }
  }

  // ── Hugging Face spoke: Cut + Publication (the practitioner beachhead) ──
  // pub_status stays "scheduled" — HF isn't a Postiz provider, so the operator
  // posts it by hand on the org and flips it to "published". Copy lives on the Cut.
  if (huggingfaceSurfaceId) {
    const hfCutTitle = `${BLOG_TITLE} — hugging face`;
    const hfCutExisting = await payload.find({
      collection: "cuts",
      where: { title: { equals: hfCutTitle } },
      limit: 1,
    });
    let hfCutId: string | number;
    if (hfCutExisting.docs.length > 0) {
      hfCutId = hfCutExisting.docs[0].id;
      payload.logger.info(`[seed-fusion-gateway] hugging face cut exists: ${hfCutId}`);
    } else {
      const hfCut = await payload.create({
        collection: "cuts",
        data: {
          title: hfCutTitle,
          cut_status: "approved",
          draft: draftId,
          surface: huggingfaceSurfaceId,
          content: HF_POST,
        } as never,
      });
      hfCutId = hfCut.id;
      payload.logger.info(`[seed-fusion-gateway] created hugging face cut: ${hfCutId}`);
    }

    const hfPubExisting = await payload.find({
      collection: "publications",
      where: { slug: { equals: HF_SLUG } },
      limit: 1,
    });
    if (hfPubExisting.docs.length > 0) {
      payload.logger.info(
        `[seed-fusion-gateway] hugging face publication exists, skipping: ${hfPubExisting.docs[0].id}`,
      );
    } else {
      await payload.create({
        collection: "publications",
        data: {
          title: `${BLOG_TITLE} — hugging face`,
          pub_status: "scheduled",
          cut: hfCutId,
          channel: "huggingface",
          slug: HF_SLUG,
          scheduled_date: PUBLISHED_AT,
        } as never,
      });
      payload.logger.info(`[seed-fusion-gateway] created hugging face publication: slug=${HF_SLUG}`);
    }
  }

  payload.logger.info("[seed-fusion-gateway] done");
}
