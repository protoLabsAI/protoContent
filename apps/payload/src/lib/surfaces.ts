/**
 * Surface helpers — resolving between a surface slug (`surface_id`, what agents
 * name) and the surface-template document (what relationship fields store).
 *
 * Create-edges (outline_gen, cut_gen) take a slug from the agent and need the
 * doc id; review-edges (cut_review) have the doc id and need the slug to tell
 * the agent which register to check against.
 */

import type { Payload } from "payload";

import { DEFAULT_REVIEW_SURFACE } from "./content-review";

/**
 * Resolve a surface slug to a surface-template doc id.
 * `fallback` (default true) tries the default surface when the slug misses —
 * right for a required primary surface (outline_gen), wrong for a specific cut
 * (cut_gen, where an unresolved slug should be skipped, not relabelled).
 */
export async function resolveSurfaceId(
  payload: Payload,
  slug: string | undefined,
  fallback = true,
): Promise<string | number | null> {
  const candidates = (fallback ? [slug, DEFAULT_REVIEW_SURFACE] : [slug]).filter(Boolean) as string[];
  for (const candidate of candidates) {
    const res = await payload.find({
      collection: "surface-templates" as never,
      where: { surface_id: { equals: candidate } } as never,
      limit: 1,
      depth: 0,
    });
    if (res.docs.length > 0) return (res.docs[0] as { id: string | number }).id;
  }
  return null;
}

/** Resolve a surface relationship value (doc id or populated doc) to its slug. */
export async function surfaceSlugFromRef(
  payload: Payload,
  ref: string | number | { id?: string | number; surface_id?: string } | null | undefined,
): Promise<string | null> {
  if (ref == null) return null;
  // Already populated with the slug.
  if (typeof ref === "object" && typeof ref.surface_id === "string") return ref.surface_id;
  const id = typeof ref === "object" ? ref.id : ref;
  if (id == null) return null;
  try {
    const doc = (await payload.findByID({ collection: "surface-templates" as never, id: id as never, depth: 0 })) as {
      surface_id?: string;
    };
    return doc?.surface_id ?? null;
  } catch {
    return null;
  }
}
