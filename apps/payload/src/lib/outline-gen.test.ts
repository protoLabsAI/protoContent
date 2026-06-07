import { describe, expect, it, vi } from "vitest";

import type { AgentOutcome } from "./a2a/agent-hook";
import { applyOutline, buildOutlinePrompt, type OutlineGenV1 } from "./outline-gen";
import { resolveSurfaceId } from "./surfaces";

function fakePayload(surfaceDocs: { id: number }[] = [{ id: 5 }]) {
  return {
    logger: { info: vi.fn(), error: vi.fn() },
    find: vi.fn().mockResolvedValue({ docs: surfaceDocs }),
    create: vi.fn().mockResolvedValue({ id: 99 }),
  };
}

const FULL: OutlineGenV1 = {
  title: "An agent-native CMS",
  thesis: "Hooks make a content pipeline drive itself.",
  opening_move: "A draft saved fires a hook.",
  beats: [{ title: "The atom", notes: "hook→agent→writeback" }, { title: "The factory" }],
  closing_turn: "The board moves itself.",
  primary_surface: "blog-opening",
  target_length: "1500 words",
};

function outcome(data: OutlineGenV1 | null, opts: { error?: string; text?: string } = {}): AgentOutcome<OutlineGenV1> {
  return { data, text: opts.text ?? null, error: opts.error ?? null };
}

describe("buildOutlinePrompt", () => {
  it("includes title, summary, angle, and notes", () => {
    const p = buildOutlinePrompt({
      id: 1,
      title: "T",
      refine_summary: "sharp summary",
      refine_findings: { angle: "the thesis" },
      raw_notes: { root: { children: [{ type: "paragraph", children: [{ text: "a note" }] }] } },
    });
    expect(p).toContain("title: T");
    expect(p).toContain("sharp summary");
    expect(p).toContain("angle: the thesis");
    expect(p).toContain("a note");
  });

  it("returns null when there's nothing to build from", () => {
    expect(buildOutlinePrompt({ id: 1 })).toBeNull();
  });
});

describe("resolveSurfaceId", () => {
  it("returns the matched surface-template doc id", async () => {
    const p = fakePayload([{ id: 7 }]);
    expect(await resolveSurfaceId(p as never, "blog-opening")).toBe(7);
  });

  it("returns null when nothing resolves", async () => {
    const p = fakePayload([]);
    expect(await resolveSurfaceId(p as never, "nope")).toBeNull();
  });
});

describe("applyOutline", () => {
  it("creates a draft outline linked to the idea, with the resolved surface", async () => {
    const p = fakePayload([{ id: 5 }]);
    await applyOutline(p as never, 42, outcome(FULL));
    expect(p.create).toHaveBeenCalledTimes(1);
    const arg = p.create.mock.calls[0][0];
    expect(arg.collection).toBe("outlines");
    expect(arg.data.title).toBe("An agent-native CMS");
    expect(arg.data.outline_status).toBe("draft");
    expect(arg.data.idea).toBe(42);
    expect(arg.data.primary_surface).toBe(5);
    expect(arg.data.beats).toHaveLength(2);
  });

  it("skips the create when there's no usable outline (logs instead)", async () => {
    const p = fakePayload();
    await applyOutline(p as never, 42, outcome(null, { error: "boom" }));
    expect(p.create).not.toHaveBeenCalled();
    expect(p.logger.error).toHaveBeenCalled();
  });

  it("skips the create when no surface resolves", async () => {
    const p = fakePayload([]); // find returns no docs → no surface
    await applyOutline(p as never, 42, outcome(FULL));
    expect(p.create).not.toHaveBeenCalled();
  });
});
