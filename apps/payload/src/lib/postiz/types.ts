/**
 * Type definitions for the Postiz public API surface we consume.
 *
 * Verified against https://docs.postiz.com/public-api on 2026-05-21.
 * If the API evolves these are the touch points.
 */

export type PostizPostState = "QUEUE" | "PUBLISHED" | "ERROR" | "DRAFT";

export type PostizCreateType = "now" | "schedule" | "draft";

/** Per-platform settings — each platform extends with its own required fields. */
export type PostizPlatformSettings = {
  /** The platform identifier — "x", "linkedin", "discord", "youtube", "reddit", etc. */
  __type: string;
  /** Platform-specific fields. Loosely typed because each platform diverges. */
  [key: string]: unknown;
};

export type PostizMediaRef = {
  id: string;
  path: string;
};

export type PostizPostValue = {
  content: string;
  id?: string;
  image?: PostizMediaRef[];
};

export type PostizPostItem = {
  integration: { id: string };
  value: PostizPostValue[];
  settings: PostizPlatformSettings;
  group?: string;
};

export type PostizCreatePostRequest = {
  type: PostizCreateType;
  /** ISO 8601 in UTC. Ignored when type='now'. */
  date: string;
  shortLink: boolean;
  tags: { value: string; label: string }[];
  posts: PostizPostItem[];
  order?: string;
  inter?: number;
};

export type PostizCreatePostResponseItem = {
  postId: string;
  integration: string;
};

export type PostizListPostsResponseItem = {
  id: string;
  content: string;
  publishDate: string;
  releaseURL: string | null;
  state: PostizPostState;
  integration: {
    id: string;
    provider: string;
    name: string;
    picture?: string;
  };
};

export type PostizListPostsResponse = PostizListPostsResponseItem[];
