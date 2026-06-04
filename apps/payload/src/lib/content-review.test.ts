import type { Payload } from "payload";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CONTENT_REVIEW_MIME,
  DEFAULT_REVIEW_SURFACE,
  isReviewConfigured,
  reviewDraft,
  richTextToPlain,
} from "./content-review";

function resp(json: unknown, { ok = true, status = 200 } = {}): Response {
  return {
    ok,
    status,
    json: async () => json,
    text: async () => (typeof json === "string" ? json : JSON.stringify(json)),
  } as unknown as Response;
}

/** A reply carrying a structured content-review-v1 DataPart in the returned task. */
function verdictResp(value: unknown): Response {
  return resp({
    result: { task: { history: [{ role: "ROLE_AGENT", parts: [{ data: value, metadata: { mimeType: CONTENT_REVIEW_MIME } }] }] } },
  });
}

function stubFetch(r: Response) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(r));
}

function fakePayload() {
  return {
    logger: { info: vi.fn(), error: vi.fn() },
    update: vi.fn().mockResolvedValue({}),
  } as unknown as Payload & { update: ReturnType<typeof vi.fn> };
}

const BODY = { root: { children: [{ type: "paragraph", children: [{ text: "Some draft text." }] }] } };
const draft = { id: 1, title: "T", body: BODY, voice_spec_revision: "abc123" };

describe("richTextToPlain", () => {
  it("concatenates lexical text nodes with block breaks", () => {
    const out = richTextToPlain({
      root: { children: [
        { type: "paragraph", children: [{ text: "Hello" }] },
        { type: "paragraph", children: [{ text: "World" }] },
      ] },
    });
    expect(out).toContain("Hello");
    expect(out).toContain("World");
    expect(out).toMatch(/Hello\n\nWorld/);
  });

  it("returns empty string for null / empty", () => {
    expect(richTextToPlain(null)).toBe("");
    expect(richTextToPlain({ root: { children: [] } })).toBe("");
  });
});

describe("isReviewConfigured", () => {
  it("tracks JON_A2A_URL", () => {
    process.env.JON_A2A_URL = "http://jon:7870";
    expect(isReviewConfigured()).toBe(true);
    delete process.env.JON_A2A_URL;
    expect(isReviewConfigured()).toBe(false);
  });
});

describe("reviewDraft", () => {
  const ORIG = process.env.JON_A2A_URL;
  beforeEach(() => {
    process.env.JON_A2A_URL = "http://jon:7870";
  });
  afterEach(() => {
    if (ORIG === undefined) delete process.env.JON_A2A_URL;
    else process.env.JON_A2A_URL = ORIG;
    vi.unstubAllGlobals();
  });

  it("no-ops (no fetch, no write) when JON_A2A_URL is unset", async () => {
    delete process.env.JON_A2A_URL;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const payload = fakePayload();
    await reviewDraft(payload, draft);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(payload.update).not.toHaveBeenCalled();
  });

  it("skips an empty-bodied draft", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const payload = fakePayload();
    await reviewDraft(payload, { id: 2, body: { root: { children: [] } } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(payload.update).not.toHaveBeenCalled();
  });

  it("sends a resolvable surface so jon's content_review can pick a register", async () => {
    const fetchMock = vi.fn().mockResolvedValue(verdictResp({ verdict: "pass", summary: "", findings: [] }));
    vi.stubGlobal("fetch", fetchMock);
    await reviewDraft(fakePayload(), draft);
    const sent = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string);
    expect(sent.params.message.parts[0].text).toContain(`surface: ${DEFAULT_REVIEW_SURFACE}`);
  });

  it("advances draft → reviewed on a clean pass", async () => {
    stubFetch(verdictResp({ verdict: "pass", summary: "clean", findings: [] }));
    const payload = fakePayload();
    await reviewDraft(payload, draft);
    const arg = payload.update.mock.calls[0][0];
    expect(arg.data.review_verdict).toBe("pass");
    expect(arg.data.draft_status).toBe("reviewed");
    expect(arg.context).toEqual({ contentReview: true });
  });

  it("stays at draft on changes_requested and records findings", async () => {
    stubFetch(verdictResp({
      verdict: "changes_requested",
      summary: "fix V7",
      findings: [{ rule: "V7", severity: "must-fix", note: "no manufactured excitement" }],
    }));
    const payload = fakePayload();
    await reviewDraft(payload, draft);
    const arg = payload.update.mock.calls[0][0];
    expect(arg.data.review_verdict).toBe("changes_requested");
    expect(arg.data.draft_status).toBeUndefined();
    expect(arg.data.review_findings).toHaveLength(1);
  });

  it("does NOT advance a 'pass' that still carries a must-fix finding", async () => {
    stubFetch(verdictResp({
      verdict: "pass",
      summary: "mostly",
      findings: [{ rule: "P8", severity: "must-fix", note: "still says money is voluntary" }],
    }));
    const payload = fakePayload();
    await reviewDraft(payload, draft);
    expect(payload.update.mock.calls[0][0].data.draft_status).toBeUndefined();
  });

  it("records verdict=error when the call fails, without throwing", async () => {
    stubFetch(resp("boom", { ok: false, status: 502 }));
    const payload = fakePayload();
    await expect(reviewDraft(payload, draft)).resolves.toBeUndefined();
    const arg = payload.update.mock.calls[0][0];
    expect(arg.data.review_verdict).toBe("error");
    expect(arg.data.draft_status).toBeUndefined();
  });

  it("records verdict=error with the text reply when no structured DataPart comes back", async () => {
    // No structured DataPart → text-only reply.
    stubFetch(resp({ result: { task: { history: [{ parts: [{ text: "I don't have that skill." }] }] } } }));
    const payload = fakePayload();
    await reviewDraft(payload, draft);
    const arg = payload.update.mock.calls[0][0];
    expect(arg.data.review_verdict).toBe("error");
    expect(arg.data.review_summary).toContain("don't have that skill");
  });
});
