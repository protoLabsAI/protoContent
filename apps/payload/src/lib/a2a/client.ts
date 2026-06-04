/**
 * Minimal outbound A2A 1.0 client — call a fleet agent's structured skill.
 *
 * protoContent is a *caller* into the agent fleet (jon et al.). The fleet runs
 * a2a-sdk 1.1.0, whose `/a2a` JSON-RPC uses gRPC-style method names + protobuf
 * JSON, and requires the `A2A-Version: 1.0` header (a missing header is read as
 * 0.3 and rejected with -32009). We POST a `SendMessage` and read the structured
 * DataPart back out of the returned task by its `metadata.mimeType`.
 *
 * Wire shape (verified live against jon):
 *   method: "SendMessage", headers: { "A2A-Version": "1.0", "X-API-Key": … }
 *   params: { message: { messageId, role: "ROLE_USER", parts: [{ text }] },
 *             metadata: { skillHint } }
 *   result: { task: { … parts: [{ data, metadata: { mimeType } } | { text }] } }
 *
 * SendMessage blocks until the task is terminal and returns it inline, so no
 * polling. No retry/backoff here; callers wrap with their own handling.
 */

import { randomUUID } from "node:crypto";

const A2A_VERSION = "1.0";
// The skill runs a voice-validated LLM review; a long draft can take a few
// minutes. The caller (the Drafts afterChange hook) is fire-and-forget, so a
// generous ceiling never blocks a save.
const DEFAULT_TIMEOUT_MS = 240_000;

export interface CallSkillOptions {
  /** Agent base URL — `/a2a` is appended. */
  baseUrl: string;
  /** `X-API-Key` credential — the fleet `<AGENT>_API_KEY` scheme (jon). */
  apiKey?: string;
  /** `Authorization: Bearer` token (only if the agent configures one). */
  token?: string;
  /** Routes to the skill (lands in the request `metadata.skillHint`). */
  skillHint: string;
  /** The request prompt. */
  text: string;
  /** The structured DataPart mime to extract from the reply. */
  resultMime: string;
  /** Per-request timeout (default 90s — the skill runs an LLM review). */
  timeoutMs?: number;
}

export interface CallSkillResult<T> {
  /** Parsed structured DataPart matching `resultMime`, or null. */
  data: T | null;
  /** Any text reply, or null. */
  text: string | null;
  /** Terminal task state, if present. */
  state: string | null;
}

interface A2APart {
  text?: string;
  data?: unknown;
  metadata?: { mimeType?: string };
}

/** Walk an a2a result and collect every `parts[]` entry (artifacts, history, status, …). */
function collectParts(node: unknown, acc: A2APart[], depth = 0): void {
  if (!node || typeof node !== "object" || depth > 8) return;
  if (Array.isArray(node)) {
    for (const x of node) collectParts(x, acc, depth + 1);
    return;
  }
  const obj = node as Record<string, unknown>;
  if (Array.isArray(obj.parts)) acc.push(...(obj.parts as A2APart[]));
  for (const v of Object.values(obj)) {
    if (v && typeof v === "object") collectParts(v, acc, depth + 1);
  }
}

export async function callSkill<T>(opts: CallSkillOptions): Promise<CallSkillResult<T>> {
  const url = `${opts.baseUrl.replace(/\/+$/, "")}/a2a`;
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "A2A-Version": A2A_VERSION,
  };
  if (opts.apiKey) headers["X-API-Key"] = opts.apiKey;
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;

  const body = {
    jsonrpc: "2.0",
    id: randomUUID(),
    method: "SendMessage",
    params: {
      message: {
        messageId: randomUUID(),
        role: "ROLE_USER",
        parts: [{ text: opts.text }],
      },
      metadata: { skillHint: opts.skillHint },
    },
  };

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  let json: { result?: unknown; error?: unknown };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    json = (await res.json()) as { result?: unknown; error?: unknown };
  } finally {
    clearTimeout(timer);
  }
  if (json.error) throw new Error(`A2A error: ${JSON.stringify(json.error)}`);

  const result = (json.result ?? {}) as Record<string, unknown>;
  const parts: A2APart[] = [];
  collectParts(result, parts);

  let data: T | null = null;
  let text: string | null = null;
  for (const p of parts) {
    if (p?.metadata?.mimeType === opts.resultMime && p.data != null) data = p.data as T;
    if (typeof p?.text === "string" && !text) text = p.text;
  }

  const task = (result.task ?? result) as { status?: { state?: string } };
  const state = task.status?.state ?? null;
  return { data, text, state };
}
