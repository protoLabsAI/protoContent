import { afterEach, describe, expect, it, vi } from "vitest";

import { callSkill } from "./client";

const MIME = "application/vnd.protolabs.content-review-v1+json";
const VERDICT = { verdict: "pass", summary: "clean", findings: [] };

/** Minimal Response-like stub for the global fetch mock. */
function resp(json: unknown, { ok = true, status = 200 } = {}): Response {
  return {
    ok,
    status,
    json: async () => json,
    text: async () => (typeof json === "string" ? json : JSON.stringify(json)),
  } as unknown as Response;
}

function mockFetch(...responses: Response[]): ReturnType<typeof vi.fn> {
  const fn = vi.fn();
  for (const r of responses) fn.mockResolvedValueOnce(r);
  vi.stubGlobal("fetch", fn);
  return fn;
}

const opts = {
  baseUrl: "http://jon:7870",
  skillHint: "content_review",
  text: "review this",
  resultMime: MIME,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("callSkill", () => {
  it("extracts a member-discriminated DataPart by mime", async () => {
    mockFetch(
      resp({ result: { parts: [{ content: { $case: "data", value: VERDICT }, metadata: { mimeType: MIME } }] } }),
    );
    const res = await callSkill<typeof VERDICT>(opts);
    expect(res.data).toEqual(VERDICT);
  });

  it("extracts a flattened-shape DataPart from artifacts", async () => {
    mockFetch(
      resp({ result: { artifacts: [{ parts: [{ kind: "data", data: VERDICT, metadata: { mimeType: MIME } }] }] } }),
    );
    const res = await callSkill<typeof VERDICT>(opts);
    expect(res.data).toEqual(VERDICT);
  });

  it("returns text and null data when there's no matching DataPart", async () => {
    mockFetch(resp({ result: { parts: [{ kind: "text", text: "looks good" }] } }));
    const res = await callSkill(opts);
    expect(res.data).toBeNull();
    expect(res.text).toBe("looks good");
  });

  it("ignores a DataPart whose mime doesn't match", async () => {
    mockFetch(
      resp({ result: { parts: [{ content: { $case: "data", value: VERDICT }, metadata: { mimeType: "application/other+json" } }] } }),
    );
    const res = await callSkill(opts);
    expect(res.data).toBeNull();
  });

  it("sends skillHint in message metadata and targets /a2a", async () => {
    const fn = mockFetch(resp({ result: { parts: [] } }));
    await callSkill(opts);
    const [url, init] = fn.mock.calls[0];
    expect(url).toBe("http://jon:7870/a2a");
    const body = JSON.parse((init as RequestInit).body as string);
    expect(body.method).toBe("message/send");
    expect(body.params.message.metadata.skillHint).toBe("content_review");
  });

  it("sends X-API-Key when apiKey is provided", async () => {
    const fn = mockFetch(resp({ result: { parts: [] } }));
    await callSkill({ ...opts, apiKey: "secret-key" });
    const headers = (fn.mock.calls[0][1] as RequestInit).headers as Record<string, string>;
    expect(headers["X-API-Key"]).toBe("secret-key");
    expect(headers.Authorization).toBeUndefined();
  });

  it("polls tasks/get until a terminal state", async () => {
    vi.useFakeTimers();
    const fn = mockFetch(
      resp({ result: { id: "t1", status: { state: "working" } } }),
      resp({ result: { id: "t1", status: { state: "completed" }, artifacts: [{ parts: [{ kind: "data", data: VERDICT, metadata: { mimeType: MIME } }] }] } }),
    );
    const p = callSkill<typeof VERDICT>(opts);
    await vi.advanceTimersByTimeAsync(1100);
    const res = await p;
    expect(res.state).toBe("completed");
    expect(res.data).toEqual(VERDICT);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(JSON.parse((fn.mock.calls[1][1] as RequestInit).body as string).method).toBe("tasks/get");
  });

  it("throws on a non-2xx response", async () => {
    mockFetch(resp("boom", { ok: false, status: 500 }));
    await expect(callSkill(opts)).rejects.toThrow(/HTTP 500/);
  });

  it("throws on a JSON-RPC error", async () => {
    mockFetch(resp({ error: { code: -32009, message: "VERSION_NOT_SUPPORTED" } }));
    await expect(callSkill(opts)).rejects.toThrow(/A2A error/);
  });
});
