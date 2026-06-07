import { afterEach, describe, expect, it, vi } from "vitest";

import { callSkill } from "./client";

const MIME = "application/vnd.protolabs.content-review-v1+json";
const VERDICT = { verdict: "pass", summary: "clean", findings: [] };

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
  apiKey: "secret-key",
  skillHint: "content_review",
  text: "review this",
  resultMime: MIME,
};

afterEach(() => vi.unstubAllGlobals());

describe("callSkill (a2a 1.0 / SendMessage)", () => {
  it("extracts the structured DataPart from the returned task (history)", async () => {
    mockFetch(
      resp({ result: { task: { history: [{ role: "ROLE_AGENT", parts: [{ data: VERDICT, metadata: { mimeType: MIME } }] }] } } }),
    );
    expect((await callSkill<typeof VERDICT>(opts)).data).toEqual(VERDICT);
  });

  it("finds the DataPart deep in task.artifacts", async () => {
    mockFetch(resp({ result: { task: { artifacts: [{ parts: [{ data: VERDICT, metadata: { mimeType: MIME } }] }] } } }));
    expect((await callSkill<typeof VERDICT>(opts)).data).toEqual(VERDICT);
  });

  it("ignores a non-matching mime and returns text", async () => {
    mockFetch(
      resp({ result: { task: { history: [{ parts: [{ text: "looks good" }, { data: { x: 1 }, metadata: { mimeType: "application/other+json" } }] }] } } }),
    );
    const r = await callSkill(opts);
    expect(r.data).toBeNull();
    expect(r.text).toBe("looks good");
  });

  it("sends SendMessage + A2A-Version + skillHint + X-API-Key in the right shape", async () => {
    const fn = mockFetch(resp({ result: { task: {} } }));
    await callSkill(opts);
    const [url, init] = fn.mock.calls[0];
    expect(url).toBe("http://jon:7870/a2a");
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers["A2A-Version"]).toBe("1.0");
    expect(headers["X-API-Key"]).toBe("secret-key");
    const body = JSON.parse((init as RequestInit).body as string);
    expect(body.method).toBe("SendMessage");
    expect(body.params.metadata.skillHint).toBe("content_review");
    expect(body.params.message.role).toBe("ROLE_USER");
    expect(body.params.message.parts[0].text).toBe("review this");
  });

  it("throws on a non-2xx response", async () => {
    mockFetch(resp("boom", { ok: false, status: 500 }));
    await expect(callSkill(opts)).rejects.toThrow(/HTTP 500/);
  });

  it("throws on a JSON-RPC error (e.g. version not supported)", async () => {
    mockFetch(resp({ error: { code: -32009, message: "VERSION_NOT_SUPPORTED" } }));
    await expect(callSkill(opts)).rejects.toThrow(/A2A error/);
  });
});
