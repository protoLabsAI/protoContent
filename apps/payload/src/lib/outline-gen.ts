/**
 * Outline generation — the first document-creating edge of the pipeline.
 *
 * When a human promotes a refined idea (raw → refined is the agent edge;
 * refined → promoted is the human gate), jon's `outline_gen` skill turns it into
 * a structured Outline: thesis, opening move, beats, closing turn, target
 * surface. Unlike the annotate-edges (content_review, idea_refine) this one
 * *creates a new document* in a different collection and links it back.
 *
 * The reference pattern for the create-edges (draft_gen, cut_gen): the agentHook
 * `apply` gets `payload`, so it can `create` as well as `update`. The one extra
 * concern is resolving a relationship — the agent names a surface by slug, and
 * we look up the surface-template doc id.
 */

import type { Payload } from "payload";

import { type AgentOutcome, agentHook } from "./a2a/agent-hook";
import { richTextToPlain } from "./content-review";
import { DEFAULT_REVIEW_SURFACE } from "./content-review";

export const OUTLINE_GEN_MIME = "application/vnd.protolabs.outline-gen-v1+json";
export const OUTLINE_GEN_SKILL = "outline_gen";

export interface OutlineGenV1 {
  title: string;
  thesis: string;
  opening_move: string;
  beats: { title: string; notes?: string }[];
  closing_turn: string;
  /** Surface slug (e.g. "blog-opening") — resolved to a surface-template doc. */
  primary_surface: string;
  target_length?: string;
}

interface IdeaLike {
  id: string | number;
  title?: string;
  summary?: string | null;
  raw_notes?: unknown;
  idea_status?: string;
  refine_summary?: string | null;
  refine_findings?: { angle?: string } | null;
}

/** Resolve a surface slug to a surface-template doc id, falling back to the default. */
export async function resolveSurfaceId(payload: Payload, slug: string | undefined): Promise<string | number | null> {
  for (const candidate of [slug, DEFAULT_REVIEW_SURFACE].filter(Boolean) as string[]) {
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

/** The outline_gen prompt for a promoted idea; null when there's nothing to build from. */
export function buildOutlinePrompt(idea: IdeaLike): string | null {
  const notes = richTextToPlain(idea.raw_notes).trim();
  const angle = idea.refine_findings?.angle ?? "";
  const summary = idea.refine_summary || idea.summary || "";
  if (!idea.title && !summary && !notes) return null;
  return [
    "Turn this promoted content idea into a structured outline for protoLabs.studio.",
    "Produce: a one-sentence thesis (the bet), the opening move (the specific moment /",
    "observation / claim the piece opens with), 3-7 beats (each a section), the closing",
    "turn (the line that lands the bet), and the primary surface (a surface slug).",
    "Stay on the locked voice + §3 audience. Return an outline-gen-v1 result.",
    "",
    `title: ${idea.title ?? "(untitled)"}`,
    `summary: ${summary || "(none)"}`,
    ...(angle ? [`angle: ${angle}`] : []),
    "",
    "--- IDEA NOTES ---",
    notes || "(no notes)",
  ].join("\n");
}

/** Create an Outline from an outline_gen outcome, linked back to the idea. */
export async function applyOutline(
  payload: Payload,
  ideaId: string | number,
  outcome: AgentOutcome<OutlineGenV1>,
): Promise<void> {
  const o = outcome.data;
  if (!o || !o.title || !o.thesis) {
    payload.logger.error({
      msg: "[outline-gen] no usable outline produced — idea promoted without one",
      ideaId,
      error: outcome.error ?? outcome.text?.slice(0, 300),
    });
    return;
  }

  const primary_surface = await resolveSurfaceId(payload, o.primary_surface);
  if (!primary_surface) {
    payload.logger.error({ msg: "[outline-gen] could not resolve a primary surface — skipping create", ideaId });
    return;
  }

  const beats = (Array.isArray(o.beats) ? o.beats : [])
    .filter((b) => b && b.title)
    .map((b) => ({ title: b.title, notes: b.notes ?? "" }));

  const created = await payload.create({
    collection: "outlines" as never,
    data: {
      title: o.title,
      outline_status: "draft",
      idea: ideaId,
      thesis: o.thesis,
      opening_move: o.opening_move ?? "",
      beats: beats.length > 0 ? beats : [{ title: "(beat)", notes: "" }],
      closing_turn: o.closing_turn ?? "",
      primary_surface,
      target_length: o.target_length,
    } as never,
    overrideAccess: true,
  });

  payload.logger.info({
    msg: `[outline-gen] idea ${ideaId} → created outline ${(created as { id: string | number }).id}`,
    ideaId,
  });
}

/** The Ideas afterChange hook — outline generation on promote (creates an Outline). */
export const outlineGenHook = agentHook<IdeaLike, OutlineGenV1>({
  collection: "ideas",
  skillHint: OUTLINE_GEN_SKILL,
  resultMime: OUTLINE_GEN_MIME,
  contextKey: "outlineGen",
  // Fire once, on the transition INTO promoted. (A failed run is retried via the
  // out-of-band script, not by re-saving — re-saving doesn't re-enter promoted.)
  when: ({ doc, previousDoc, operation }) =>
    doc.idea_status === "promoted" && (operation === "create" || previousDoc?.idea_status !== "promoted"),
  buildText: (doc) => buildOutlinePrompt(doc),
  apply: async ({ payload, doc, outcome }) => {
    await applyOutline(payload, doc.id, outcome);
  },
});
