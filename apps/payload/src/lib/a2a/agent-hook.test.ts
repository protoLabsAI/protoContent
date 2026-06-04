import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { agentHook, runAgentSkill } from "./agent-hook";

const MIME = "application/vnd.protolabs.test-v1+json";
const RESULT = { ok: true };

function resp(json: unknown, { ok = true, status = 200 } = {}): Response {
  return {
    ok,
    status,
    json: async () => json,
    text: async () => (typeof json === "string" ? json : JSON.stringify(json)),
  } as unknown as Response;
}

/** A reply carrying a structured DataPart in the returned task. */
function dataResp(value: unknown): Response {
  return resp({ result: { task: { history: [{ parts: [{ data: value, metadata: { mimeType: MIME } }] }] } } });
}

function stubFetch(r: Response): ReturnType<typeof vi.fn> {
  const fn = vi.fn().mockResolvedValue(r);
  vi.stubGlobal("fetch", fn);
  return fn;
}

function fakeReq() {
  return { payload: { logger: { info: vi.fn(), error: vi.fn() }, update: vi.fn().mockResolvedValue({}) } };
}

const flush = () => new Promise((r) => setTimeout(r, 5));

const ORIG = process.env.JON_A2A_URL;
beforeEach(() => {
  process.env.JON_A2A_URL = "http://jon:7870";
});
afterEach(() => {
  if (ORIG === undefined) delete process.env.JON_A2A_URL;
  else process.env.JON_A2A_URL = ORIG;
  vi.unstubAllGlobals();
});

describe("runAgentSkill", () => {
  it("returns parsed data on success", async () => {
    stubFetch(dataResp(RESULT));
    const out = await runAgentSkill<typeof RESULT>({ skillHint: "x", resultMime: MIME, text: "hi" });
    expect(out.data).toEqual(RESULT);
    expect(out.error).toBeNull();
  });

  it("returns an error (never throws) on transport failure", async () => {
    stubFetch(resp("boom", { ok: false, status: 500 }));
    const out = await runAgentSkill({ skillHint: "x", resultMime: MIME, text: "hi" });
    expect(out.data).toBeNull();
    expect(out.error).toMatch(/HTTP 500/);
  });
});

interface HookArgs {
  doc: { id: number; [k: string]: unknown };
  previousDoc?: unknown;
  operation: "create" | "update";
  req: ReturnType<typeof fakeReq>;
  context: Record<string, unknown>;
}

function makeHook(overrides: Record<string, unknown> = {}) {
  const apply = vi.fn().mockResolvedValue(undefined);
  const hook = agentHook<{ id: number }, typeof RESULT>({
    collection: "things",
    skillHint: "x",
    resultMime: MIME,
    contextKey: "xHook",
    when: () => true,
    buildText: () => "prompt",
    apply,
    ...overrides,
  });
  return { call: hook as unknown as (a: HookArgs) => unknown, apply };
}

describe("agentHook", () => {
  it("calls the agent and applies the outcome when it fires", async () => {
    const fetchMock = stubFetch(dataResp(RESULT));
    const { call, apply } = makeHook();
    const req = fakeReq();
    call({ doc: { id: 1 }, operation: "create", req, context: {} });

    await vi.waitFor(() => expect(apply).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalled();
    const arg = apply.mock.calls[0][0];
    expect(arg.outcome.data).toEqual(RESULT);

    // `update` is pre-bound with the collection, id, and recursion-guard context.
    await arg.update({ foo: 1 });
    expect(req.payload.update).toHaveBeenCalledWith(
      expect.objectContaining({ collection: "things", id: 1, context: { xHook: true } }),
    );
  });

  it("skips (no agent call) when the recursion-guard context is set", async () => {
    const fetchMock = stubFetch(dataResp(RESULT));
    const { call, apply } = makeHook();
    call({ doc: { id: 1 }, operation: "update", req: fakeReq(), context: { xHook: true } });
    await flush();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
  });

  it("skips when `when` returns false", async () => {
    const fetchMock = stubFetch(dataResp(RESULT));
    const { call, apply } = makeHook({ when: () => false });
    call({ doc: { id: 1 }, operation: "update", req: fakeReq(), context: {} });
    await flush();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
  });

  it("skips (no throw) when JON_A2A_URL is unset", async () => {
    delete process.env.JON_A2A_URL;
    const fetchMock = stubFetch(dataResp(RESULT));
    const { call, apply } = makeHook();
    call({ doc: { id: 1 }, operation: "create", req: fakeReq(), context: {} });
    await flush();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
  });

  it("skips when buildText returns null (empty input)", async () => {
    const fetchMock = stubFetch(dataResp(RESULT));
    const { call, apply } = makeHook({ buildText: () => null });
    call({ doc: { id: 1 }, operation: "create", req: fakeReq(), context: {} });
    await flush();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
  });
});
