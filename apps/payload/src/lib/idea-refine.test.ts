import { describe, expect, it } from "vitest";

import type { AgentOutcome } from "./a2a/agent-hook";
import { buildRefinePrompt, type IdeaRefineV1, refineToData } from "./idea-refine";

function outcome(data: IdeaRefineV1 | null, opts: { error?: string; text?: string } = {}): AgentOutcome<IdeaRefineV1> {
  return { data, text: opts.text ?? null, error: opts.error ?? null };
}

const FULL: IdeaRefineV1 = {
  recommendation: "refine",
  summary: "Sharper one-liner.",
  angle: "The thesis it would land.",
  audience_fit: { passes: true, note: "ready for where we are in the space" },
  suggested_surfaces: ["blog-opening", "twitter-thread"],
  notes: "tighten the open",
};

describe("buildRefinePrompt", () => {
  it("includes title, body, and tags", () => {
    const p = buildRefinePrompt({
      id: 1,
      title: "An agent-native CMS",
      summary: "the spark",
      raw_notes: { root: { children: [{ type: "paragraph", children: [{ text: "free-form notes here" }] }] } },
      tags: [{ tag: "pipeline" }],
    });
    expect(p).toContain("title: An agent-native CMS");
    expect(p).toContain("the spark");
    expect(p).toContain("free-form notes here");
    expect(p).toContain("tags: pipeline");
  });

  it("returns null when there's nothing to judge", () => {
    expect(buildRefinePrompt({ id: 1 })).toBeNull();
  });

  it("judges from the title alone", () => {
    expect(buildRefinePrompt({ id: 1, title: "Just a title" })).toContain("Just a title");
  });
});

describe("refineToData", () => {
  it("advances raw → refined on a refine recommendation and packs findings", () => {
    const { data, recommendation, advance } = refineToData(outcome(FULL));
    expect(recommendation).toBe("refine");
    expect(advance).toBe(true);
    expect(data.idea_status).toBe("refined");
    expect(data.refine_recommendation).toBe("refine");
    expect(data.refine_summary).toBe("Sharper one-liner.");
    const findings = data.refine_findings as Record<string, unknown>;
    expect(findings.angle).toBe("The thesis it would land.");
    expect(findings.suggested_surfaces).toEqual(["blog-opening", "twitter-thread"]);
  });

  it("holds at raw on a hold recommendation (no advance)", () => {
    const { data, advance } = refineToData(outcome({ ...FULL, recommendation: "hold" }));
    expect(advance).toBe(false);
    expect(data.idea_status).toBeUndefined();
    expect(data.refine_recommendation).toBe("hold");
  });

  it("does not advance on kill", () => {
    expect(refineToData(outcome({ ...FULL, recommendation: "kill" })).data.idea_status).toBeUndefined();
  });

  it("records error (no advance) when the call fails", () => {
    const { data, recommendation } = refineToData(outcome(null, { error: "boom" }));
    expect(recommendation).toBe("error");
    expect(data.refine_recommendation).toBe("error");
    expect(data.idea_status).toBeUndefined();
    expect(data.refine_summary).toContain("boom");
  });

  it("records error with the text reply when there's no structured result", () => {
    const { data } = refineToData(outcome(null, { text: "I don't have that skill." }));
    expect(data.refine_recommendation).toBe("error");
    expect(data.refine_summary).toContain("don't have that skill");
  });
});
