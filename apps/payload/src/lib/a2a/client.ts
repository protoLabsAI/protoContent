/**
 * Minimal outbound A2A 1.0 client — call a fleet agent's structured skill.
 *
 * protoContent is a *caller* into the agent fleet: it POSTs a `message/send`
 * JSON-RPC to the agent's `/a2a`, polls `tasks/get` to a terminal state if the
 * agent answered async, and extracts a structured DataPart by its
 * `metadata.mimeType`. Mirrors jon's own peer caller (`tools/peer_tools.py`).
 *
 * The skill is selected by `message.metadata.skillHint` — the agents route on
 * the hint; their advertised skills are a manifest (per protoContent#81). No
 * retry/backoff and no client state here; callers wrap with their own handling.
 */

import { randomUUID } from "node:crypto";

import type { A2AMessage, A2APart, A2AResult } from "./types";

const TERMINAL = new Set(["completed", "failed", "canceled", "cancelled", "rejected"]);
const POLL_INTERVAL_MS = 1000;
const MAX_POLLS = 30;

export interface CallSkillOptions {
  /** Agent base URL — `/a2a` is appended. */
  baseUrl: string;
  /** Optional `X-API-Key` credential — the fleet `<AGENT>_API_KEY` scheme (jon). */
  apiKey?: string;
  /** Optional `Authorization: Bearer` token (only if the agent configures one). */
  token?: string;
  /** Routes to the skill (lands in `message.metadata.skillHint`). */
  skillHint: string;
  /** The request prompt. */
  text: string;
  /** The structured DataPart mime to extract from the reply. */
  resultMime: string;
  /** Per-request timeout (default 30s). */
  timeoutMs?: number;
}

export interface CallSkillResult<T> {
  /** Parsed structured DataPart matching `resultMime`, or null. */
  data: T | null;
  /** Any text reply, or null. */
  text: string | null;
  /** Terminal task state, if the agent answered as a task. */
  state: string | null;
}

async function rpc(
  url: string,
  headers: Record<string, string>,
  method: string,
  params: unknown,
  timeoutMs: number,
): Promise<A2AResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ jsonrpc: "2.0", id: randomUUID(), method, params }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const json = (await res.json()) as { result?: A2AResult; error?: unknown };
    if (json.error) throw new Error(`A2A error: ${JSON.stringify(json.error)}`);
    return json.result ?? {};
  } finally {
    clearTimeout(timer);
  }
}

function collectParts(result: A2AResult): A2APart[] {
  const parts: A2APart[] = [];
  if (Array.isArray(result.parts)) parts.push(...result.parts);
  for (const artifact of result.artifacts ?? []) {
    if (Array.isArray(artifact.parts)) parts.push(...artifact.parts);
  }
  const msgParts = result.status?.message?.parts;
  if (Array.isArray(msgParts)) parts.push(...msgParts);
  return parts;
}

function readText(part: A2APart): string | null {
  if (part.content?.$case === "text" && typeof part.content.value === "string") return part.content.value;
  if (typeof part.text === "string") return part.text;
  return null;
}

function readData(part: A2APart): { mime: string | null; value: unknown } {
  const mime = part.metadata?.mimeType ?? null;
  if (part.content?.$case === "data") return { mime, value: part.content.value };
  if (part.kind === "data" || part.data !== undefined) return { mime, value: part.data };
  return { mime: null, value: null };
}

export async function callSkill<T>(opts: CallSkillOptions): Promise<CallSkillResult<T>> {
  const url = `${opts.baseUrl.replace(/\/+$/, "")}/a2a`;
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (opts.apiKey) headers["X-API-Key"] = opts.apiKey;
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  const timeoutMs = opts.timeoutMs ?? 30_000;

  // Flattened TextPart — the shape jon's caller proves against (peer_tools.py).
  const message: A2AMessage = {
    role: "user",
    parts: [{ kind: "text", text: opts.text }],
    messageId: randomUUID(),
    metadata: { skillHint: opts.skillHint },
  };

  let result = await rpc(url, headers, "message/send", { message }, timeoutMs);

  // Poll if the agent returned a non-terminal task rather than an inline reply.
  let state = result.status?.state ?? null;
  let polls = 0;
  while (result.id && state && !TERMINAL.has(state) && polls < MAX_POLLS) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    polls += 1;
    result = await rpc(url, headers, "tasks/get", { id: result.id }, timeoutMs);
    state = result.status?.state ?? null;
  }

  let data: T | null = null;
  let text: string | null = null;
  for (const part of collectParts(result)) {
    const d = readData(part);
    if (d.mime === opts.resultMime && d.value != null) data = d.value as T;
    const t = readText(part);
    if (t && !text) text = t;
  }
  return { data, text, state };
}
