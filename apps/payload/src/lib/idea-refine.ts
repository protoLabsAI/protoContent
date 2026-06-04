/**
 * Idea refinement — the front edge of the agent-native pipeline.
 *
 * When a raw idea lands, jon's `idea_refine` skill sharpens it: a tighter
 * summary, the angle/thesis, a §3 audience-fit check, and suggested surfaces.
 * A `refine` recommendation advances raw → refined (ready for a human to
 * promote); `hold`/`kill` stay `raw` with the recommendation attached. Advisory
 * — it never crosses the promote gate; that stays the human's.
 *
 * Built on the agentHook factory (lib/a2a/agent-hook.ts) — this is the thin,
 * idea-specific config: the prompt, the recommendation mapping, the trigger.
 * See docs/explanation/agent-native-pipeline.md.
 */

import { type AgentOutcome, agentHook } from "./a2a/agent-hook";
import { richTextToPlain } from "./content-review";

export const IDEA_REFINE_MIME = "application/vnd.protolabs.idea-refine-v1+json";
export const IDEA_REFINE_SKILL = "idea_refine";

export type IdeaRefineRecommendation = "refine" | "hold" | "kill" | "error";

export interface IdeaRefineV1 {
  recommendation: "refine" | "hold" | "kill";
  /** A sharpened one-line summary. */
  summary: string;
  /** The thesis / hook the piece would land. */
  angle: string;
  /** The §3 audience-filter check. */
  audience_fit: { passes: boolean; note: string };
  /** Candidate surface ids. */
  suggested_surfaces: string[];
  notes: string;
}

interface IdeaLike {
  id: string | number;
  title?: string;
  summary?: string | null;
  raw_notes?: unknown;
  idea_status?: string;
  source?: string | null;
  tags?: { tag?: string }[];
}

/** The idea_refine prompt for a raw idea; null when there's nothing to judge. */
export function buildRefinePrompt(idea: IdeaLike): string | null {
  const notes = richTextToPlain(idea.raw_notes).trim();
  const tags = (idea.tags ?? []).map((t) => t.tag).filter(Boolean).join(", ");
  const body = [idea.summary ?? "", notes].filter(Boolean).join("\n\n").trim();
  if (!idea.title && !body) return null;
  return [
    "Refine this raw content idea for protoLabs.studio against the locked brand",
    "(the §3 audience filter, the bet, the voice). Sharpen it to a tighter summary",
    "and the angle/thesis, run the §3 audience-fit check, and suggest candidate",
    "surfaces. Recommend refine / hold / kill. Return an idea-refine-v1 result.",
    "",
    `title: ${idea.title ?? "(untitled)"}`,
    `source: ${idea.source ?? "(none)"}`,
    ...(tags ? [`tags: ${tags}`] : []),
    "",
    "--- IDEA ---",
    body || "(no body — judge from the title)",
  ].join("\n");
}

/** Map an idea_refine outcome to the fields to write (+ whether to advance). */
export function refineToData(outcome: AgentOutcome<IdeaRefineV1>): {
  data: Record<string, unknown>;
  recommendation: IdeaRefineRecommendation;
  advance: boolean;
} {
  let recommendation: IdeaRefineRecommendation = "error";
  let summary = "";
  let findings: Record<string, unknown> = {};

  if (outcome.data && typeof outcome.data.recommendation === "string") {
    recommendation = outcome.data.recommendation;
    summary = outcome.data.summary ?? "";
    findings = {
      angle: outcome.data.angle ?? "",
      audience_fit: outcome.data.audience_fit ?? null,
      suggested_surfaces: Array.isArray(outcome.data.suggested_surfaces) ? outcome.data.suggested_surfaces : [],
      notes: outcome.data.notes ?? "",
    };
  } else if (outcome.error) {
    summary = `idea_refine call failed: ${outcome.error}`;
  } else {
    summary = outcome.text?.slice(0, 2000) ?? "idea_refine returned no structured result (skill not available yet?)";
  }

  // Only a `refine` recommendation advances. `hold`/`kill`/`error` stay raw with
  // the recommendation attached — the human decides whether to promote or kill.
  const advance = recommendation === "refine";
  const data: Record<string, unknown> = {
    refine_recommendation: recommendation,
    refine_summary: summary,
    refine_findings: findings,
    refined_at: new Date().toISOString(),
    ...(advance ? { idea_status: "refined" } : {}),
  };
  return { data, recommendation, advance };
}

/** The Ideas afterChange hook — idea refinement as a reusable agent-edge. */
export const ideaRefineHook = agentHook<IdeaLike, IdeaRefineV1>({
  collection: "ideas",
  skillHint: IDEA_REFINE_SKILL,
  resultMime: IDEA_REFINE_MIME,
  contextKey: "ideaRefine",
  when: ({ doc, previousDoc, operation }) => {
    if (doc.idea_status !== "raw") return false;
    const contentChanged =
      JSON.stringify(doc.raw_notes) !== JSON.stringify(previousDoc?.raw_notes) ||
      doc.summary !== previousDoc?.summary ||
      doc.title !== previousDoc?.title;
    const enteredRaw = previousDoc?.idea_status !== "raw";
    return operation === "create" || contentChanged || enteredRaw;
  },
  buildText: ({ doc }) => buildRefinePrompt(doc),
  apply: async ({ payload, doc, outcome, update }) => {
    const { data, recommendation, advance } = refineToData(outcome);
    await update(data);
    payload.logger.info({
      msg: `[idea-refine] idea ${doc.id}: ${recommendation}${advance ? " → advanced to refined" : ""}`,
      ideaId: doc.id,
      recommendation,
    });
  },
});
