/**
 * Seed the "Ornith-1.0 self-scaffolding RL" breakdown into the content pipeline.
 *
 * A breakdown of *why* Ornith-1.0 (DeepReinforce, MIT) is the best agentic model
 * we've measured on the heavy rig. Thesis: the architecture is ordinary; the
 * training is the story — self-scaffolding RL optimizes the agent's orchestration
 * (the scaffold), not just the answer, anchored on an immutable reward boundary.
 * Receipts: our own quant + eval numbers, measured on 2x RTX PRO 6000 Blackwell.
 *
 * Creates the chain Idea -> Outline -> Draft -> blog Cut -> Publication, plus a
 * twitter teaser + a Hugging Face spoke (both scheduled; operator posts by hand).
 *
 * Body lives in a sibling .md file (ornith-scaffolding.body.md) — dense with
 * backticks and tables — read with fs and converted to Lexical via markdownToLexical.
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

const PUBLISHED_AT = "2026-06-30T09:00:00.000Z";

// Sentence case per the voice rule; model/product names keep their casing.
const BLOG_TITLE =
  "It learned the scaffold, not just the answer: why Ornith-1.0 is our best agentic model";
const BLOG_SLUG = "ornith-self-scaffolding-rl-agentic";

const EXCERPT =
  "Ornith-1.0-35B beats Qwen3.5-397B on Terminal-Bench with ~11× fewer parameters and the same base family. The difference is a training method that treats the agent's orchestration as a learnable object. Here's how self-scaffolding RL works, why it transfers to agentic work, and what survived our quant + eval gauntlet.";

// Teaser — one claim + the link to the deep dive.
const TWITTER_SLUG = `${BLOG_SLUG}-twitter`;
const TEASER = `Ornith-1.0-35B beats Qwen3.5-397B on Terminal-Bench 2.1: 64.2 vs 53.5, same base family, ~11× fewer parameters.

Scale didn't do that. The training did. It optimizes the agent's scaffold — its orchestration — not just the final answer. Breakdown:
https://protolabs.studio/blog/ornith-self-scaffolding-rl-agentic`;

// Hugging Face spoke — the practitioner beachhead. Quant + eval + spec-decode angle.
const HF_SLUG = `${BLOG_SLUG}-huggingface`;
const HF_POST = `Ornith-1.0-35B (DeepReinforce, MIT) is the best agentic tool-caller we've benchmarked on the heavy rig. On our claw-eval harness the FP8 build scored 0.741 — 35/35 tasks, 0 errors — ahead of every size peer we've run.

Why it's interesting: the architecture is ordinary, the training isn't. Self-scaffolding RL treats the model's *scaffold* (its decompose/tool-order/recover/verify orchestration) as a learnable object that co-evolves with the policy, with reward propagated to both the scaffold and the solution — anchored on a reward boundary the model can't cross. Agentic work is orchestration, so optimizing the orchestration is what transfers.

The skill is baked deep: our static FP8 is parity-verified, and a 2-bit IQ2_M (12 GB) holds claw ≈ 0.76. We also grafted MTP + EAGLE-3 heads onto the 9B (75 → 138.8 tok/s, lossless) and published the head.

Quant + the 9B-MTP head: huggingface.co/protoLabsAI
Breakdown: https://protolabs.studio/blog/ornith-self-scaffolding-rl-agentic`;

async function resolveSurfaceId(payload: Payload, slug: string): Promise<string | number | null> {
  const res = await payload.find({
    collection: "surface-templates",
    where: { surface_id: { equals: slug } },
    limit: 1,
    depth: 0,
  });
  return res.docs.length > 0 ? res.docs[0].id : null;
}

export async function seedOrnithScaffolding(payload: Payload): Promise<void> {
  payload.logger.info("[seed-ornith-scaffolding] starting");

  const blogSurfaceId = await resolveSurfaceId(payload, "blog-opening");
  if (!blogSurfaceId) {
    payload.logger.error("[seed-ornith-scaffolding] blog-opening surface not found — run `pnpm seed` first");
    return;
  }

  const twitterSurfaceId = await resolveSurfaceId(payload, "twitter-single");
  const huggingfaceSurfaceId = await resolveSurfaceId(payload, "huggingface-post");

  const BODY_MD = await readFile(path.join(here, "ornith-scaffolding.body.md"), "utf-8");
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
    payload.logger.info(`[seed-ornith-scaffolding] idea exists: ${ideaId}`);
  } else {
    const idea = await payload.create({
      collection: "ideas",
      data: {
        title: BLOG_TITLE,
        idea_status: "promoted",
        source:
          "DeepReinforce Ornith-1.0 release (MIT); our daily-driver 35B on the heavy rig, quantized + benchmarked four ways. https://deep-reinforce.com/ornith_1_0.html",
        summary:
          "Why Ornith-1.0-35B is our best agentic model: self-scaffolding RL optimizes the agent's orchestration (the scaffold), not just the answer, anchored on an immutable reward boundary. It tops Terminal-Bench at ~11x fewer params than a same-family giant. Receipts are our own quant + claw-eval numbers.",
        candidate_surfaces: [blogSurfaceId],
        tags: [
          { tag: "P1-show-the-work" },
          { tag: "findings-to-steal" },
          { tag: "ornith" },
          { tag: "reinforcement-learning" },
          { tag: "agentic" },
          { tag: "quantization" },
        ],
      } as never,
    });
    ideaId = idea.id;
    payload.logger.info(`[seed-ornith-scaffolding] created idea: ${ideaId}`);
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
    payload.logger.info(`[seed-ornith-scaffolding] outline exists: ${outlineId}`);
  } else {
    const outline = await payload.create({
      collection: "outlines",
      data: {
        title: BLOG_TITLE,
        outline_status: "locked",
        idea: ideaId,
        thesis:
          "Ornith-1.0's agentic edge comes from self-scaffolding RL — optimizing the orchestration the model wraps around a task, not just the final answer, on a reward boundary the model can't cross. The pattern is stealable; the immutable boundary is the hard part.",
        opening_move:
          "Ornith-1.0-35B scores 64.2 on Terminal-Bench 2.1; Qwen3.5-397B scores 53.5. Same base family, ~11× fewer parameters. Scale didn't do that — the training did.",
        beats: [
          { title: "One number makes the argument", notes: "64.2 vs 53.5, same family, 11x fewer params. Training, not scale." },
          { title: "Optimize the orchestration", notes: "Self-scaffolding RL: scaffold as a learnable object, reward to both stages. Agentic work is orchestration." },
          { title: "The immutable boundary", notes: "Reward integrity: fixed outer boundary + deterministic monitor (exclude from advantage) + frozen-judge veto." },
          { title: "Staleness-weighted pipeline GRPO", notes: "Async rollouts go off-policy; age-weight + drop stale tokens to keep long-horizon training stable." },
          { title: "What we found", notes: "claw 0.741 (35/35, 0 err); FP8 parity; 2-bit IQ2_M holds 0.76; MTP/EAGLE-3 lossless on 9B." },
          { title: "The steal", notes: "Learnable orchestration + reward to both + an uncrossable boundary. Next: a boundary that's immutable by construction." },
        ],
        closing_turn:
          "Architecture + training are DeepReinforce's (MIT); the quant and eval numbers are ours, reproducible from the lab. Make the orchestration learnable and anchor it on a boundary the model can't cross.",
        primary_surface: blogSurfaceId,
        target_length: "~1,100 words (blog breakdown)",
      } as never,
    });
    outlineId = outline.id;
    payload.logger.info(`[seed-ornith-scaffolding] created outline: ${outlineId}`);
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
    payload.logger.info(`[seed-ornith-scaffolding] draft exists, skipping: ${draftId}`);
  } else {
    const draft = await payload.create({
      collection: "drafts",
      data: {
        title: BLOG_TITLE,
        draft_status: "locked",
        outline: outlineId,
        body,
        voice_spec_revision: "v5.0",
        ai_origin: "ai-draft-human-edited",
      } as never,
    });
    draftId = draft.id;
    payload.logger.info(`[seed-ornith-scaffolding] created draft: ${draftId}`);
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
    payload.logger.info(`[seed-ornith-scaffolding] blog cut exists: ${blogCutId}`);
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
    payload.logger.info(`[seed-ornith-scaffolding] created blog cut: ${blogCutId}`);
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
      payload.logger.info(`[seed-ornith-scaffolding] backfilled body_markdown: ${doc.id}`);
    } else {
      payload.logger.info(`[seed-ornith-scaffolding] publication exists, skipping: ${doc.id}`);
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
    payload.logger.info(`[seed-ornith-scaffolding] created blog publication: slug=${BLOG_SLUG}`);
  }

  // ── Teaser: twitter Cut + Publication (scheduled; operator posts by hand) ──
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
      payload.logger.info(`[seed-ornith-scaffolding] teaser cut exists: ${teaserCutId}`);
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
      payload.logger.info(`[seed-ornith-scaffolding] created teaser cut: ${teaserCutId}`);
    }

    const teaserPubExisting = await payload.find({
      collection: "publications",
      where: { slug: { equals: TWITTER_SLUG } },
      limit: 1,
    });
    if (teaserPubExisting.docs.length > 0) {
      payload.logger.info(
        `[seed-ornith-scaffolding] teaser publication exists, skipping: ${teaserPubExisting.docs[0].id}`,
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
      payload.logger.info(`[seed-ornith-scaffolding] created teaser publication: slug=${TWITTER_SLUG}`);
    }
  }

  // ── Hugging Face spoke: Cut + Publication (scheduled; operator posts by hand) ──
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
      payload.logger.info(`[seed-ornith-scaffolding] hugging face cut exists: ${hfCutId}`);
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
      payload.logger.info(`[seed-ornith-scaffolding] created hugging face cut: ${hfCutId}`);
    }

    const hfPubExisting = await payload.find({
      collection: "publications",
      where: { slug: { equals: HF_SLUG } },
      limit: 1,
    });
    if (hfPubExisting.docs.length > 0) {
      payload.logger.info(
        `[seed-ornith-scaffolding] hugging face publication exists, skipping: ${hfPubExisting.docs[0].id}`,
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
      payload.logger.info(`[seed-ornith-scaffolding] created hugging face publication: slug=${HF_SLUG}`);
    }
  }

  payload.logger.info("[seed-ornith-scaffolding] done");
}
