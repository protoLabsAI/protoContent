/**
 * Cut review — the per-surface counterpart to content_review.
 *
 * Where content_review checks a draft against the long-form register, cut_review
 * checks each Cut against *its own* surface's register (a twitter-thread cut
 * against the twitter-thread rules). It's the first edge to use the factory's
 * async buildText: the cut stores its surface as a relationship, so we resolve
 * the slug to tell the agent which register to judge against.
 *
 * Advisory: it records a verdict but never advances the cut. The
 * `drafted → approved` transition stays human (approving schedules + publishes).
 */

import type { Payload } from "payload";

import { type AgentOutcome, agentHook } from "./a2a/agent-hook";
import { surfaceSlugFromRef } from "./surfaces";

export const CUT_REVIEW_MIME = "application/vnd.protolabs.cut-review-v1+json";
export const CUT_REVIEW_SKILL = "cut_review";

export type CutReviewVerdict = "pass" | "changes_requested" | "error";

export interface CutReviewFinding {
  rule: string;
  severity: "must-fix" | "suggestion";
  quote?: string;
  note: string;
}

export interface CutReviewV1 {
  verdict: CutReviewVerdict;
  summary: string;
  findings: CutReviewFinding[];
}

interface CutLike {
  id: string | number;
  title?: string;
  content?: string;
  cut_status?: string;
  surface?: string | number | { id?: string | number; surface_id?: string } | null;
}

/** The cut_review prompt — resolves the cut's surface slug so the agent picks the right register. */
export async function buildCutReviewPrompt(payload: Payload, cut: CutLike): Promise<string | null> {
  if (!cut.content) return null;
  const slug = (await surfaceSlugFromRef(payload, cut.surface)) ?? "unknown";
  return [
    `Review this cut against the \`${slug}\` surface register — its own voice rules,`,
    "not the long-form register. Pull voice_validate_surface + voice_context for that",
    "surface; check the cut against the V/P rules, banned lexicon, and the surface-",
    "specific constraints. Return a cut-review-v1 verdict.",
    "",
    `surface: ${slug}`,
    `title: ${cut.title ?? "(untitled)"}`,
    "",
    "--- CUT ---",
    cut.content,
  ].join("\n");
}

/** Map a cut_review outcome to the review fields to write (no advance — approve is human). */
export function cutVerdictToData(outcome: AgentOutcome<CutReviewV1>): {
  data: Record<string, unknown>;
  verdict: CutReviewVerdict;
} {
  let verdict: CutReviewVerdict = "error";
  let summary = "";
  let findings: CutReviewFinding[] = [];

  if (outcome.data && typeof outcome.data.verdict === "string") {
    verdict = outcome.data.verdict;
    summary = outcome.data.summary ?? "";
    findings = Array.isArray(outcome.data.findings) ? outcome.data.findings : [];
  } else if (outcome.error) {
    summary = `cut_review call failed: ${outcome.error}`;
  } else {
    summary = outcome.text?.slice(0, 2000) ?? "cut_review returned no structured verdict";
  }

  const data: Record<string, unknown> = {
    review_verdict: verdict,
    review_summary: summary,
    review_findings: findings,
    reviewed_at: new Date().toISOString(),
  };
  return { data, verdict };
}

/** The Cuts afterChange hook — per-surface voice review. */
export const cutReviewHook = agentHook<CutLike, CutReviewV1>({
  collection: "cuts",
  skillHint: CUT_REVIEW_SKILL,
  resultMime: CUT_REVIEW_MIME,
  contextKey: "cutReview",
  when: ({ doc, previousDoc, operation }) => {
    if (doc.cut_status !== "drafted") return false;
    const contentChanged = doc.content !== previousDoc?.content;
    const enteredDrafted = previousDoc?.cut_status !== "drafted";
    return operation === "create" || contentChanged || enteredDrafted;
  },
  buildText: async ({ doc, payload }) => buildCutReviewPrompt(payload, doc),
  apply: async ({ payload, doc, outcome, update }) => {
    const { data, verdict } = cutVerdictToData(outcome);
    await update(data);
    payload.logger.info({ msg: `[cut-review] cut ${doc.id}: ${verdict}`, cutId: doc.id, verdict });
  },
});
