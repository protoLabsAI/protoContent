/**
 * claim-check CLI — run the built-in claim-check graph over a draft.
 *
 *   tsx src/scripts/claim-check.ts <draft.md> [--title "..."] [--gate]
 *   cat draft.md | tsx src/scripts/claim-check.ts - --title "My draft"
 *
 * Prints the report to stdout, per-stage progress to stderr. With --gate it
 * exits non-zero when any claim is unsupported/contradicted, so CI can block a
 * draft that asserts unsourced specifics. Needs the gateway (GATEWAY_API_KEY /
 * OPENAI_BASE_URL) + TAVILY_API_KEY — run via `infisical run`, same as research.ts.
 */
import { readFileSync } from "node:fs";
import { claimCheck } from "../research/claim-check.graph";

function arg(flag: string) {
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const positional = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const src = positional[0];
  if (!src) {
    console.error('usage: claim-check.ts <draft.md|-> [--title "..."] [--gate]');
    process.exit(2);
  }
  const text = (src === "-" ? readFileSync(0, "utf8") : readFileSync(src, "utf8")).trim();
  if (!text) {
    console.error("claim-check: empty draft");
    process.exit(2);
  }
  const title = arg("--title") ?? (src === "-" ? "stdin draft" : src);
  const r = await claimCheck(text, title);

  process.stdout.write(r.report + "\n");
  console.error(`\n[claim-check] ${r.claims_total} claims — ${r.must_fix} must-fix · ${r.needs_operator} operator · ${r.clear} clear`);

  // --gate: fail the run if anything is unsupported/contradicted.
  if (process.argv.includes("--gate") && r.must_fix > 0) process.exit(1);
  process.exit(0);
}

main().catch((e) => {
  console.error("claim-check FAILED:", e instanceof Error ? e.message : e);
  process.exit(2);
});
