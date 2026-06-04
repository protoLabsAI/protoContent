/**
 * Review drafts via jon's content_review skill — manual trigger / backfill.
 *
 * The Drafts afterChange hook reviews on save; this is the out-of-band path to
 * review drafts that already exist (the backfill from protoContent#81) or to
 * re-review on demand. Uses the Payload local API (no HTTP key), so it runs
 * inside the deployed container with the live JON_A2A_* env.
 *
 *   tsx src/scripts/review-drafts.ts [limit] [--force]
 *
 * Reviews drafts in `draft` status that don't yet have a verdict (or all of
 * them with --force). `limit` caps how many (default: all). Each review calls
 * jon over A2A and writes review_verdict / review_summary / review_findings,
 * advancing draft → reviewed on a clean pass — exactly as the hook does.
 */

import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, "../../.env.local") });
dotenv.config({ path: path.join(here, "../../.env") });

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const limitArg = args.find((a) => /^\d+$/.test(a));
  const limit = limitArg ? Number(limitArg) : 100;

  const { getPayload } = await import("payload");
  const { default: config } = await import("@payload-config");
  const { reviewDraft, isReviewConfigured } = await import("../lib/content-review");

  const payload = await getPayload({ config });

  if (!isReviewConfigured()) {
    payload.logger.error("[review-drafts] JON_A2A_URL not set — nothing to do.");
    process.exit(1);
  }

  const where = force
    ? { draft_status: { equals: "draft" } }
    : { and: [{ draft_status: { equals: "draft" } }, { review_verdict: { exists: false } }] };

  const found = await payload.find({ collection: "drafts", where: where as never, limit, depth: 0 });
  payload.logger.info(`[review-drafts] ${found.docs.length} draft(s) to review (limit=${limit}, force=${force})`);

  for (const d of found.docs) {
    payload.logger.info(`[review-drafts] reviewing ${d.id}: ${(d as { title?: string }).title ?? "(untitled)"}`);
    await reviewDraft(payload, d as Parameters<typeof reviewDraft>[1]);
    const after = await payload.findByID({ collection: "drafts", id: d.id, depth: 0 });
    const a = after as { review_verdict?: string; draft_status?: string; review_summary?: string };
    payload.logger.info(
      `[review-drafts]   → verdict=${a.review_verdict} status=${a.draft_status} :: ${(a.review_summary ?? "").slice(0, 140)}`,
    );
  }

  payload.logger.info("[review-drafts] done.");
  process.exit(0);
}

main().catch((err) => {
  console.error("[review-drafts] FAILED:", err);
  process.exit(1);
});
