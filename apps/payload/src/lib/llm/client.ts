/**
 * LLM client — OpenAI Python SDK equivalent, in TypeScript.
 *
 * Points at the LiteLLM gateway at api.proto-labs.ai/v1 by default.
 * Tailscale-protected at the network layer; no auth on this server.
 */

import OpenAI from "openai";

let cachedClient: OpenAI | null = null;

export function getClient(): OpenAI {
  if (cachedClient) return cachedClient;
  cachedClient = new OpenAI({
    baseURL: process.env.OPENAI_BASE_URL ?? "https://api.proto-labs.ai/v1",
    apiKey: process.env.OPENAI_API_KEY ?? "missing",
  });
  return cachedClient;
}

export function defaultModel(): string {
  return process.env.NOTES_REWRITE_MODEL ?? "claude-sonnet-4-6";
}

export function fastModel(): string {
  return process.env.NOTES_COMPLETE_MODEL ?? "claude-haiku-4-5-20251001";
}

export type ChatArgs = {
  model: string;
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
};

export async function chatComplete(args: ChatArgs): Promise<string> {
  const client = getClient();
  const resp = await client.chat.completions.create({
    model: args.model,
    messages: [
      { role: "system", content: args.system },
      { role: "user", content: args.user },
    ],
    max_tokens: args.maxTokens,
    temperature: args.temperature,
  });
  return resp.choices[0]?.message?.content ?? "";
}
