/**
 * Seed the "run Claude Code on your own model" tutorial into the /learn surface (ADR 0008).
 *
 * Sequel to seed/litellm-gateway-learn.ts (series "LLM gateway", order 2): that guide stands
 * up the proxy and calls it from OpenAI clients; this one points Claude Code (an
 * Anthropic-protocol agent) at the same proxy through a one-word launcher. The two cross-link.
 * Spec: protoLabsAI/protoContent#628.
 *
 * Body authored in Markdown (claude-code-gateway-learn.body.md), converted via
 * markdownToLexical. Every command in it was run and every output block is captured output.
 * No credential in the copy: the key step uses `<your-gateway-key>`.
 *
 * Idempotent: skips on existing slug; never overwrites a published body.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Payload } from "payload";

import { markdownToLexical } from "./lib/markdown";

const here = path.dirname(fileURLToPath(import.meta.url));

const SLUG = "run-claude-code-on-your-own-model";
const TITLE = "Run Claude Code on your own model: LiteLLM + a one-word alias";
const PUBLISHED_AT = "2026-10-20T09:30:00.000Z";

const EXCERPT =
  "Point Claude Code at your own LiteLLM gateway and model with a one-word launcher, while your normal `claude` keeps its claude.ai login. Probe /v1/messages, read the real limits, keep the key in the Keychain, then run a real tool call — plus the things that bite on both sides.";

export async function seedClaudeCodeGatewayLearn(payload: Payload): Promise<void> {
  payload.logger.info("[seed-claude-code-gateway-learn] starting");

  const BODY_MD = await readFile(path.join(here, "claude-code-gateway-learn.body.md"), "utf-8");

  const existing = await payload.find({
    collection: "tutorials",
    where: { slug: { equals: SLUG } },
    limit: 1,
  });
  if (existing.docs.length > 0) {
    const doc = existing.docs[0] as { id: string | number; body_markdown?: string | null };
    if (!doc.body_markdown) {
      await payload.update({ collection: "tutorials", id: doc.id, data: { body_markdown: BODY_MD } as never });
      payload.logger.info(`[seed-claude-code-gateway-learn] backfilled body_markdown: ${doc.id}`);
    } else {
      payload.logger.info(`[seed-claude-code-gateway-learn] exists, skipping: ${doc.id}`);
    }
    return;
  }

  const body = await markdownToLexical(payload, BODY_MD);
  await payload.create({
    collection: "tutorials",
    data: {
      title: TITLE,
      slug: SLUG,
      // Held as draft until review (Josh). Flip to "published" in admin, or here + re-seed.
      pub_status: "draft",
      access: "free",
      difficulty: "intermediate",
      est_time: "20 min",
      series: "LLM gateway",
      order: 2,
      prerequisites:
        "A running LiteLLM proxy and a virtual key (see Set up your own LLM gateway)\nA tool-calling model behind it\nClaude Code installed\nmacOS for the Keychain step (Linux: secret-tool or pass)",
      excerpt: EXCERPT,
      body,
      body_markdown: BODY_MD,
      published_date: PUBLISHED_AT,
    } as never,
  });
  payload.logger.info(`[seed-claude-code-gateway-learn] created tutorial: slug=${SLUG}`);
}
