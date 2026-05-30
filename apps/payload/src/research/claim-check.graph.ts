/**
 * claim-check — a built-in LangGraph workflow that fact-checks a draft's
 * specific claims WITHOUT Claude in the loop. The runtime-independent twin of
 * .claude/workflows/claim-check.ts, so it can gate drafts in CI / the pipeline:
 *
 *   extract claims → verify external ones (Tavily + gateway) → report
 *
 * External claims (checkable on the public web) get an adversarial verify that
 * defaults to "unsupported" unless a source affirms them. Internal claims (about
 * our own work/metrics) route to the operator — only a human can confirm those.
 *
 * Runtime-independent: LLM via the gateway, search via Tavily — same as
 * gap-research.graph.ts. Run from a script, an endpoint, or CI.
 */
import { Annotation, StateGraph, START, END } from "@langchain/langgraph";
import { llm, ask, grabObject, tavily } from "./gateway";

const MAX_CLAIMS = Number(process.env.CLAIMCHECK_MAX_CLAIMS ?? 25);

export type Claim = { claim: string; kind: "external" | "internal"; specifics: string };
export type Verdict = {
  claim: string;
  kind: string;
  specifics: string;
  verdict: "supported" | "unsupported" | "contradicted" | "needs-operator";
  evidence: string;
  source_url: string;
  fix: string;
};

const append = <T>(l: T[] | undefined, r: T[] | undefined) => [...(l ?? []), ...(r ?? [])];
const replace = <T>(_: T | undefined, r: T) => r;

const State = Annotation.Root({
  text: Annotation<string>,
  title: Annotation<string>({ reducer: replace, default: () => "untitled draft" }),
  claims: Annotation<Claim[]>({ reducer: replace, default: () => [] }),
  results: Annotation<Verdict[]>({ reducer: append, default: () => [] }),
  report: Annotation<string>({ reducer: replace, default: () => "" }),
});
type S = typeof State.State;

async function extractNode(s: S) {
  const out = await ask(
    `Extract every falsifiable claim from this draft. A falsifiable claim asserts a specific number, name, date, comparison, or causal effect that could be checked and found wrong — NOT opinions, framing, or vague statements. For each, decide kind: "external" if it's about the world (a tool, a benchmark, an industry fact) and checkable on the public web; "internal" if it's about OUR OWN work, metrics, or process (only the operator can confirm). Capture the specifics that make it falsifiable. Return ONLY JSON {"claims":[{"claim":string,"kind":"external"|"internal","specifics":string}]}.\n\nDraft "${s.title}":\n"""\n${s.text.slice(0, 16000)}\n"""`,
    grabObject,
  );
  const claims = (out.claims ?? []).slice(0, MAX_CLAIMS);
  const ext = claims.filter((c: Claim) => c.kind === "external").length;
  console.error(`[extract] ${claims.length} claims (${ext} external, ${claims.length - ext} internal)`);
  return { claims };
}

async function verifyNode(s: S) {
  const results: Verdict[] = [];
  await Promise.all(
    s.claims.map(async (c) => {
      if (c.kind === "internal") {
        results.push({
          ...c,
          verdict: "needs-operator",
          evidence: "Claim about our own work — not web-checkable.",
          source_url: "",
          fix: "Operator confirms the number/fact, or soften to what is publicly demonstrable.",
        });
        return;
      }
      const hits = await tavily(`${c.claim} ${c.specifics}`, 5);
      if (!hits.length) {
        results.push({ ...c, verdict: "unsupported", evidence: "No search results found.", source_url: "", fix: "Source it or cut it — nothing on the web affirms this." });
        return;
      }
      const out = await ask(
        `Adversarially fact-check this claim against the search results. Default to "unsupported" unless a credible result affirms it; "contradicted" if a credible result refutes it; "supported" only with a clear affirming source. Claim: "${c.claim}" (specifics: ${c.specifics}). Return ONLY JSON {"verdict":"supported"|"unsupported"|"contradicted","evidence":string,"source_url":string,"fix":string} — fix = concrete suggestion if not cleanly supported (source it / soften it / cut it), else "".\n\nResults:\n${JSON.stringify(hits).slice(0, 6000)}`,
        grabObject,
      );
      results.push({
        ...c,
        verdict: out.verdict ?? "unsupported",
        evidence: out.evidence ?? "",
        source_url: out.source_url ?? "",
        fix: out.fix ?? "",
      });
    }),
  );
  const mustFix = results.filter((r) => r.verdict === "unsupported" || r.verdict === "contradicted").length;
  console.error(`[verify] ${results.length} checked — ${mustFix} must-fix`);
  return { results };
}

async function reportNode(s: S) {
  const res = await llm().invoke(
    `Write a terse claim-check report for the draft "${s.title}". Audience: the operator deciding whether it ships. Lead with the verdict count. Then THREE sections: (1) Must fix — claims that are unsupported or contradicted, each with the evidence and the suggested fix; (2) Operator confirms — internal claims about our own work that need a human nod; (3) Clear — supported claims, one line each. Be specific, no hedging, no preamble. If the must-fix list is empty, say the draft's external claims hold up.\n\nVerdicts (JSON):\n${JSON.stringify(s.results, null, 2)}`,
  );
  return { report: typeof res.content === "string" ? res.content : JSON.stringify(res.content) };
}

export const claimCheckGraph = new StateGraph(State)
  .addNode("extract", extractNode)
  .addNode("verify", verifyNode)
  .addNode("synthesize", reportNode)
  .addEdge(START, "extract")
  .addEdge("extract", "verify")
  .addEdge("verify", "synthesize")
  .addEdge("synthesize", END)
  .compile();

export async function claimCheck(text: string, title = "untitled draft") {
  const out = await claimCheckGraph.invoke({ text, title });
  const tally = (v: string) => out.results.filter((r) => r.verdict === v).length;
  return {
    title,
    claims_total: out.results.length,
    must_fix: tally("unsupported") + tally("contradicted"),
    needs_operator: tally("needs-operator"),
    clear: tally("supported"),
    results: out.results,
    report: out.report,
  };
}
