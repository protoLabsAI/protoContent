/**
 * Content review — the protoContent half of the fleet content-review loop
 * (protoContent#81 / jon#4 / bead studio-354).
 *
 * When a draft lands in `draft` status, ask jon's `content_review` skill to
 * check it against the locked brand voice and record a structured verdict.
 * Advisory — the content analogue of protopatch-review for code: a clean pass
 * advances the draft to `reviewed`; findings leave it at `draft` with notes
 * attached. Never auto-`locked`, never blocks the save.
 *
 * Degrades gracefully: if `JON_A2A_URL` isn't set, or jon doesn't yet
 * advertise `content_review` (it currently advertises `market_review` +
 * `web-research`), or the call errors — the draft keeps saving and the verdict
 * is recorded as `error`. Nothing throws.
 */

import type { Payload } from "payload";

import { callSkill } from "./a2a/client";

export const CONTENT_REVIEW_MIME = "application/vnd.protolabs.content-review-v1+json";
export const CONTENT_REVIEW_SKILL = "content_review";

/**
 * Drafts are surface-agnostic (the surface lives on the Cut), but v5 voice is
 * surface-scoped and jon's content_review *requires* a resolvable surface — it
 * returns `error` without one. So we default a draft review to the long-form
 * free-practitioner register; per-surface review happens later at the Cut.
 * (Future: a per-draft target-surface hint instead of a fixed default.)
 */
export const DEFAULT_REVIEW_SURFACE = "blog-opening";

export type ContentReviewVerdict = "pass" | "changes_requested" | "error";

export interface ContentReviewFinding {
  rule: string;
  severity: "must-fix" | "suggestion";
  quote?: string;
  note: string;
}

export interface ContentReviewV1 {
  verdict: ContentReviewVerdict;
  summary: string;
  findings: ContentReviewFinding[];
}

interface DraftLike {
  id: string | number;
  title?: string;
  body?: unknown;
  voice_spec_revision?: string | null;
}

/** True when the fleet (jon) A2A endpoint is configured for outbound review. */
export function isReviewConfigured(): boolean {
  return Boolean(process.env.JON_A2A_URL);
}

/** Walk a Lexical richText value and concatenate its text nodes into plaintext. */
export function richTextToPlain(node: unknown): string {
  if (node == null) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(richTextToPlain).join("");
  if (typeof node === "object") {
    const n = node as Record<string, unknown>;
    let out = "";
    if (typeof n.text === "string") out += n.text;
    if (n.root) out += richTextToPlain(n.root);
    if (Array.isArray(n.children)) out += richTextToPlain(n.children);
    // Block-level nodes get a paragraph break so the reviewer sees structure.
    if (n.type === "paragraph" || n.type === "heading") out += "\n\n";
    return out;
  }
  return "";
}

/**
 * Review a draft via jon and write the verdict back. Designed to be called
 * fire-and-forget from the Drafts afterChange hook — it does its own internal
 * `payload.update` (flagged to skip the review hook, so no recursion).
 */
export async function reviewDraft(payload: Payload, draft: DraftLike): Promise<void> {
  if (!isReviewConfigured()) {
    payload.logger.info({ msg: "[content-review] skipped — JON_A2A_URL not set", draftId: draft.id });
    return;
  }

  const text = richTextToPlain(draft.body).trim();
  if (!text) {
    payload.logger.info({ msg: "[content-review] skipped — empty draft body", draftId: draft.id });
    return;
  }

  const prompt = [
    "Review this protoLabs.studio content draft against the locked brand voice.",
    `surface: ${DEFAULT_REVIEW_SURFACE}`,
    `voice_spec_revision: ${draft.voice_spec_revision ?? "unknown"}`,
    `title: ${draft.title ?? "(untitled)"}`,
    "",
    `Drafts are the surface-agnostic source of truth, so review against the ${DEFAULT_REVIEW_SURFACE}`,
    "register (long-form, free-practitioner); per-surface review happens later at the Cut.",
    "Return a content-review-v1 verdict.",
    "",
    "--- DRAFT ---",
    text,
  ].join("\n");

  let verdict: ContentReviewVerdict = "error";
  let summary = "";
  let findings: ContentReviewFinding[] = [];

  try {
    const res = await callSkill<ContentReviewV1>({
      baseUrl: process.env.JON_A2A_URL as string,
      // jon enforces X-API-Key == JON_API_KEY (the fleet <AGENT>_API_KEY scheme).
      apiKey: process.env.JON_A2A_TOKEN,
      skillHint: CONTENT_REVIEW_SKILL,
      text: prompt,
      resultMime: CONTENT_REVIEW_MIME,
    });

    if (res.data && typeof res.data.verdict === "string") {
      verdict = res.data.verdict;
      summary = res.data.summary ?? "";
      findings = Array.isArray(res.data.findings) ? res.data.findings : [];
    } else {
      // No structured DataPart — jon likely doesn't advertise content_review
      // yet (jon#4). Record the text reply so it's visible, not silently lost.
      verdict = "error";
      summary =
        res.text?.slice(0, 2000) ?? "content_review returned no structured verdict (skill not available yet?)";
    }
  } catch (err) {
    verdict = "error";
    summary = `content_review call failed: ${(err as Error).message}`;
    payload.logger.error({ msg: "[content-review] call failed", draftId: draft.id, err });
  }

  const mustFix = findings.filter((f) => f.severity === "must-fix").length;
  const advance = verdict === "pass" && mustFix === 0;

  await payload.update({
    collection: "drafts",
    id: draft.id,
    data: {
      review_verdict: verdict,
      review_summary: summary,
      review_findings: findings,
      reviewed_at: new Date().toISOString(),
      ...(advance ? { draft_status: "reviewed" } : {}),
    },
    // Flag the internal write so the afterChange review hook skips it (no recursion).
    context: { contentReview: true },
    overrideAccess: true,
  });

  payload.logger.info({
    msg: `[content-review] draft ${draft.id}: ${verdict}${advance ? " → advanced to reviewed" : ""}`,
    draftId: draft.id,
    verdict,
    mustFix,
  });
}
