/**
 * Reconciliation poll — runs periodically to catch up Publication state with
 * what Postiz has actually published.
 *
 * Triggered by a sidecar cron POSTing to /api/postiz/reconcile (operator
 * auth required). The endpoint calls this function.
 *
 * Logic:
 *   1. Find all Publications where pub_status='scheduled' AND scheduled_date < now()
 *      AND external_id is set (i.e., Postiz has them).
 *   2. Compute the min/max scheduled_date — that's our query window for Postiz.
 *   3. GET /posts?startDate=min&endDate=max (one window covers all candidates).
 *   4. Match each Publication's external_id to a Postiz post by `id`.
 *   5. If Postiz state='PUBLISHED' → mark Publication 'published', set
 *      published_date=now, external_url=releaseURL.
 *      If state='ERROR' → mark Publication 'missed', leave for human review.
 *      If state='QUEUE'/'DRAFT' → leave alone; Postiz still working on it.
 *      If no match found in the window → log warning, leave alone (might be
 *      outside the window).
 *
 * Returns a summary of what changed for the calling endpoint to surface.
 */

import type { Payload } from "payload";

import { listPosts, postizConfigured } from "./client";
import type { PostizListPostsResponseItem } from "./types";

export type ReconcileSummary = {
  configured: boolean;
  checked: number;
  publishedCount: number;
  missedCount: number;
  unchangedCount: number;
  notFoundCount: number;
  windowStart?: string;
  windowEnd?: string;
};

type PubLite = {
  id: string | number;
  external_id: string | null;
  scheduled_date: string;
  pub_status: string;
};

export async function reconcilePublications(
  payload: Payload,
): Promise<ReconcileSummary> {
  if (!postizConfigured()) {
    payload.logger.debug("postiz reconcile: not configured, skipping");
    return {
      configured: false,
      checked: 0,
      publishedCount: 0,
      missedCount: 0,
      unchangedCount: 0,
      notFoundCount: 0,
    };
  }

  const now = new Date();

  // Find scheduled Publications past their date with an external_id.
  const candidates = await payload.find({
    collection: "publications",
    where: {
      and: [
        { pub_status: { equals: "scheduled" } },
        { scheduled_date: { less_than: now.toISOString() } },
        { external_id: { exists: true } },
      ],
    },
    limit: 200,
    sort: "scheduled_date",
  });

  const pubs = candidates.docs as unknown as PubLite[];

  if (pubs.length === 0) {
    payload.logger.debug("postiz reconcile: no candidates");
    return {
      configured: true,
      checked: 0,
      publishedCount: 0,
      missedCount: 0,
      unchangedCount: 0,
      notFoundCount: 0,
    };
  }

  // Compute the query window — earliest scheduled_date to now (plus 1 day
  // buffer in case clocks drift or Postiz dates land slightly later).
  const earliest = new Date(pubs[0].scheduled_date);
  const windowStart = new Date(earliest.getTime() - 24 * 60 * 60 * 1000);
  const windowEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  payload.logger.info({
    msg: "postiz reconcile: querying window",
    start: windowStart.toISOString(),
    end: windowEnd.toISOString(),
    candidateCount: pubs.length,
  });

  let postizPosts: PostizListPostsResponseItem[] = [];
  try {
    postizPosts = await listPosts(windowStart.toISOString(), windowEnd.toISOString());
  } catch (err) {
    payload.logger.error({ msg: "postiz reconcile: list-posts failed", err });
    return {
      configured: true,
      checked: pubs.length,
      publishedCount: 0,
      missedCount: 0,
      unchangedCount: pubs.length,
      notFoundCount: 0,
      windowStart: windowStart.toISOString(),
      windowEnd: windowEnd.toISOString(),
    };
  }

  const byId = new Map(postizPosts.map((p) => [p.id, p]));

  let publishedCount = 0;
  let missedCount = 0;
  let unchangedCount = 0;
  let notFoundCount = 0;

  for (const pub of pubs) {
    const post = pub.external_id ? byId.get(pub.external_id) : undefined;
    if (!post) {
      notFoundCount++;
      payload.logger.warn({
        msg: "postiz reconcile: Publication external_id not found in window",
        publicationId: pub.id,
        externalId: pub.external_id,
      });
      continue;
    }
    if (post.state === "PUBLISHED") {
      await payload.update({
        collection: "publications",
        id: pub.id,
        data: {
          pub_status: "published",
          published_date: new Date().toISOString(),
          external_url: post.releaseURL ?? undefined,
        } as never,
      });
      publishedCount++;
    } else if (post.state === "ERROR") {
      await payload.update({
        collection: "publications",
        id: pub.id,
        data: {
          pub_status: "missed",
          notes: `Postiz reported ERROR state at ${new Date().toISOString()}. Manual review needed.`,
        } as never,
      });
      missedCount++;
    } else {
      // QUEUE or DRAFT — still in progress
      unchangedCount++;
    }
  }

  payload.logger.info({
    msg: "postiz reconcile: complete",
    checked: pubs.length,
    publishedCount,
    missedCount,
    unchangedCount,
    notFoundCount,
  });

  return {
    configured: true,
    checked: pubs.length,
    publishedCount,
    missedCount,
    unchangedCount,
    notFoundCount,
    windowStart: windowStart.toISOString(),
    windowEnd: windowEnd.toISOString(),
  };
}
