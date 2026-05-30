/**
 * gap-research — a built-in LangGraph workflow that owns rabbit-hole's
 * deep-research patterns (plan → decompose → parallel search → reflect/gap-fill
 * loop → synthesize) WITHOUT the rabbit-hole runtime or MCP.
 *
 * Runtime-independent: LLM via the gateway (OPENAI_BASE_URL/KEY), search via
 * Tavily (TAVILY_API_KEY). Run it from a script, an endpoint, or the pipeline —
 * it doesn't need Claude in the loop. The .claude/workflows/gap-research.ts
 * twin stays for interactive Claude Code use.
 */
import { Annotation, StateGraph, START, END } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";

const MODEL = process.env.RESEARCH_MODEL ?? "protolabs/smart";
const MAX_ROUNDS = Number(process.env.RESEARCH_MAX_ROUNDS ?? 3);
const BREADTH = Number(process.env.RESEARCH_BREADTH ?? 4);
// Structural backstop: once this many high-confidence findings are in, stop even
// if the reflect step is still greedy for "one more gap".
const MIN_HIGH_CONF = Number(process.env.RESEARCH_MIN_HIGH_CONF ?? 12);

const llm = () =>
  new ChatOpenAI({
    model: MODEL,
    temperature: 0.2,
    // The LiteLLM gateway needs its own token (GATEWAY_API_KEY), not a raw
    // OpenAI key — protolabs/* model aliases live behind it.
    apiKey: process.env.GATEWAY_API_KEY ?? process.env.OPENAI_API_KEY,
    configuration: { baseURL: process.env.OPENAI_BASE_URL ?? "https://api.proto-labs.ai/v1" },
  });

// Gateway models may not all support tool/JSON-mode, so prompt for JSON and
// parse — same robustness choice as mine-from-digest.
async function ask<T>(prompt: string, pick: (raw: string) => T): Promise<T> {
  const res = await llm().invoke(prompt);
  const raw = typeof res.content === "string" ? res.content : JSON.stringify(res.content);
  return pick(raw);
}
const grabObject = (raw: string) => JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] ?? "{}");

