import { describe, expect, it, vi } from "vitest";

import type { AgentOutcome } from "./a2a/agent-hook";
import { buildCutReviewPrompt, type CutReviewV1, cutVerdictToData } from "./cut-review";

function fakePayload(slug = "twitter-thread") {
  return {
    logger: { info: vi.fn(), error: vi.fn() },
    findByID: vi.fn().mockResolvedValue({ surface_id: slug }),
  };
}

function outcome(data: CutReviewV1 | null, opts: { error?: string; text?: string } = {}): AgentOutcome<CutReviewV1> {
  return { data, text: opts.text ?? null, error: opts.error ?? null };
}

describe("buildCutReviewPrompt", () => {
  it("resolves the surface slug from an id and targets that register", async () => {
    const p = fakePayload("twitter-thread");
    const prompt = await buildCutReviewPrompt(p as never, { id: 1, content: "1/ a thread", surface: 5 });
    expect(p.findByID).toHaveBeenCalled();
    expect(prompt).toContain("twitter-thread");
    expect(prompt).toContain("1/ a thread");
  });

  it("uses a populated surface ref without a DB lookup", async () => {
    const p = fakePayload();
    const prompt = await buildCutReviewPrompt(p as never, { id: 1, content: "x", surface: { surface_id: "linkedin" } });
    expect(prompt).toContain("linkedin");
    expect(p.findByID).not.toHaveBeenCalled();
  });

  it("returns null on empty content", async () => {
    expect(await buildCutReviewPrompt(fakePayload() as never, { id: 1 })).toBeNull();
  });
});

describe("cutVerdictToData", () => {
  it("maps a pass and never advances the cut", () => {
    const { data, verdict } = cutVerdictToData(outcome({ verdict: "pass", summary: "clean", findings: [] }));
    expect(verdict).toBe("pass");
    expect(data.review_verdict).toBe("pass");
    expect(data.cut_status).toBeUndefined(); // approve stays human
  });

  it("records error on a failed call", () => {
    const { data, verdict } = cutVerdictToData(outcome(null, { error: "boom" }));
    expect(verdict).toBe("error");
    expect(data.review_verdict).toBe("error");
    expect(data.review_summary).toContain("boom");
  });
});
