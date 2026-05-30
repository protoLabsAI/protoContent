/**
 * digest-research — the content-flow harness for the built-in gap-research
 * workflow. Runs deep, gap-filled, cited research on a topic and emits the
 * universal `digest` JSON, so research rides the SAME seam as the other
 * digest-* adapters → mine-from-digest.ts → grounded Ideas.
 *
 *   topic ─→ gap-research (plan/search/reflect-loop/synthesize) ─→ digest ─→ Ideas
 *
 * This is the front of the flywheel: a topic becomes research-grounded Ideas,
 * which become drafts, whose ai-draft→human-edited pairs feed the corpus and
 * tighten the voice — so each turn researches and writes a little better.
 *
 *   tsx src/scripts/digest-research.ts "<topic>" > d.json
 * Needs the gateway (GATEWAY_API_KEY/OPENAI_BASE_URL) + TAVILY_API_KEY — run via
 * `infisical run` in the container, same as the LangGraph runner.
 */
import { gapResearch } from "../research/gap-research.graph";

async function main() {
  const topic = process.argv.slice(2).join(" ").trim();
  if (!topic) {
    console.error('usage: digest-research.ts "<topic>"');
    process.exit(1);
  }
  const r = await gapResearch(topic);
  const digest = {
    source_type: "research",
    source_ref: `research:${topic}`,
    title_hint: topic,
    meta: {
      rounds: r.rounds_run,
      findings: r.findings_count,
      sub_questions: r.sub_questions_explored.length,
    },
    // The synthesized, cited report is the grounding the miner reasons over.
    excerpts: [{ label: "research-report", text: (r.report || "").slice(0, 14000) }],
  };
  process.stdout.write(JSON.stringify(digest, null, 2));
  process.exit(0);
}

main().catch((e) => {
  console.error("digest-research FAILED:", e instanceof Error ? e.message : e);
  process.exit(1);
});
