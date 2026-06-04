import { describe, expect, it, vi } from "vitest";

import type { AgentOutcome } from "./a2a/agent-hook";
import { applyDraft, buildDraftPrompt, type DraftGenV1, plainToLexical } from "./draft-gen";
import { richTextToPlain } from "./content-review";

function fakePayload() {
  return {
    logger: { info: vi.fn(), error: vi.fn() },
    create: vi.fn().mockResolvedValue({ id: 77 }),
  };
}

const FULL: DraftGenV1 = {
  title: "An agent-native CMS",
  body: "First paragraph.\n\nSecond paragraph with more.",
  voice_spec_revision: "abc123",
  model_used: "protolabs/smart",
};

function outcome(data: DraftGenV1 | null, opts: { error?: string; text?: string } = {}): AgentOutcome<DraftGenV1> {
  return { data, text: opts.text ?? null, error: opts.error ?? null };
}

describe("plainToLexical", () => {
  it("builds paragraphs that round-trip through richTextToPlain", () => {
    const lex = plainToLexical("First paragraph.\n\nSecond paragraph.");
    const root = (lex as { root: { children: unknown[] } }).root;
    expect(root.children).toHaveLength(2);
    const back = richTextToPlain(lex);
    expect(back).toContain("First paragraph.");
    expect(back).toContain("Second paragraph.");
  });
});

describe("buildDraftPrompt", () => {
  it("includes thesis, opening, closing, and the beats", () => {
    const p = buildDraftPrompt({
      id: 1,
      title: "T",
      thesis: "the bet",
      opening_move: "a specific moment",
      beats: [{ title: "beat one", notes: "n1" }, { title: "beat two" }],
      closing_turn: "the landing",
    });
    expect(p).toContain("thesis: the bet");
    expect(p).toContain("opening move: a specific moment");
    expect(p).toContain("closing turn: the landing");
    expect(p).toContain("beat one");
    expect(p).toContain("beat two");
  });

  it("returns null with no structure to draft from", () => {
    expect(buildDraftPrompt({ id: 1 })).toBeNull();
  });
});

describe("applyDraft", () => {
  it("creates a draft (ai-draft, status draft) linked to the outline with Lexical body", async () => {
    const p = fakePayload();
    await applyDraft(p as never, 9, outcome(FULL));
    expect(p.create).toHaveBeenCalledTimes(1);
    const arg = p.create.mock.calls[0][0];
    expect(arg.collection).toBe("drafts");
    expect(arg.data.title).toBe("An agent-native CMS");
    expect(arg.data.draft_status).toBe("draft");
    expect(arg.data.outline).toBe(9);
    expect(arg.data.ai_origin).toBe("ai-draft");
    expect(richTextToPlain(arg.data.body)).toContain("First paragraph.");
  });

  it("skips the create when there's no usable draft", async () => {
    const p = fakePayload();
    await applyDraft(p as never, 9, outcome(null, { error: "boom" }));
    expect(p.create).not.toHaveBeenCalled();
    expect(p.logger.error).toHaveBeenCalled();
  });
});
