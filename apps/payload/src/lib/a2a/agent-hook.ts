/**
 * agentHook — the reusable atom of the agent-native pipeline.
 *
 * A Payload `afterChange` hook that, on a qualifying state transition, calls a
 * fleet agent over A2A and writes the structured result back onto the document.
 * This is the generalization of the content_review loop (protoContent#81): every
 * pipeline edge is the same three steps — fire on a transition, call the right
 * agent, apply the structured result — so they share one factory.
 *
 * What the factory carries (learned the hard way building the first edge):
 * - the A2A 1.0 wire format + `X-API-Key` auth (via `callSkill`)
 * - a recursion guard so the write-back doesn't re-trigger the hook
 * - fire-and-forget, so an LLM round-trip never blocks a save
 * - graceful degradation: an unconfigured/unreachable agent records an outcome,
 *   never throws, never loses the document
 *
 * See docs/explanation/agent-native-pipeline.md for the pattern.
 */

import type { CollectionAfterChangeHook, Payload } from "payload";

import { callSkill } from "./client";

export interface AgentOutcome<T> {
  /** The parsed structured result matching the skill's mime, or null. */
  data: T | null;
  /** Any text reply, or null. */
  text: string | null;
  /** A transport/agent error message, or null on a clean call. */
  error: string | null;
}

/** True when the fleet (jon) A2A endpoint is configured. */
export function isAgentConfigured(): boolean {
  return Boolean(process.env.JON_A2A_URL);
}

/**
 * Call a fleet agent skill imperatively and return the structured outcome.
 * Never throws — a failure comes back as `{ data: null, error }`. Used by the
 * hook below and by out-of-band scripts (manual triggers / backfills).
 */
export async function runAgentSkill<T>(opts: {
  skillHint: string;
  resultMime: string;
  text: string;
  timeoutMs?: number;
}): Promise<AgentOutcome<T>> {
  try {
    const res = await callSkill<T>({
      baseUrl: process.env.JON_A2A_URL as string,
      apiKey: process.env.JON_A2A_TOKEN, // jon's <AGENT>_API_KEY scheme (X-API-Key)
      skillHint: opts.skillHint,
      text: opts.text,
      resultMime: opts.resultMime,
      timeoutMs: opts.timeoutMs,
    });
    return { data: res.data, text: res.text, error: null };
  } catch (err) {
    return { data: null, text: null, error: (err as Error).message };
  }
}

export interface AgentHookConfig<TDoc, TResult> {
  /** Target collection slug (for the write-back). */
  collection: string;
  /** Routes to the agent skill (lands in `metadata.skillHint`). */
  skillHint: string;
  /** The structured DataPart mime the skill returns. */
  resultMime: string;
  /** Unique key so this hook's own write-back doesn't re-trigger it. */
  contextKey: string;
  /** Fire only when this returns true. */
  when: (args: { doc: TDoc; previousDoc: TDoc | undefined; operation: "create" | "update" }) => boolean;
  /**
   * Build the prompt to send; return null to skip (e.g. empty input). May be
   * async and use `payload` — create/review edges often resolve a relationship
   * (e.g. a surface slug) to build the prompt.
   */
  buildText: (args: { doc: TDoc; payload: Payload }) => string | null | Promise<string | null>;
  /**
   * Apply the outcome. `update` is pre-bound to the collection + doc id + the
   * recursion-guard context, so an edge just decides *what fields to write*.
   */
  apply: (args: {
    payload: Payload;
    doc: TDoc;
    outcome: AgentOutcome<TResult>;
    update: (data: Record<string, unknown>) => Promise<unknown>;
  }) => Promise<void>;
  /** Optional per-call timeout. */
  timeoutMs?: number;
}

/**
 * Build a reusable `afterChange` hook that calls a fleet agent and applies the
 * result. Returns immediately (the agent call is fire-and-forget); the verdict
 * lands via a follow-up write the recursion guard ignores.
 */
export function agentHook<TDoc extends { id: string | number }, TResult>(
  cfg: AgentHookConfig<TDoc, TResult>,
): CollectionAfterChangeHook {
  return ({ doc, previousDoc, operation, req, context }) => {
    if ((context as Record<string, unknown> | undefined)?.[cfg.contextKey]) return doc;
    if (
      !cfg.when({
        doc: doc as TDoc,
        previousDoc: previousDoc as TDoc | undefined,
        operation: operation as "create" | "update",
      })
    ) {
      return doc;
    }

    void (async () => {
      const { payload } = req;
      if (!isAgentConfigured()) {
        payload.logger.info({ msg: `[agent-hook:${cfg.skillHint}] skipped — JON_A2A_URL not set`, id: doc.id });
        return;
      }
      const text = await cfg.buildText({ doc: doc as TDoc, payload });
      if (!text) {
        payload.logger.info({ msg: `[agent-hook:${cfg.skillHint}] skipped — empty input`, id: doc.id });
        return;
      }
      const outcome = await runAgentSkill<TResult>({
        skillHint: cfg.skillHint,
        resultMime: cfg.resultMime,
        text,
        timeoutMs: cfg.timeoutMs,
      });
      const update = (data: Record<string, unknown>) =>
        payload.update({
          collection: cfg.collection as never,
          id: doc.id as never,
          data: data as never,
          context: { [cfg.contextKey]: true },
          overrideAccess: true,
        });
      await cfg.apply({ payload, doc: doc as TDoc, outcome, update });
    })().catch((err) =>
      req.payload.logger.error({ msg: `[agent-hook:${cfg.skillHint}] error`, id: doc.id, err }),
    );

    return doc;
  };
}
