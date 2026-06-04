/**
 * Content review — the first edge of the agent-native pipeline (protoContent#81).
 *
 * When a draft lands in `draft` status, jon's `content_review` skill checks it
 * against the locked brand voice and records a structured verdict. A clean pass
 * advances the draft to `reviewed`; findings leave it at `draft` with notes.
 * Advisory — the content analogue of CI on a PR. Never auto-`locks`.
 *
 * Built on the reusable `agentHook` factory (see lib/a2a/agent-hook.ts and
 * docs/explanation/agent-native-pipeline.md). This module is the thin,
 * content-review-specific config: the prompt, the verdict mapping, the trigger.
 */

import type { Payload } from "payload";

import { type AgentOutcome, agentHook, isAgentConfigured, runAgentSkill } from "./a2a/agent-hook";

export const CONTENT_REVIEW_MIME = "application/vnd.protolabs.content-review-v1+json";
export const CONTENT_REVIEW_SKILL = "content_review";

/**
 * Drafts are surface-agnostic (the surface lives on the Cut), but v5 voice is
 * surface-scoped and jon's content_review *requires* a resolvable surface. So we
 * default a draft review to the long-form free-practitioner register; per-surface
 * review happens later at the Cut. (Future: a per-draft target-surface hint.)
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
  draft_status?: string;
  voice_spec_revision?: string | null;
}

/** Back-compat alias — the fleet endpoint is configured the same for every edge. */
export const isReviewConfigured = isAgentConfigured;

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
    if (n.type === "paragraph" || n.type === "heading") out += "\n\n";
    return out;
  }
  return "";
}

/** The content_review prompt for a draft; null when there's nothing to review. */
export function buildReviewPrompt(draft: DraftLike): string | null {
  const text = richTextToPlain(draft.body).trim();
  if (!text) return null;
  return [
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
}

/** Map a content_review outcome to the draft fields to write (+ whether to advance). */
export function verdictToData(outcome: AgentOutcome<ContentReviewV1>): {
  data: Record<string, unknown>;
  verdict: ContentReviewVerdict;
  advance: boolean;
} {
  let verdict: ContentReviewVerdict = "error";
  let summary = "";
  let findings: ContentReviewFinding[] = [];

  if (outcome.data && typeof outcome.data.verdict === "string") {
    verdict = outcome.data.verdict;
    summary = outcome.data.summary ?? "";
    findings = Array.isArray(outcome.data.findings) ? outcome.data.findings : [];
  } else if (outcome.error) {
    summary = `content_review call failed: ${outcome.error}`;
  } else {
    summary = outcome.text?.slice(0, 2000) ?? "content_review returned no structured verdict (skill not available yet?)";
  }

  const mustFix = findings.filter((f) => f.severity === "must-fix").length;
  const advance = verdict === "pass" && mustFix === 0;
  const data: Record<string, unknown> = {
    review_verdict: verdict,
    review_summary: summary,
    review_findings: findings,
    reviewed_at: new Date().toISOString(),
    ...(advance ? { draft_status: "reviewed" } : {}),
  };
  return { data, verdict, advance };
}

/**
 * Review a draft imperatively and write the verdict back. Used by the out-of-band
 * trigger/backfill script (src/scripts/review-drafts.ts). The afterChange hook
 * uses the same core via the agentHook factory below.
 */
export async function reviewDraft(payload: Payload, draft: DraftLike): Promise<void> {
  if (!isReviewConfigured()) {
    payload.logger.info({ msg: "[content-review] skipped — JON_A2A_URL not set", draftId: draft.id });
    return;
  }
  const text = buildReviewPrompt(draft);
  if (!text) {
    payload.logger.info({ msg: "[content-review] skipped — empty draft body", draftId: draft.id });
    return;
  }

  const outcome = await runAgentSkill<ContentReviewV1>({
    skillHint: CONTENT_REVIEW_SKILL,
    resultMime: CONTENT_REVIEW_MIME,
    text,
  });
  const { data, verdict, advance } = verdictToData(outcome);

  await payload.update({
    collection: "drafts",
    id: draft.id,
    data,
    context: { contentReview: true },
    overrideAccess: true,
  });

  payload.logger.info({
    msg: `[content-review] draft ${draft.id}: ${verdict}${advance ? " → advanced to reviewed" : ""}`,
    draftId: draft.id,
    verdict,
  });
}

/**
 * The Drafts afterChange hook — content review as a reusable agent-edge.
 * Fires when a draft is in `draft` status and is newly created, just entered
 * `draft`, or had its body changed.
 */
export const contentReviewHook = agentHook<DraftLike, ContentReviewV1>({
  collection: "drafts",
  skillHint: CONTENT_REVIEW_SKILL,
  resultMime: CONTENT_REVIEW_MIME,
  contextKey: "contentReview",
  when: ({ doc, previousDoc, operation }) => {
    if (doc.draft_status !== "draft") return false;
    const bodyChanged = JSON.stringify(doc.body) !== JSON.stringify(previousDoc?.body);
    const enteredDraft = previousDoc?.draft_status !== "draft";
    return operation === "create" || bodyChanged || enteredDraft;
  },
  buildText: ({ doc }) => buildReviewPrompt(doc),
  apply: async ({ payload, doc, outcome, update }) => {
    const { data, verdict, advance } = verdictToData(outcome);
    await update(data);
    payload.logger.info({
      msg: `[content-review] draft ${doc.id}: ${verdict}${advance ? " → advanced to reviewed" : ""}`,
      draftId: doc.id,
      verdict,
    });
  },
});
