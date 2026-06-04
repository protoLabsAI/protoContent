/**
 * Cut generation — opens the back half of the pipeline.
 *
 * When a human locks a reviewed draft (`reviewed → locked` is the human gate),
 * cindi's `cut_gen` skill fans it into channel-specific Cuts — one per surface
 * that fits the material, each adapted to that surface's register. The hook
 * creates the Cuts (`drafted`), each of which then trips `cut_review`.
 *
 * cindi decides which surfaces fit (it knows the surface catalog), so no
 * outline lookup is needed here; `apply` resolves each suggested slug.
 */

import type { Payload } from "payload";

import { type AgentOutcome, agentHook } from "./a2a/agent-hook";
import { richTextToPlain } from "./content-review";
import { resolveSurfaceId } from "./surfaces";

export const CUT_GEN_MIME = "application/vnd.protolabs.cut-gen-v1+json";
export const CUT_GEN_SKILL = "cut_gen";

export interface CutGenCut {
  /** Surface slug, e.g. "twitter-thread". */
  surface: string;
  title?: string;
  content: string;
  media?: { kind: "image" | "video" | "link"; url: string; alt?: string }[];
}

export interface CutGenV1 {
  cuts: CutGenCut[];
}

interface DraftLike {
  id: string | number;
  title?: string;
  body?: unknown;
  draft_status?: string;
}

/** The cut_gen prompt for a locked draft; null when there's nothing to cut. */
export function buildCutPrompt(draft: DraftLike): string | null {
  const text = richTextToPlain(draft.body).trim();
  if (!text) return null;
  return [
    "Fan this locked draft into channel-specific cuts for protoLabs.studio.",
    "For each surface that fits the material, write a cut adapted to that surface's",
    "register and format — a twitter-thread is not a linkedin post is not a substack.",
    "Pull voice_context per surface. Return a cut-gen-v1 result: a list of cuts,",
    "each with its surface slug, a title, and the content.",
    "",
    `title: ${draft.title ?? "(untitled)"}`,
    "",
    "--- DRAFT ---",
    text,
  ].join("\n");
}

/** Create one Cut per surface from a cut_gen outcome, each linked to the draft. */
export async function applyCuts(
  payload: Payload,
  draftId: string | number,
  outcome: AgentOutcome<CutGenV1>,
): Promise<void> {
  const cuts = outcome.data?.cuts;
  if (!Array.isArray(cuts) || cuts.length === 0) {
    payload.logger.error({
      msg: "[cut-gen] no cuts produced — draft locked without any",
      draftId,
      error: outcome.error ?? outcome.text?.slice(0, 300),
    });
    return;
  }

  let created = 0;
  for (const cut of cuts) {
    if (!cut || !cut.surface || !cut.content) continue;
    // No fallback: a cut targets a specific surface — skip rather than relabel.
    const surface = await resolveSurfaceId(payload, cut.surface, false);
    if (!surface) {
      payload.logger.warn({ msg: `[cut-gen] skipped cut — surface '${cut.surface}' not found`, draftId });
      continue;
    }
    const media = Array.isArray(cut.media)
      ? cut.media.filter((m) => m && m.kind && m.url).map((m) => ({ kind: m.kind, url: m.url, alt: m.alt }))
      : [];
    await payload.create({
      collection: "cuts" as never,
      data: {
        title: cut.title || `${cut.surface} cut`,
        cut_status: "drafted",
        draft: draftId,
        surface,
        content: cut.content,
        ...(media.length > 0 ? { media } : {}),
      } as never,
      overrideAccess: true,
    });
    created += 1;
  }

  payload.logger.info({ msg: `[cut-gen] draft ${draftId} → created ${created} cut(s) (will auto-review)`, draftId });
}

/** The Drafts afterChange hook — cut generation on lock (creates per-surface Cuts). */
export const cutGenHook = agentHook<DraftLike, CutGenV1>({
  collection: "drafts",
  skillHint: CUT_GEN_SKILL,
  resultMime: CUT_GEN_MIME,
  contextKey: "cutGen",
  when: ({ doc, previousDoc, operation }) =>
    doc.draft_status === "locked" && (operation === "create" || previousDoc?.draft_status !== "locked"),
  buildText: ({ doc }) => buildCutPrompt(doc),
  apply: async ({ payload, doc, outcome }) => {
    await applyCuts(payload, doc.id, outcome);
  },
});
