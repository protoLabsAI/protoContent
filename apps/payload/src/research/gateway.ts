/**
 * Shared runtime-independent helpers for the built-in research/verification
 * graphs: the LiteLLM gateway LLM, prompt-for-JSON parsing, and Tavily search.
 * Used by gap-research.graph.ts and claim-check.graph.ts so the gateway-auth
 * and JSON-robustness choices live in exactly one place.
 */
import { ChatOpenAI } from "@langchain/openai";

export const llm = (model = process.env.RESEARCH_MODEL ?? "protolabs/smart", temperature = 0.2) =>
  new ChatOpenAI({
    model,
    temperature,
    // The LiteLLM gateway needs its own token (GATEWAY_API_KEY), not a raw
    // OpenAI key — protolabs/* model aliases live behind it.
    apiKey: process.env.GATEWAY_API_KEY ?? process.env.OPENAI_API_KEY,
    configuration: { baseURL: process.env.OPENAI_BASE_URL ?? "https://api.proto-labs.ai/v1" },
  });

// Gateway models may not all support tool/JSON-mode, so prompt for JSON and
// parse — same robustness choice as mine-from-digest.
export async function ask<T>(prompt: string, pick: (raw: string) => T, model?: string): Promise<T> {
  const res = await llm(model).invoke(prompt);
  const raw = typeof res.content === "string" ? res.content : JSON.stringify(res.content);
  return pick(raw);
}

export const grabObject = (raw: string) => JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] ?? "{}");

// Runtime-independent web search.
export async function tavily(query: string, max = 5) {
  if (!process.env.TAVILY_API_KEY) return [];
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ api_key: process.env.TAVILY_API_KEY, query, max_results: max, search_depth: "advanced" }),
  }).catch(() => null);
  if (!res?.ok) return [];
  const d = await res.json();
  return (d.results ?? []).map((r: { title: string; url: string; content: string }) => ({ title: r.title, url: r.url, content: r.content }));
}
