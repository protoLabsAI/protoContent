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

// Default to the gateway's `protolabs/*` aliases, not raw model ids: the prod
// key (OPENAI_API_KEY=GATEWAY_API_KEY) is scoped to those aliases and rejects a
// raw `claude-*` model with a 401 (the gateway-alias gotcha). `smart` is the
// capable tier (rewrite/generate); `fast` is the low-latency tier (autocomplete).
export function defaultModel(): string {
  return process.env.NOTES_REWRITE_MODEL ?? "protolabs/smart";
}

export function fastModel(): string {
  return process.env.NOTES_COMPLETE_MODEL ?? "protolabs/fast";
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
