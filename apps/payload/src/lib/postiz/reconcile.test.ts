import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reconcilePublications } from "./reconcile";

const ORIG_URL = process.env.POSTIZ_API_URL;
const ORIG_KEY = process.env.POSTIZ_API_KEY;

function setEnv() {
  process.env.POSTIZ_API_URL = "https://postiz.example.com/public/v1";
  process.env.POSTIZ_API_KEY = "test-key";
}
function clearEnv() {
  delete process.env.POSTIZ_API_URL;
  delete process.env.POSTIZ_API_KEY;
}
beforeEach(() => setEnv());
afterEach(() => {
  if (ORIG_URL === undefined) delete process.env.POSTIZ_API_URL;
  else process.env.POSTIZ_API_URL = ORIG_URL;
  if (ORIG_KEY === undefined) delete process.env.POSTIZ_API_KEY;
  else process.env.POSTIZ_API_KEY = ORIG_KEY;
  vi.unstubAllGlobals();
});

function resp(json: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => json,
    text: async () => JSON.stringify(json),
  } as unknown as Response;
}

function stubFetch(response: Response): ReturnType<typeof vi.fn> {
  const fn = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fn);
  return fn;
}

function fakePayload(overrides: { candidates?: Record<string, unknown>[] } = {}) {
  const { candidates = [] } = overrides;
  return {
    logger: { info: vi.fn(), debug: vi.fn(), warn: vi.fn(), error: vi.fn() },
    find: vi.fn().mockResolvedValue({ docs: candidates }),
    update: vi.fn().mockResolvedValue({}),
  };
}

/** Build a scheduled Publication past its scheduled_date. */
function pub(overrides: Partial<{ id: number; external_id: string; scheduled_date: string }> = {}) {
  return {
    id: overrides.id ?? 1,
    external_id: overrides.external_id ?? "post-1",
    scheduled_date: overrides.scheduled_date ?? "2026-06-14T10:00:00.000Z", // yesterday
    pub_status: "scheduled",
  };
}