// Runtime-independent web search.
async function tavily(query: string, max = 5) {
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

export type Finding = { sub_question: string; claim: string; source_url: string; snippet?: string; confidence: string };

const norm = (q: string) => q.toLowerCase().trim();
const append = <T>(l: T[] | undefined, r: T[] | undefined) => [...(l ?? []), ...(r ?? [])];
const replace = <T>(_: T | undefined, r: T) => r;

const State = Annotation.Root({
  question: Annotation<string>,
  angle: Annotation<string>({ reducer: replace, default: () => "" }),
  open: Annotation<string[]>({ reducer: (_, r) => r, default: () => [] }),
  asked: Annotation<string[]>({ reducer: append, default: () => [] }),
  findings: Annotation<Finding[]>({ reducer: append, default: () => [] }),
  round: Annotation<number>({ reducer: replace, default: () => 0 }),
  sufficient: Annotation<boolean>({ reducer: replace, default: () => false }),
  notes: Annotation<string>({ reducer: replace, default: () => "" }),
  report: Annotation<string>({ reducer: replace, default: () => "" }),
});
type S = typeof State.State;

async function planNode(s: S) {
  const out = await ask(
    `Decompose this research question into ${BREADTH} focused, independently-searchable sub-questions that together answer it. Question: "${s.question}". Return ONLY JSON {"sub_questions": string[], "angle": string} — angle = the lens that makes the answer useful.`,
    grabObject,
  );
  return { open: (out.sub_questions ?? []).slice(0, BREADTH), angle: out.angle ?? "" };
}

async function searchNode(s: S) {
  const fresh = s.open.filter((q) => !s.asked.includes(norm(q)));
  console.error(`[round ${s.round + 1}] search ${fresh.length}: ${fresh.join(" | ")}`);
  const collected: Finding[] = [];
  await Promise.all(
    fresh.map(async (sq) => {
      const hits = await tavily(sq, 5);
      if (!hits.length) return;
      const out = await ask(
        `Sub-question: "${sq}" (parent: "${s.question}"). From these search results, extract specific claims, each with the source_url it came from. Prefer concrete numbers/names and primary sources. Return ONLY JSON {"findings":[{"claim":string,"source_url":string,"snippet":string,"confidence":"high"|"medium"|"low"}]}.\n\nResults:\n${JSON.stringify(hits).slice(0, 6000)}`,
        grabObject,
      );
      for (const f of out.findings ?? []) collected.push({ sub_question: sq, ...f });
    }),
  );
  return { findings: collected, asked: fresh.map(norm), round: s.round + 1 };
}

// Per-sub-question coverage so reflect chases THIN/weak spots, not just new tangents.
function coverageSummary(s: S) {
  const rank: Record<string, number> = { high: 3, medium: 2, low: 1 };
  const by = new Map<string, { n: number; best: number }>();
  for (const f of s.findings) {
    const c = by.get(f.sub_question) ?? { n: 0, best: 0 };
    c.n += 1;
    c.best = Math.max(c.best, rank[f.confidence] ?? 1);
    by.set(f.sub_question, c);
  }
  return (
    [...by.entries()]
      .map(([q, c]) => `- "${q.slice(0, 70)}": ${c.n} findings, best-confidence=${["none", "low", "medium", "high"][c.best]}`)
      .join("\n") || "(none yet)"
  );
}

async function reflectNode(s: S) {
  const askedList = s.asked.map((q, i) => `${i + 1}. ${q}`).join("\n") || "(none yet)";
  const out = await ask(
    `Question: "${s.question}". Evidence gathered so far (JSON):\n${JSON.stringify(s.findings).slice(0, 8000)}\n\nCoverage by sub-question — chase the THIN and low-confidence ones first; an angle with zero high/medium findings matters more than an entirely new tangent:\n${coverageSummary(s)}\n\nAlready investigated — do NOT propose these again, and do NOT propose rephrasings/sub-cases of them:\n${askedList}\n\nIs the evidence enough to answer well, with specifics and credible sources? Find genuinely NEW gaps only, prioritizing thin/low-confidence coverage over fresh tangents: a sub-question with weak sourcing, an angle none of the above covered, an unreconciled contradiction. Return ONLY JSON {"sufficient":boolean,"gaps":string[],"notes":string} — gaps = new sub-questions (max ${BREADTH}); if coverage is solid and the only remaining gaps are rephrasings, return sufficient=true with an empty gaps array.`,
    grabObject,
  );
  const gaps = (out.gaps ?? []).filter((g: string) => !s.asked.includes(norm(g))).slice(0, BREADTH);
  const sufficient = Boolean(out.sufficient) || gaps.length === 0;
  console.error(`[reflect] sufficient=${sufficient} new-gaps=${gaps.length}${gaps.length ? ": " + gaps.join(" | ") : ""}`);
  return { sufficient, open: gaps, notes: out.notes ?? "" };
}

async function synthesizeNode(s: S) {
  const res = await llm().invoke(
    `Write a cited research report answering: "${s.question}" (angle: ${s.angle}). Use ONLY the gathered evidence; every non-obvious claim gets an inline [n] citation mapped to a Sources list of the source_urls. Be specific (numbers, names, dates), flag where evidence was thin, end with a one-paragraph bottom-line. Evidence (JSON):\n${JSON.stringify(s.findings).slice(0, 12000)}\n\nReflection notes on remaining gaps: ${s.notes}`,
  );
  return { report: typeof res.content === "string" ? res.content : JSON.stringify(res.content) };
}

const route = (s: S) => {
  const highConf = s.findings.filter((f) => f.confidence === "high").length;
  if (highConf >= MIN_HIGH_CONF && !s.sufficient) {
    console.error(`[route] ${highConf} high-confidence findings ≥ ${MIN_HIGH_CONF} — backstop stop`);
  }
  return s.sufficient || s.round >= MAX_ROUNDS || highConf >= MIN_HIGH_CONF ? "synthesize" : "search";
};

export const gapResearchGraph = new StateGraph(State)
  .addNode("plan", planNode)
  .addNode("search", searchNode)
  .addNode("reflect", reflectNode)
  .addNode("synthesize", synthesizeNode)
  .addEdge(START, "plan")
  .addEdge("plan", "search")
  .addEdge("search", "reflect")
  .addConditionalEdges("reflect", route, { search: "search", synthesize: "synthesize" })
  .addEdge("synthesize", END)
  .compile();

export async function gapResearch(question: string) {
  const out = await gapResearchGraph.invoke({ question });
  return {
    question,
    rounds_run: out.round,
    sub_questions_explored: out.asked,
    findings_count: out.findings.length,
    report: out.report,
  };
}
