import { describe, expect, it, vi } from "vitest";

import type { AgentOutcome } from "./a2a/agent-hook";
import { applyCuts, buildCutPrompt, type CutGenV1 } from "./cut-gen";

function fakePayload(surfaceIdBySlug: Record<string, number> = { "twitter-thread": 1, linkedin: 2 }) {
  return {
    logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
    find: vi.fn().mockImplementation(({ where }: { where: { surface_id?: { equals?: string } } }) => {
      const slug = where?.surface_id?.equals;
      const id = slug ? surfaceIdBySlug[slug] : undefined;
      return Promise.resolve({ docs: id ? [{ id }] : [] });
    }),
    create: vi.fn().mockResolvedValue({ id: 50 }),
  };
}

const RESULT: CutGenV1 = {
  cuts: [
    { surface: "twitter-thread", title: "The thread", content: "1/ hooks make a CMS drive itself" },
    { surface: "linkedin", content: "A locked draft fans into channel cuts." },
  ],
};

function outcome(data: CutGenV1 | null, opts: { error?: string; text?: string } = {}): AgentOutcome<CutGenV1> {
  return { data, text: opts.text ?? null, error: opts.error ?? null };
}

describe("buildCutPrompt", () => {
  it("includes the draft text + title", () => {
    const p = buildCutPrompt({
      id: 1,
      title: "T",
      body: { root: { children: [{ type: "paragraph", children: [{ text: "the draft body" }] }] } },
    });
    expect(p).toContain("title: T");
    expect(p).toContain("the draft body");
  });

  it("returns null on an empty body", () => {
    expect(buildCutPrompt({ id: 1 })).toBeNull();
  });
});

describe("applyCuts", () => {
  it("creates one drafted cut per resolvable surface, linked to the draft", async () => {
    const p = fakePayload();
    await applyCuts(p as never, 9, outcome(RESULT));
    expect(p.create).toHaveBeenCalledTimes(2);
    const first = p.create.mock.calls[0][0];
    expect(first.collection).toBe("cuts");
    expect(first.data.cut_status).toBe("drafted");
    expect(first.data.draft).toBe(9);
    expect(first.data.surface).toBe(1);
    expect(first.data.content).toBe("1/ hooks make a CMS drive itself");
  });

  it("skips a cut whose surface doesn't resolve (no fallback relabel)", async () => {
    const p = fakePayload({ "twitter-thread": 1 }); // linkedin + blog-opening both missing
    await applyCuts(p as never, 9, outcome(RESULT));
    expect(p.create).toHaveBeenCalledTimes(1); // only the twitter-thread cut
    expect(p.create.mock.calls[0][0].data.surface).toBe(1);
  });

  it("skips entirely (logs) when no cuts are produced", async () => {
    const p = fakePayload();
    await applyCuts(p as never, 9, outcome(null, { error: "boom" }));
    expect(p.create).not.toHaveBeenCalled();
    expect(p.logger.error).toHaveBeenCalled();
  });
});
