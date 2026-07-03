/**
 * Seed the "set up your own LLM gateway" tutorial into the /learn surface (ADR 0008).
 *
 * The teaching-voice companion to the peer-voice blog breakdown
 * (seed/litellm-gateway.ts). The blog covers WHY each choice is right; this
 * walks the reader through building a working LiteLLM gateway from nothing.
 * The two cross-link: blog body -> this guide, this guide -> blog.
 *
 * Body authored in Markdown (litellm-gateway-learn.body.md), converted via
 * markdownToLexical. No real endpoint in the copy — every URL is the reader's
 * own localhost:4000, which is the stock LiteLLM port, not ours.
 *
 * Idempotent: skips on existing slug; never overwrites a published body.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Payload } from "payload";

import { markdownToLexical } from "./lib/markdown";

const here = path.dirname(fileURLToPath(import.meta.url));

const SLUG = "set-up-your-own-llm-gateway";
const TITLE = "Set up your own LLM gateway";
const PUBLISHED_AT = "2026-07-01T09:30:00.000Z";

const EXCERPT =
  "One OpenAI-compatible endpoint in front of every model you use, local and cloud. Build a working LiteLLM gateway from nothing — config, container, first call, local inference, tracing, and scoped keys — in about twenty minutes.";

export async function seedLitellmGatewayLearn(payload: Payload): Promise<void> {
  payload.logger.info("[seed-litellm-gateway-learn] starting");

  const BODY_MD = await readFile(path.join(here, "litellm-gateway-learn.body.md"), "utf-8");

  const existing = await payload.find({
    collection: "tutorials",
    where: { slug: { equals: SLUG } },
    limit: 1,
  });
  if (existing.docs.length > 0) {
    const doc = existing.docs[0] as { id: string | number; body_markdown?: string | null };
    if (!doc.body_markdown) {
      await payload.update({ collection: "tutorials", id: doc.id, data: { body_markdown: BODY_MD } as never });
      payload.logger.info(`[seed-litellm-gateway-learn] backfilled body_markdown: ${doc.id}`);
    } else {
      payload.logger.info(`[seed-litellm-gateway-learn] exists, skipping: ${doc.id}`);
    }
    return;
  }

  const body = await markdownToLexical(payload, BODY_MD);
  await payload.create({
    collection: "tutorials",
    data: {
      title: TITLE,
      slug: SLUG,
      // Published to pair with the live blog breakdown (operator asked for the
      // learn guide to ship alongside it). Flip in admin if it needs to hold.
      pub_status: "published",
      access: "free",
      difficulty: "intermediate",
      est_time: "20 min",
      series: "LLM gateway",
      order: 1,
      prerequisites:
        "Docker with Compose\nAt least one model source — a cloud API key, or a local runtime (vLLM/Ollama) already serving a model\nComfortable calling an HTTP API from your language of choice",
      excerpt: EXCERPT,
      body,
      body_markdown: BODY_MD,
      published_date: PUBLISHED_AT,
    } as never,
  });
  payload.logger.info(`[seed-litellm-gateway-learn] created tutorial: slug=${SLUG}`);
}
