import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { maybePublishCutViaPostiz } from "./publish";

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

function fakePayload(overrides: {
  surface?: Record<string, unknown> | null;
  publications?: Record<string, unknown>[];
} = {}) {
  const { surface = { id: 5, surface_id: "twitter-single", postiz_integration_id: "int-x", postiz_platform_type: "x" }, publications = [{ id: 10, cut: 3, scheduled_date: "2026-06-20T10:00:00.000Z", external_id: null, pub_status: "scheduled" }] } = overrides;
  return {
    logger: { info: vi.fn(), debug: vi.fn(), warn: vi.fn(), error: vi.fn() },
    findByID: vi.fn().mockResolvedValue(surface),
    find: vi.fn().mockResolvedValue({ docs: publications }),
    update: vi.fn().mockResolvedValue({}),
  };
}

const CUT = {
  id: 3,
  title: "a tweet cut",
  content: "hello world from the studio",
  draft: 9,
  surface: 5,
};

describe("maybePublishCutViaPostiz", () => {
  it("skips when Postiz is not configured (returns null)", async () => {
    clearEnv();
    const p = fakePayload();

    const result = await maybePublishCutViaPostiz(p as never, CUT);

    expect(result).toBeNull();
    expect(p.logger.debug).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "postiz: not configured, skipping" }),
    );
  });

  it("skips when surface cannot be resolved", async () => {
    const p = fakePayload({ surface: null });
    stubFetch(resp([{ postId: "post-1", integration: "int-x" }]));

    const result = await maybePublishCutViaPostiz(p as never, CUT);

    expect(result).toBeNull();
    expect(p.logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "postiz: cut has no resolvable surface" }),
    );
  });

  it("skips when surface has no postiz_integration_id", async () => {
    const p = fakePayload({ surface: { id: 5, surface_id: "blog-opening", postiz_integration_id: undefined } });

    const result = await maybePublishCutViaPostiz(p as never, CUT);

    expect(result).toBeNull();
    expect(p.logger.debug).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "postiz: surface has no integration_id; skipping (on-site-only surface)" }),
    );
  });

  it("skips when surface has integration_id but no platform_type", async () => {
    const p = fakePayload({ surface: { id: 5, surface_id: "twitter-single", postiz_integration_id: "int-x", postiz_platform_type: undefined } });

    const result = await maybePublishCutViaPostiz(p as never, CUT);

    expect(result).toBeNull();
    expect(p.logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "postiz: surface has integration_id but no platform_type; skipping" }),
    );
  });

  it("skips when no Publication exists for the cut", async () => {
    const p = fakePayload({ publications: [] });
    stubFetch(resp([{ postId: "post-1", integration: "int-x" }]));

    const result = await maybePublishCutViaPostiz(p as never, CUT);

    expect(result).toBeNull();
    expect(p.logger.debug).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "postiz: no Publication for cut; skipping (no schedule attached)" }),
    );
  });

  it("skips (returns existing external_id) when Publication already has one", async () => {
    const p = fakePayload({
      publications: [{ id: 10, cut: 3, scheduled_date: "2026-06-20T10:00:00.000Z", external_id: "existing-post-id", pub_status: "scheduled" }],
    });

    const result = await maybePublishCutViaPostiz(p as never, CUT);

    expect(result).toBe("existing-post-id");
    expect(p.logger.debug).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "postiz: Publication already has external_id; not re-submitting" }),
    );
  });

  it("skips when Publication has no scheduled_date", async () => {
    const p = fakePayload({
      publications: [{ id: 10, cut: 3, scheduled_date: null, external_id: null, pub_status: "draft" }],
    });

    const result = await maybePublishCutViaPostiz(p as never, CUT);

    expect(result).toBeNull();
    expect(p.logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "postiz: Publication has no scheduled_date; cannot submit to Postiz" }),
    );
  });

  it("submits the cut to Postiz and stores external_id + transitions to scheduled", async () => {
    const p = fakePayload();
    stubFetch(resp([{ postId: "post-42", integration: "int-x" }]));

    const result = await maybePublishCutViaPostiz(p as never, CUT);

    expect(result).toBe("post-42");
    expect(p.update).toHaveBeenCalledTimes(1);
    expect(p.update).toHaveBeenCalledWith({
      collection: "publications",
      id: 10,
      data: {
        external_id: "post-42",
        pub_status: "scheduled",
      },
    });
    expect(p.logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        msg: "postiz: cut submitted successfully",
        cutId: 3,
        publicationId: 10,
        postizPostId: "post-42",
      }),
    );
  });

  it("passes postiz_settings_extra from surface to the Postiz request", async () => {
    const p = fakePayload({
      surface: { id: 5, surface_id: "twitter-single", postiz_integration_id: "int-x", postiz_platform_type: "x", postiz_settings_extra: { threadCount: 5 } },
    });
    const fetchMock = stubFetch(resp([{ postId: "post-43", integration: "int-x" }]));

    await maybePublishCutViaPostiz(p as never, CUT);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.posts[0].settings.__type).toBe("x");
    expect(body.posts[0].settings.threadCount).toBe(5);
  });

  it("resolves a surface referenced as an object (populated relationship)", async () => {
    const p = fakePayload();
    // findByID returns a populated surface; cut.surface is the raw ID
    const fetchMock = stubFetch(resp([{ postId: "post-44", integration: "int-x" }]));

    const result = await maybePublishCutViaPostiz(p as never, { ...CUT, surface: { id: 5, surface_id: "some-surface" } } as never);

    expect(result).toBe("post-44");
    // Verify the findByID is called with unwrapped ID (5)
    expect(p.findByID).toHaveBeenCalledWith({ collection: "surface-templates", id: 5 });
  });

  it("throws when Postiz create-post returns no postId", async () => {
    const p = fakePayload();
    stubFetch(resp([])); // empty array — no postId

    await expect(maybePublishCutViaPostiz(p as never, CUT)).rejects.toThrow("postiz: create-post returned no postId");
  });

  it("finds the Publication by cut relationship", async () => {
    const p = fakePayload();
    stubFetch(resp([{ postId: "post-45", integration: "int-x" }]));

    await maybePublishCutViaPostiz(p as never, CUT);

    expect(p.find).toHaveBeenCalledWith({
      collection: "publications",
      where: { cut: { equals: 3 } },
      limit: 1,
    });
  });
});
