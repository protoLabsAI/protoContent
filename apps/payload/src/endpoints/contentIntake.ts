/**
 * Content-intake endpoint — the fleet → pipeline bridge.
 *
 *   POST /api/content-intake
 *
 * protoWorkstacean's content-surfacing plugin subscribes to lifecycle events
 * (release.published, feature.completed, ceremonies) and POSTs a ContentIdea
 * here. We land it at the FRONT of the pipeline — an `ideas` row at
 * idea_status='raw', human-gated. It does NOT auto-advance to outline/draft;
 * brand voice + authoring are untouched. Tracks GitHub issue protoContent#12.
 *
 * Auth: shared secret via the `X-API-Key` header, matched against
 * CONTENT_INTAKE_API_KEY. Fire-and-forget — the caller doesn't wait on
 * authoring. We create with overrideAccess because the caller is a trusted
 * machine, not a Payload user (req.user is null on a shared-secret call).
 *
 * Idempotent: a stable intake_key (source + first link, else source + headline)
 * dedupes retried surface events. A repeat POST returns the existing idea's id
 * with created=false instead of duplicating.
 */

import type { Endpoint } from "payload";

type ContentIdea = {
  source: string;
  headline: string;
  whatHappened?: string;
  links?: string[];
  suggestedSurface?: string;
  occurredAt?: string;
};

// suggestedSurface (the caller's vocabulary) → our surface_id slugs.
// Unrecognized values just leave candidate_surfaces empty — never an error.
const SURFACE_MAP: Record<string, string> = {
  blog: "blog-opening",
  devlog: "blog-opening",
  changelog: "release-notes",
  social: "twitter-single",
};

function intakeKey(idea: ContentIdea): string {
  const tail = idea.links?.[0]?.trim() || idea.headline.trim();
  return `${idea.source.trim()}|${tail}`;
}

async function readBody<T>(req: Request): Promise<T> {
  if (typeof req.json === "function") return (await req.json()) as T;
  throw new Error("request body unreadable");
}

function richTextFromIntake(idea: ContentIdea) {
  const blocks: string[] = [];
  if (idea.whatHappened) blocks.push(idea.whatHappened);
  if (idea.occurredAt) blocks.push(`Occurred: ${idea.occurredAt}`);
  if (idea.links?.length) {
    blocks.push(`Links:\n${idea.links.map((l) => `- ${l}`).join("\n")}`);
  }
  blocks.push(`Surfaced by the fleet via ${idea.source}.`);

  return {
    root: {
      type: "root",
      format: "",
      indent: 0,
      direction: "ltr",
      version: 1,
      children: blocks.map((p) => ({
        type: "paragraph",
        format: "",
        indent: 0,
        direction: "ltr",
        textFormat: 0,
        textStyle: "",
        version: 1,
        children: [
          { type: "text", format: 0, style: "", mode: "normal", detail: 0, text: p, version: 1 },
        ],
      })),
    },
  };
}

const contentIntake: Endpoint = {
  path: "/content-intake",
  method: "post",
  handler: async (req) => {
    // Auth: shared secret. Fail loud if the env isn't configured rather than
    // silently accepting anonymous writes.
    const expected = process.env.CONTENT_INTAKE_API_KEY;
    if (!expected) {
      return Response.json(
        { error: "content intake not configured (CONTENT_INTAKE_API_KEY unset)" },
        { status: 503 },
      );
    }
    const provided = req.headers?.get?.("x-api-key");
    if (provided !== expected) {
      return Response.json({ error: "invalid or missing X-API-Key" }, { status: 401 });
    }

    let body: ContentIdea;
    try {
      body = await readBody<ContentIdea>(req as unknown as Request);
    } catch {
      return Response.json({ error: "invalid JSON body" }, { status: 400 });
    }

    if (!body.source || !body.headline) {
      return Response.json({ error: "source and headline are required" }, { status: 400 });
    }

    const key = intakeKey(body);

    // Idempotency: a retried surface event returns the existing idea unchanged.
    const existing = await req.payload.find({
      collection: "ideas",
      // `intake_key` is new; cast until `payload generate:types` refreshes
      // payload-types.ts to include it (a standard collection-change step).
      where: { intake_key: { equals: key } } as never,
      limit: 1,
      overrideAccess: true,
    });
    if (existing.docs.length > 0) {
      const doc = existing.docs[0];
      return Response.json({ created: false, id: doc.id, intake_key: key });
    }

    // Map suggestedSurface → a candidate surface-template, if recognized.
    let candidateSurfaces: (string | number)[] = [];
    if (body.suggestedSurface) {
      const surfaceId = SURFACE_MAP[body.suggestedSurface.trim().toLowerCase()];
      if (surfaceId) {
        const found = await req.payload.find({
          collection: "surface-templates",
          where: { surface_id: { equals: surfaceId } },
          limit: 1,
          overrideAccess: true,
        });
        candidateSurfaces = found.docs.map((d) => d.id);
      }
    }

    try {
      const created = await req.payload.create({
        collection: "ideas",
        overrideAccess: true,
        data: {
          title: body.headline,
          idea_status: "raw",
          source: `fleet:${body.source}`,
          summary: body.whatHappened,
          raw_notes: richTextFromIntake(body),
          candidate_surfaces: candidateSurfaces,
          tags: [{ tag: "fleet-surfaced" }, { tag: body.source }],
          intake_key: key,
        } as never,
      });

      req.payload.logger.info({
        msg: "content-intake: idea created",
        ideaId: created.id,
        source: body.source,
        intakeKey: key,
      });

      return Response.json({ created: true, id: created.id, intake_key: key }, { status: 201 });
    } catch (err) {
      req.payload.logger.error({ msg: "content-intake: create failed", err, intakeKey: key });
      return Response.json(
        { error: err instanceof Error ? err.message : "create failed" },
        { status: 500 },
      );
    }
  },
};

export const contentIntakeEndpoints: Endpoint[] = [contentIntake];
