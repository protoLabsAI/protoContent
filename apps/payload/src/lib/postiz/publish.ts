/**
 * Orchestrates the studio's cut → Postiz publish path.
 *
 * Triggered from Cuts.afterChange when a cut transitions to cut_status='approved'
 * AND its parent Publication has a scheduled_date AND its surface has a
 * postiz_integration_id. Surfaces without integration IDs (blog-opening,
 * readme-hero, etc.) skip Postiz entirely — they ship via Payload directly.
 *
 * On success: stores external_id (=Postiz postId) on the Publication, marks
 * pub_status='scheduled'. On failure: leaves cut_status='approved' for retry,
 * logs the error.
 *
 * No retries here. The reconciliation cron handles long-term state correction.
 */

import type { Payload } from "payload";

import { createPost, postizConfigured } from "./client";
import type { PostizCreatePostRequest } from "./types";

type CutLite = {
  id: string | number;
  title: string;
  content: string;
  draft: string | number | { id: string | number };
  surface: string | number | { id: string | number };
};

type PublicationLite = {
  id: string | number;
  cut: string | number | { id: string | number };
  scheduled_date: string | null;
  external_id?: string | null;
  pub_status: string;
};

type SurfaceLite = {
  id: string | number;
  surface_id: string;
  postiz_integration_id?: string | null;
  postiz_platform_type?: string | null;
  postiz_settings_extra?: Record<string, unknown> | null;
};

function unwrapRel<T extends { id: string | number }>(
  rel: string | number | T,
): string | number {
  if (typeof rel === "object" && rel !== null) return rel.id;
  return rel;
}

/**
 * Try to publish a cut via Postiz. Idempotent: bails out cleanly if there's
 * no integration_id, no parent Publication, the Publication already has an
 * external_id (already submitted), or Postiz isn't configured.
 *
 * Returns the postId on success, null on intentional skip, throws on actual
 * failure (caught by the hook caller and logged without aborting the save).
 */
export async function maybePublishCutViaPostiz(
  payload: Payload,
  cut: CutLite,
): Promise<string | null> {
  if (!postizConfigured()) {
    payload.logger.debug({ msg: "postiz: not configured, skipping", cutId: cut.id });
    return null;
  }

  // Fetch the surface to get integration_id + platform_type + extra settings.
  const surface = (await payload.findByID({
    collection: "surface-templates",
    id: unwrapRel(cut.surface),
  })) as unknown as SurfaceLite | null;

  if (!surface) {
    payload.logger.warn({ msg: "postiz: cut has no resolvable surface", cutId: cut.id });
    return null;
  }
  if (!surface.postiz_integration_id) {
    payload.logger.debug({
      msg: "postiz: surface has no integration_id; skipping (on-site-only surface)",
      cutId: cut.id,
      surfaceId: surface.surface_id,
    });
    return null;
  }
  if (!surface.postiz_platform_type) {
    payload.logger.warn({
      msg: "postiz: surface has integration_id but no platform_type; skipping",
      cutId: cut.id,
      surfaceId: surface.surface_id,
    });
    return null;
  }

  // Find the Publication tied to this cut.
  const pubResult = await payload.find({
    collection: "publications",
    where: { cut: { equals: cut.id } },
    limit: 1,
  });
  const publication = pubResult.docs[0] as unknown as PublicationLite | undefined;
  if (!publication) {
    payload.logger.debug({
      msg: "postiz: no Publication for cut; skipping (no schedule attached)",
      cutId: cut.id,
    });
    return null;
  }
  if (publication.external_id) {
    payload.logger.debug({
      msg: "postiz: Publication already has external_id; not re-submitting",
      cutId: cut.id,
      publicationId: publication.id,
      externalId: publication.external_id,
    });
    return publication.external_id;
  }
  if (!publication.scheduled_date) {
    payload.logger.warn({
      msg: "postiz: Publication has no scheduled_date; cannot submit to Postiz",
      cutId: cut.id,
      publicationId: publication.id,
    });
    return null;
  }

  // Build the Postiz create-post payload.
  const settings: Record<string, unknown> = {
    __type: surface.postiz_platform_type,
    ...(surface.postiz_settings_extra ?? {}),
  };

  const request: PostizCreatePostRequest = {
    type: "schedule",
    date: new Date(publication.scheduled_date).toISOString(),
    shortLink: false,
    tags: [],
    posts: [
      {
        integration: { id: surface.postiz_integration_id },
        value: [{ content: cut.content }],
        settings: settings as PostizCreatePostRequest["posts"][number]["settings"],
      },
    ],
  };

  payload.logger.info({
    msg: "postiz: submitting cut",
    cutId: cut.id,
    publicationId: publication.id,
    surface: surface.surface_id,
    integrationId: surface.postiz_integration_id,
    platform: surface.postiz_platform_type,
    scheduledDate: request.date,
  });

  const response = await createPost(request);
  const postId = response[0]?.postId;
  if (!postId) {
    throw new Error("postiz: create-post returned no postId");
  }

  // Update Publication: store external_id, transition to scheduled.
  await payload.update({
    collection: "publications",
    id: publication.id,
    data: {
      external_id: postId,
      pub_status: "scheduled",
    } as never,
  });

  payload.logger.info({
    msg: "postiz: cut submitted successfully",
    cutId: cut.id,
    publicationId: publication.id,
    postizPostId: postId,
  });

  return postId;
}
