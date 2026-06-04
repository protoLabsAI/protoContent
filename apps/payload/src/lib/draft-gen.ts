/**
 * Draft generation — the edge that closes the front half of the pipeline.
 *
 * When a human locks an outline (`draft → locked` is the human gate), cindi's
 * `draft_gen` skill writes the full draft prose from it, and the hook creates a
 * Draft. Because a new Draft in `draft` status trips the content_review hook,
 * the pipeline chains: outline locked → draft written → draft reviewed — each
 * step advisory, each gate human.
 *
 * The draft body is a Lexical richText field, so we wrap the agent's prose into
 * a minimal Lexical editor state. The draft is reviewed against the long-form
 * (blog-opening) register, matching content_review; per-surface adaptation
 * happens later at the Cut.
 */

import type { Payload } from "payload";

import { type AgentOutcome, agentHook } from "./a2a/agent-hook";

export const DRAFT_GEN_MIME = "application/vnd.protolabs.draft-gen-v1+json";
export const DRAFT_GEN_SKILL = "draft_gen";

export interface DraftGenV1 {
  title: string;
  /** The full draft prose (paragraphs separated by blank lines). */
  body: string;
  voice_spec_revision?: string;
  model_used?: string;
  notes?: string;
}

interface OutlineLike {
  id: string | number;
  title?: string;
  outline_status?: string;
  thesis?: string;
  opening_move?: string;
  beats?: { title?: string; notes?: string }[];
  closing_turn?: string;
  target_length?: string;
}

/** Wrap plaintext (blank-line-separated paragraphs) into a minimal Lexical editor state. */
export function plainToLexical(text: string): unknown {
  const paras = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const children = (paras.length > 0 ? paras : [text]).map((p) => ({
    type: "paragraph",
    format: "",
    indent: 0,
    version: 1,
    direction: "ltr",
    children: [{ type: "text", format: 0, style: "", mode: "normal", detail: 0, text: p, version: 1 }],
  }));
  return { root: { type: "root", format: "", indent: 0, version: 1, direction: "ltr", children } };
}

/** The draft_gen prompt for a locked outline; null when there's no structure to draft from. */
export function buildDraftPrompt(outline: OutlineLike): string | null {
  if (!outline.thesis && !outline.opening_move) return null;
  const beats = (outline.beats ?? [])
    .map((b, i) => `  ${i + 1}. ${b.title ?? "(beat)"}${b.notes ? ` — ${b.notes}` : ""}`)
    .join("\n");
  return [
    "Write the full draft from this locked outline, in the protoLabs.studio voice",
    "for the long-form (blog-opening) register — peer practitioner voice, §3 audience.",
    "Open on the opening move, hit each beat, land the closing turn. Return a",
    "draft-gen-v1 result (title + body). Body is plain prose, paragraphs separated",
    "by blank lines.",
    "",
    `title: ${outline.title ?? "(untitled)"}`,
    `thesis: ${outline.thesis ?? ""}`,
    `opening move: ${outline.opening_move ?? ""}`,
    `closing turn: ${outline.closing_turn ?? ""}`,
    outline.target_length ? `target length: ${outline.target_length}` : "",
    "",
    "--- BEATS ---",
    beats || "(none)",
  ]
    .filter((l) => l !== "")
    .join("\n");
}

/** Create a Draft from a draft_gen outcome, linked to the outline. */
export async function applyDraft(
  payload: Payload,
  outlineId: string | number,
  outcome: AgentOutcome<DraftGenV1>,
): Promise<void> {
  const d = outcome.data;
  if (!d || !d.body) {
    payload.logger.error({
      msg: "[draft-gen] no usable draft produced — outline locked without one",
      outlineId,
      error: outcome.error ?? outcome.text?.slice(0, 300),
    });
    return;
  }

  const created = await payload.create({
    collection: "drafts" as never,
    data: {
      title: d.title || "(untitled draft)",
      draft_status: "draft",
      outline: outlineId,
      body: plainToLexical(d.body),
      ai_origin: "ai-draft",
      model_used: d.model_used,
      voice_spec_revision: d.voice_spec_revision,
    } as never,
    overrideAccess: true,
  });

  payload.logger.info({
    msg: `[draft-gen] outline ${outlineId} → created draft ${(created as { id: string | number }).id} (will auto-review)`,
    outlineId,
  });
}

/** The Outlines afterChange hook — draft generation on lock (creates a Draft). */
export const draftGenHook = agentHook<OutlineLike, DraftGenV1>({
  collection: "outlines",
  skillHint: DRAFT_GEN_SKILL,
  resultMime: DRAFT_GEN_MIME,
  contextKey: "draftGen",
  when: ({ doc, previousDoc, operation }) =>
    doc.outline_status === "locked" && (operation === "create" || previousDoc?.outline_status !== "locked"),
  buildText: ({ doc }) => buildDraftPrompt(doc),
  apply: async ({ payload, doc, outcome }) => {
    await applyDraft(payload, doc.id, outcome);
  },
});
