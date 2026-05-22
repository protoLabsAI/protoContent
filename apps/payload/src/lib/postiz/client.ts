/**
 * Thin Postiz public API client.
 *
 * Reads POSTIZ_API_URL + POSTIZ_API_KEY from env. When either is missing,
 * the client throws on first call — that's the intentional fail-loud signal
 * that Postiz isn't configured in this environment.
 *
 * No retry, no backoff at this layer; the publish + reconcile callers wrap
 * with their own error handling per ADR 0003.
 */

import type {
  PostizCreatePostRequest,
  PostizCreatePostResponseItem,
  PostizListPostsResponse,
} from "./types";

function baseUrl(): string {
  const url = process.env.POSTIZ_API_URL;
  if (!url) throw new Error("POSTIZ_API_URL is not set");
  // Normalize trailing slash.
  return url.replace(/\/+$/, "");
}

function apiKey(): string {
  const key = process.env.POSTIZ_API_KEY;
  if (!key) throw new Error("POSTIZ_API_KEY is not set");
  return key;
}

function authHeaders(): Record<string, string> {
  // Per Postiz docs: raw API key in Authorization, no Bearer prefix.
  return {
    "content-type": "application/json",
    Authorization: apiKey(),
  };
}

export async function createPost(
  body: PostizCreatePostRequest,
): Promise<PostizCreatePostResponseItem[]> {
  const res = await fetch(`${baseUrl()}/posts`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Postiz POST /posts → ${res.status}: ${text.slice(0, 300)}`);
  }
  return (await res.json()) as PostizCreatePostResponseItem[];
}

/**
 * List posts within a UTC date window. The Postiz API does not support
 * lookup by post ID — date-range + client-side filter is the documented
 * pattern. The reconcile cron groups Publication scheduled_dates into
 * a single window per run to minimize API calls.
 */
export async function listPosts(
  startDate: string,
  endDate: string,
): Promise<PostizListPostsResponse> {
  const url = `${baseUrl()}/posts?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`;
  const res = await fetch(url, { headers: authHeaders() });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Postiz GET /posts → ${res.status}: ${text.slice(0, 300)}`);
  }
  return (await res.json()) as PostizListPostsResponse;
}

/** True iff both env vars are set — used by hooks to no-op when Postiz is off. */
export function postizConfigured(): boolean {
  return Boolean(process.env.POSTIZ_API_URL && process.env.POSTIZ_API_KEY);
}
