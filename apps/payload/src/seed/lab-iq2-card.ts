/**
 * Seed the "2-bit MoE on one 16 GB card" breakdown into the content pipeline.
 *
 * The editorial half of the lab experiment `iq2-quant-holds-on-a6000` (#368).
 * Reworked from blog draft #355: the original framing (Ornith-35B-IQ2 beats a
 * bf16 9B) didn't match the measured data — the real finding lives in
 * avaLab/experiments/gguf-vs-fp8, where a 2-bit IQ2_M quant of Qwen3.6-35B-A3B
 * ties Q4_K_M on the quality probe and stays viable for agentic work in ~15 GB.
 *
 * Creates the chain Idea -> Outline -> Draft -> blog Cut -> Publication. The
 * publication slug matches the experiment's `related_publication`, so once this
 * seeds, /lab/experiments/iq2-quant-holds-on-a6000 links to the write-up.
 *
 * Body lives in a sibling .md (lab-iq2-card.body.md) — dense with backticks and
 * model names a template literal would force us to escape. Idempotent: skips any
 * record whose title (or slug for the publication) already exists; a published
 * body is the source of truth and is never overwritten.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Payload } from "payload";

import { markdownToLexical } from "./lib/markdown";

const here = path.dirname(fileURLToPath(import.meta.url));

// Published the day the rework landed.
const PUBLISHED_AT = "2026-06-30T09:00:00.000Z";

// Sentence case per the voice rule; model names keep their casing.
const BLOG_TITLE = "Under a 16 GB ceiling, a 2-bit big MoE beats a small model at full precision";
const BLOG_SLUG = "low-bit-moe-16gb-card";

const EXCERPT =
  "On one 16 GB card the model that does real agentic work is a 2-bit quant of a 35B MoE, not a small model at full precision. IQ2_M ties Q4_K_M on the quality probe (10/10) and routes tools where the small models can't. The catch: the same MoE at INT4 on a different engine fell apart, so the quant method and the engine carry as much weight as the bit count.";

async function resolveSurfaceId(payload: Payload, slug: string): Promise<string | number | null> {
  const res = await payload.find({
    collection: "surface-templates",
    where: { surface_id: { equals: slug } },
    limit: 1,
    depth: 0,
  });
  return res.docs.length > 0 ? res.docs[0].id : null;
}

export async function seedLabIq2Card(payload: Payload): Promise<void> {
  payload.logger.info("[seed-lab-iq2-card] starting");

  const blogSurfaceId = await resolveSurfaceId(payload, "blog-opening");
  if (!blogSurfaceId) {
    payload.logger.error("[seed-lab-iq2-card] blog-opening surface not found — run the voice seed first");
    return;
  }

  const BODY_MD = await readFile(path.join(here, "lab-iq2-card.body.md"), "utf-8");
  const body = await markdownToLexical(payload, BODY_MD);

  // ── Idea ──
  const ideaExisting = await payload.find({ collection: "ideas", where: { title: { equals: BLOG_TITLE } }, limit: 1 });
  let ideaId: string | number;
  if (ideaExisting.docs.length > 0) {
    ideaId = ideaExisting.docs[0].id;
    payload.logger.info(`[seed-lab-iq2-card] idea exists: ${ideaId}`);
  } else {
    const idea = await payload.create({
      collection: "ideas",
      data: {
        title: BLOG_TITLE,
        idea_status: "promoted",
        source: "avaLab/experiments/gguf-vs-fp8 — IQ2_M vs Q4_K_M quality probe + smoke profile on the A6000; reworked from blog draft #355",
        summary:
          "On a single 16 GB card, a 2-bit IQ2_M quant of a 35B-A3B MoE ties its Q4_K_M sibling on the quality probe (10/10) and keeps agentic behavior intact (8/10 coding, 47/54 FC, 142 tok/s, 15.4 GB). The small full-precision models that fit beside it can't tool-route. Honest limit: INT4 of the same MoE on the Blackwell vLLM path was unstable — quant method + engine matter as much as bit count.",
        candidate_surfaces: [blogSurfaceId],
        tags: [
          { tag: "P1-show-the-work" },
          { tag: "quantization" },
          { tag: "mixture-of-experts" },
          { tag: "llama-cpp" },
          { tag: "single-card" },
          { tag: "lab" },
        ],
      } as never,
    });
    ideaId = idea.id;
    payload.logger.info(`[seed-lab-iq2-card] created idea: ${ideaId}`);
  }

  // ── Outline ──
  const outlineExisting = await payload.find({ collection: "outlines", where: { title: { equals: BLOG_TITLE } }, limit: 1 });
  let outlineId: string | number;
  if (outlineExisting.docs.length > 0) {
    outlineId = outlineExisting.docs[0].id;
    payload.logger.info(`[seed-lab-iq2-card] outline exists: ${outlineId}`);
  } else {
    const outline = await payload.create({
      collection: "outlines",
      data: {
        title: BLOG_TITLE,
        outline_status: "locked",
        idea: ideaId,
        thesis:
          "Under a hard VRAM ceiling, the largest MoE your card holds at a low bit beats a small model at full precision for agentic work — because MoE sparsity dilutes the quant error and shrinks the KV cache, and the small models can't tool-route. Gate the low-bit quant with a probe first; the win is path-specific (IQ2_M GGUF on llama.cpp held where INT4 on vLLM didn't).",
        opening_move:
          "You have one card and ~16 GB of headroom. The reflex is a small model at full precision. We tested that on ava and it lost to a 2-bit quant of a 35B MoE.",
        beats: [
          { title: "The reflex and the ceiling", notes: "16 GB budget; instinct says small + full precision. We tested it." },
          { title: "The probe", notes: "12-item discriminator; IQ2_M ties Q4_K_M 10/10, agentic intact at 15.4 GB." },
          { title: "Why a 2-bit big model holds", notes: "3B active params dilute quant error; MoE KV cache is tiny — long ctx fits one card." },
          { title: "The small models can't do the job", notes: "gemma-3-1b 19% tool-correct; the real comparison is big-2-bit vs small-fits-beside-it." },
          { title: "Where it breaks", notes: "INT4-on-Blackwell unstable (router precision); MTP-on-MoE −40% FC. Quant method + engine matter." },
          { title: "The take", notes: "Biggest MoE at low bit, gated by a probe + tool-call smoke test." },
        ],
        closing_turn:
          "Reach for the biggest MoE your card holds at low bit, gate it with a probe, and don't trust the bit count alone. Full bench in avaLab/experiments/gguf-vs-fp8; the board is at /lab.",
        primary_surface: blogSurfaceId,
        target_length: "~900 words (blog breakdown)",
      } as never,
    });
    outlineId = outline.id;
    payload.logger.info(`[seed-lab-iq2-card] created outline: ${outlineId}`);
  }

  // ── Draft ──
  const draftExisting = await payload.find({ collection: "drafts", where: { title: { equals: BLOG_TITLE } }, limit: 1 });
  let draftId: string | number;
  if (draftExisting.docs.length > 0) {
    draftId = draftExisting.docs[0].id;
    payload.logger.info(`[seed-lab-iq2-card] draft exists, skipping: ${draftId}`);
  } else {
    const draft = await payload.create({
      collection: "drafts",
      data: {
        title: BLOG_TITLE,
        draft_status: "locked",
        outline: outlineId,
        body,
        voice_spec_revision: "v5.0",
        // Model-drafted against the avaLab measured data, operator-reviewed.
        ai_origin: "ai-draft-human-edited",
      } as never,
    });
    draftId = draft.id;
    payload.logger.info(`[seed-lab-iq2-card] created draft: ${draftId}`);
  }

  // ── Blog Cut ──
  const blogCutTitle = `${BLOG_TITLE} — blog`;
  const blogCutExisting = await payload.find({ collection: "cuts", where: { title: { equals: blogCutTitle } }, limit: 1 });
  let blogCutId: string | number;
  if (blogCutExisting.docs.length > 0) {
    blogCutId = blogCutExisting.docs[0].id;
    payload.logger.info(`[seed-lab-iq2-card] blog cut exists: ${blogCutId}`);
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
    payload.logger.info(`[seed-lab-iq2-card] created blog cut: ${blogCutId}`);
  }

  // ── Blog Publication ──
  const pubExisting = await payload.find({ collection: "publications", where: { slug: { equals: BLOG_SLUG } }, limit: 1 });
  if (pubExisting.docs.length > 0) {
    const doc = pubExisting.docs[0] as { id: string | number; body_markdown?: string | null };
    if (!doc.body_markdown) {
      await payload.update({ collection: "publications", id: doc.id, data: { body_markdown: BODY_MD } as never });
      payload.logger.info(`[seed-lab-iq2-card] backfilled body_markdown: ${doc.id}`);
    } else {
      payload.logger.info(`[seed-lab-iq2-card] publication exists, skipping: ${doc.id}`);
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
    payload.logger.info(`[seed-lab-iq2-card] created blog publication: slug=${BLOG_SLUG}`);
  }
}