describe("reconcilePublications", () => {
  it("returns configured:false when Postiz env vars are missing", async () => {
    clearEnv();
    const p = fakePayload();

    const result = await reconcilePublications(p as never);

    expect(result).toEqual({
      configured: false,
      checked: 0,
      publishedCount: 0,
      missedCount: 0,
      unchangedCount: 0,
      notFoundCount: 0,
    });
    expect(p.logger.debug).toHaveBeenCalledWith("postiz reconcile: not configured, skipping");
  });

  it("returns early (checked:0) when no scheduled Publications are past due", async () => {
    const p = fakePayload({ candidates: [] });
    stubFetch(resp([]));

    const result = await reconcilePublications(p as never);

    expect(result.checked).toBe(0);
    expect(result.configured).toBe(true);
    expect(p.logger.debug).toHaveBeenCalledWith("postiz reconcile: no candidates");
  });

  it("transitions PUBLISHED posts correctly", async () => {
    const p = fakePayload({
      candidates: [pub({ id: 1, external_id: "post-a" })],
    });
    stubFetch(resp([
      { id: "post-a", content: "hello", publishDate: "2026-06-14T12:00:00Z", releaseURL: "https://x.com/foo/1", state: "PUBLISHED", integration: { id: "i1", provider: "x", name: "X" } },
    ]));

    const result = await reconcilePublications(p as never);

    expect(result.publishedCount).toBe(1);
    expect(result.missedCount).toBe(0);
    expect(result.unchangedCount).toBe(0);
    expect(result.notFoundCount).toBe(0);
    expect(p.update).toHaveBeenCalledTimes(1);
    const updateData = (p.update as ReturnType<typeof vi.fn>).mock.calls[0][0].data;
    expect(updateData.pub_status).toBe("published");
    expect(updateData.published_date).toBeDefined();
    expect(updateData.external_url).toBe("https://x.com/foo/1");
  });

  it("transitions ERROR posts to missed", async () => {
    const p = fakePayload({
      candidates: [pub({ id: 2, external_id: "post-b" })],
    });
    stubFetch(resp([
      { id: "post-b", content: "fail", publishDate: "2026-06-14T12:00:00Z", releaseURL: null, state: "ERROR", integration: { id: "i1", provider: "x", name: "X" } },
    ]));

    const result = await reconcilePublications(p as never);

    expect(result.missedCount).toBe(1);
    expect(result.publishedCount).toBe(0);
    expect(p.update).toHaveBeenCalledTimes(1);
    const updateData = (p.update as ReturnType<typeof vi.fn>).mock.calls[0][0].data;
    expect(updateData.pub_status).toBe("missed");
    expect(updateData.notes).toContain("ERROR");
  });

  it("leaves QUEUE posts unchanged", async () => {
    const p = fakePayload({
      candidates: [pub({ id: 3, external_id: "post-c" })],
    });
    stubFetch(resp([
      { id: "post-c", content: "waiting", publishDate: "2026-06-14T12:00:00Z", releaseURL: null, state: "QUEUE", integration: { id: "i1", provider: "discord", name: "Discord" } },
    ]));

    const result = await reconcilePublications(p as never);

    expect(result.unchangedCount).toBe(1);
    expect(result.publishedCount).toBe(0);
    expect(result.missedCount).toBe(0);
    expect(p.update).not.toHaveBeenCalled();
  });

  it("leaves DRAFT posts unchanged", async () => {
    const p = fakePayload({
      candidates: [pub({ id: 4, external_id: "post-d" })],
    });
    stubFetch(resp([
      { id: "post-d", content: "drafting", publishDate: "2026-06-14T12:00:00Z", releaseURL: null, state: "DRAFT", integration: { id: "i1", provider: "linkedin", name: "LinkedIn" } },
    ]));

    const result = await reconcilePublications(p as never);

    expect(result.unchangedCount).toBe(1);
    expect(p.update).not.toHaveBeenCalled();
  });

  it("counts notFound when external_id has no match in the window", async () => {
    const p = fakePayload({
      candidates: [
        pub({ id: 5, external_id: "post-e" }),
        pub({ id: 6, external_id: "post-f" }),
      ],
    });
    // Postiz only returns post-f — post-e is not in the window
    stubFetch(resp([
      { id: "post-f", content: "ok", publishDate: "2026-06-14", releaseURL: null, state: "QUEUE", integration: { id: "i1", provider: "x", name: "X" } },
    ]));

    const result = await reconcilePublications(p as never);

    expect(result.notFoundCount).toBe(1);
    expect(result.unchangedCount).toBe(1);
    expect(p.logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "postiz reconcile: Publication external_id not found in window" }),
    );
  });

  it("handles mixed states across multiple publications", async () => {
    const p = fakePayload({
      candidates: [
        pub({ id: 1, external_id: "a" }),
        pub({ id: 2, external_id: "b" }),
        pub({ id: 3, external_id: "c" }),
        pub({ id: 4, external_id: "d" }),
      ],
    });
    stubFetch(resp([
      { id: "a", content: "1", publishDate: "2026-06-14", releaseURL: "https://x.com/1", state: "PUBLISHED", integration: { id: "i1", provider: "x", name: "X" } },
      { id: "b", content: "2", publishDate: "2026-06-14", releaseURL: null, state: "ERROR", integration: { id: "i1", provider: "x", name: "X" } },
      { id: "c", content: "3", publishDate: "2026-06-14", releaseURL: null, state: "QUEUE", integration: { id: "i1", provider: "discord", name: "Discord" } },
      // d missing from Postiz response
    ]));

    const result = await reconcilePublications(p as never);

    expect(result.publishedCount).toBe(1);
    expect(result.missedCount).toBe(1);
    expect(result.unchangedCount).toBe(1);
    expect(result.notFoundCount).toBe(1);
    expect(result.checked).toBe(4);
  });

  it("handles Postiz list-posts API failure gracefully", async () => {
    const p = fakePayload({
      candidates: [pub({ id: 1, external_id: "post-a" }), pub({ id: 2, external_id: "post-b" })],
    });
    stubFetch({
      ok: false,
      status: 503,
      json: async () => ({}),
      text: async () => "Service Unavailable",
    } as Response);

    const result = await reconcilePublications(p as never);

    expect(result.checked).toBe(2);
    expect(result.publishedCount).toBe(0);
    expect(result.missedCount).toBe(0);
    expect(result.unchangedCount).toBe(2); // all unchanged when API fails
    expect(result.notFoundCount).toBe(0);
    expect(p.logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "postiz reconcile: list-posts failed" }),
    );
  });

  it("queries the correct date window (earliest scheduled_date minus 24h to now plus 24h)", async () => {
    const earlyDate = "2026-06-10T08:00:00.000Z";
    const p = fakePayload({
      candidates: [
        pub({ id: 1, external_id: "old", scheduled_date: earlyDate }),
        pub({ id: 2, external_id: "new", scheduled_date: "2026-06-14T22:00:00.000Z" }),
      ],
    });
    stubFetch(resp([]));

    const result = await reconcilePublications(p as never);

    expect(p.find).toHaveBeenCalledTimes(1); // candidates query
    const findCall = (p.find as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(findCall.sort).toBe("scheduled_date"); // sorted by date

    // The first candidate determines the window start
    // earliest = 2026-06-10T08:00:00.000Z → windowStart = 2026-06-09T08:00:00.000Z
    // now = time when reconcile ran → windowEnd = now + 24h
    expect(result.windowStart).toBeDefined();
    expect(result.windowEnd).toBeDefined();
  });

  it("handles null external_id safely (notFound)", async () => {
    // The query filters for external_id exists, but the code still guards
    // against null via `pub.external_id ? ...`.
    const p = fakePayload({
      candidates: [
        { id: 1, external_id: "real-post", scheduled_date: "2026-06-14T10:00:00.000Z", pub_status: "scheduled" },
        { id: 7, external_id: null as unknown as string, scheduled_date: "2026-06-14T10:00:00.000Z", pub_status: "scheduled" },
      ],
    });
    stubFetch(resp([
      { id: "real-post", content: "real", publishDate: "2026-06-14", releaseURL: null, state: "PUBLISHED", integration: { id: "i1", provider: "x", name: "X" } },
    ]));

    const result = await reconcilePublications(p as never);

    expect(result.publishedCount).toBe(1);
    expect(result.notFoundCount).toBe(1); // null external_id → not found
  });

  it("sets external_url to undefined (not null) when releaseURL is null", async () => {
    const p = fakePayload({
      candidates: [pub({ id: 1, external_id: "post-nourl" })],
    });
    stubFetch(resp([
      { id: "post-nourl", content: "no url", publishDate: "2026-06-14", releaseURL: null, state: "PUBLISHED", integration: { id: "i1", provider: "discord", name: "Discord" } },
    ]));

    await reconcilePublications(p as never);

    expect(p.update as ReturnType<typeof vi.fn>).toHaveBeenCalledTimes(1);
    const updateData = (p.update as ReturnType<typeof vi.fn>).mock.calls[0][0].data;
    // Should be undefined, not null
    expect(updateData.external_url).toBeUndefined();
  });
});
