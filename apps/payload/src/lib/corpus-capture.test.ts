import { describe, expect, it, vi } from "vitest";

import { captureToCorpus } from "./corpus-capture";

const LEXICAL_BODY = { root: { children: [{ type: "paragraph", children: [{ text: "the published prose" }] }] } };

function fakePayload(opts: {
  existing?: unknown[];
  cut?: Record<string, unknown> | null;
  draft?: Record<string, unknown> | null;
  surfaceSlug?: string;
} = {}) {
  const { existing = [], cut = { id: 3, content: "fallback", draft: 9, surface: 5 }, draft = null, surfaceSlug = "blog-opening" } = opts;
  return {
    logger: { info: vi.fn(), error: vi.fn() },
    find: vi.fn().mockResolvedValue({ docs: existing }),
    findByID: vi.fn().mockImplementation(({ collection }: { collection: string }) => {
      if (collection === "cuts") return Promise.resolve(cut);
      if (collection === "drafts") return Promise.resolve(draft);
      if (collection === "surface-templates") return Promise.resolve({ surface_id: surfaceSlug });
      return Promise.resolve(null);
    }),
    create: vi.fn().mockResolvedValue({ id: 1 }),
  };
}

const PUB = { id: 7, title: "An agent-native CMS", channel: "blog", body: LEXICAL_BODY, cut: 3 };

describe("captureToCorpus", () => {
  it("captures the published output with provenance from the draft", async () => {
    const p = fakePayload({
      draft: { id: 9, ai_origin: "ai-draft-human-edited", ai_previous_output: "the AI version", voice_spec_revision: "abc", model_used: "protolabs/smart" },
    });
    await captureToCorpus(p as never, PUB);
    expect(p.create).toHaveBeenCalledTimes(1);
    const data = p.create.mock.calls[0][0].data;
    expect(data.id_code).toBe("pub-7");
    expect(data.origin).toBe("ai-draft-human-edited");
    expect(data.output).toContain("the published prose");
    expect(data.surface).toBe("blog-opening");
    expect(data.previous_output).toBe("the AI version");
    expect(data.voice_spec_revision).toBe("abc");
  });

  it("defaults origin to 'published' when there's no draft provenance", async () => {
    const p = fakePayload({ draft: null });
    await captureToCorpus(p as never, PUB);
    expect(p.create.mock.calls[0][0].data.origin).toBe("published");
  });

  it("is idempotent — skips when already captured", async () => {
    const p = fakePayload({ existing: [{ id: 1 }] });
    await captureToCorpus(p as never, PUB);
    expect(p.create).not.toHaveBeenCalled();
  });

  it("skips (logs) when there's no content to capture", async () => {
    const p = fakePayload({ cut: { id: 3, draft: 9, surface: 5 } }); // no cut.content
    await captureToCorpus(p as never, { id: 8, cut: 3 }); // no body either
    expect(p.create).not.toHaveBeenCalled();
    expect(p.logger.error).toHaveBeenCalled();
  });
});
