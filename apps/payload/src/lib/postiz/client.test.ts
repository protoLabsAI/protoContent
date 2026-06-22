import { afterEach, describe, expect, it, vi } from "vitest";

import { createPost, listPosts, postizConfigured } from "./client";

const API_URL = "https://postiz.example.com/public/v1";
const API_KEY = "test-api-key-123";

const ORIG_URL = process.env.POSTIZ_API_URL;
const ORIG_KEY = process.env.POSTIZ_API_KEY;

function setEnv() {
  process.env.POSTIZ_API_URL = API_URL;
  process.env.POSTIZ_API_KEY = API_KEY;
}
function clearEnv() {
  delete process.env.POSTIZ_API_URL;
  delete process.env.POSTIZ_API_KEY;
}
afterEach(() => {
  if (ORIG_URL === undefined) delete process.env.POSTIZ_API_URL;
  else process.env.POSTIZ_API_URL = ORIG_URL;
  if (ORIG_KEY === undefined) delete process.env.POSTIZ_API_KEY;
  else process.env.POSTIZ_API_KEY = ORIG_KEY;
  vi.unstubAllGlobals();
});

function resp(json: unknown, { ok = true, status = 200 } = {}): Response {
  return {
    ok,
    status,
    json: async () => json,
    text: async () => (typeof json === "string" ? json : JSON.stringify(json)),
  } as unknown as Response;
}

function stubFetch(response: Response): ReturnType<typeof vi.fn> {
  const fn = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("postizConfigured", () => {
  it("returns true when both env vars are set", () => {
    setEnv();
    expect(postizConfigured()).toBe(true);
  });

  it("returns false when POSTIZ_API_URL is missing", () => {
    clearEnv();
    process.env.POSTIZ_API_KEY = API_KEY;
    expect(postizConfigured()).toBe(false);
  });

  it("returns false when POSTIZ_API_KEY is missing", () => {
    clearEnv();
    process.env.POSTIZ_API_URL = API_URL;
    expect(postizConfigured()).toBe(false);
  });

  it("returns false when both env vars are missing", () => {
    clearEnv();
    expect(postizConfigured()).toBe(false);
  });
});

describe("createPost", () => {
  const REQUEST = {
    type: "schedule" as const,
    date: "2026-06-15T10:00:00.000Z",
    shortLink: false,
    tags: [],
    posts: [
      {
        integration: { id: "int-abc" },
        value: [{ content: "hello world" }],
        settings: { __type: "x" },
      },
    ],
  };

  it("sends the request with correct auth and returns the response items", async () => {
    setEnv();
    const fetchMock = stubFetch(resp([{ postId: "post-1", integration: "int-abc" }]));

    const result = await createPost(REQUEST);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/posts`);
    expect((init as RequestInit).method).toBe("POST");
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers["content-type"]).toBe("application/json");
    expect(headers.Authorization).toBe(API_KEY);
    expect(result).toEqual([{ postId: "post-1", integration: "int-abc" }]);
  });

  it("strips trailing slash from configured URL", async () => {
    process.env.POSTIZ_API_URL = "https://postiz.example.com/public/v1/";
    process.env.POSTIZ_API_KEY = API_KEY;
    const fetchMock = stubFetch(resp([{ postId: "post-1", integration: "int-abc" }]));

    await createPost(REQUEST);
    expect(fetchMock.mock.calls[0][0]).toBe("https://postiz.example.com/public/v1/posts");
  });

  it("throws when Postiz returns a non-2xx response", async () => {
    setEnv();
    stubFetch(resp("unauthorized", { ok: false, status: 401 }));

    await expect(createPost(REQUEST)).rejects.toThrow(/POST \/posts → 401/);
  });

  it("throws when Postiz returns a 500 response", async () => {
    setEnv();
    stubFetch(resp("internal error", { ok: false, status: 500 }));

    await expect(createPost(REQUEST)).rejects.toThrow(/POST \/posts → 500/);
  });

  it("throws when POSTIZ_API_URL is not configured", async () => {
    clearEnv();
    process.env.POSTIZ_API_KEY = API_KEY;

    await expect(createPost(REQUEST)).rejects.toThrow("POSTIZ_API_URL is not set");
  });

  it("throws when POSTIZ_API_KEY is not configured", async () => {
    clearEnv();
    process.env.POSTIZ_API_URL = API_URL;

    await expect(createPost(REQUEST)).rejects.toThrow("POSTIZ_API_KEY is not set");
  });
});

describe("listPosts", () => {
  const MOCK_POSTS = [
    { id: "post-1", content: "a", publishDate: "2026-06-15", releaseURL: "https://x.com/foo/123", state: "PUBLISHED", integration: { id: "i1", provider: "x", name: "X" } },
    { id: "post-2", content: "b", publishDate: "2026-06-16", releaseURL: null, state: "QUEUE", integration: { id: "i2", provider: "discord", name: "Discord" } },
  ];

  it("sends a GET with date-range query params and returns the response", async () => {
    setEnv();
    const fetchMock = stubFetch(resp(MOCK_POSTS));

    const result = await listPosts("2026-06-14T00:00:00.000Z", "2026-06-17T00:00:00.000Z");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain(`${API_URL}/posts?startDate=`);
    expect(url).toContain("endDate=");
    expect((init as RequestInit).method).toBeUndefined(); // GET is default
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers.Authorization).toBe(API_KEY);
    expect(result).toEqual(MOCK_POSTS);
  });

  it("throws on non-2xx response", async () => {
    setEnv();
    stubFetch(resp("server error", { ok: false, status: 503 }));

    await expect(listPosts("2026-01-01", "2026-01-02")).rejects.toThrow(/GET \/posts → 503/);
  });

  it("throws when env vars are missing", async () => {
    clearEnv();
    await expect(listPosts("2026-01-01", "2026-01-02")).rejects.toThrow("POSTIZ_API_URL is not set");
  });
});
