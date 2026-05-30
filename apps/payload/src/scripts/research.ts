/**
 * CLI for the built-in LangGraph gap-research workflow.
 *   tsx src/scripts/research.ts "<question>"
 * Needs OPENAI_API_KEY (gateway) + TAVILY_API_KEY in env. Report → stdout,
 * progress → stderr. Env knobs: RESEARCH_MODEL, RESEARCH_MAX_ROUNDS, RESEARCH_BREADTH.
 */
import { gapResearch } from "../research/gap-research.graph";

async function main() {
  const question = process.argv.slice(2).join(" ").trim();
  if (!question) {
    console.error('usage: tsx src/scripts/research.ts "<question>"');
    process.exit(1);
  }
  const out = await gapResearch(question);
  console.error(
    `[gap-research] ${out.rounds_run} round(s) · ${out.findings_count} findings · ${out.sub_questions_explored.length} sub-questions`,
  );
  process.stdout.write(out.report + "\n");
  process.exit(0);
}

main().catch((e) => {
  console.error("[gap-research] FAILED:", e instanceof Error ? e.message : e);
  process.exit(1);
});
