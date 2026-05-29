/**
 * Editorial calendar — a read-only view over the content pipeline.
 *
 * The `publications` collection IS the calendar (content-strategy.md §7);
 * this is the calendar-shaped read over it. No writes. Run any time:
 *
 *   cd apps/payload && pnpm tsx src/scripts/calendar.ts
 *   pnpm tsx src/scripts/calendar.ts --days 30   # only the next N days of scheduled
 *
 * Prints: the pipeline funnel (idea → outline → draft → cut counts), then
 * Publications grouped into Past-due / Upcoming / Published / Other, sorted
 * by scheduled_date. A starting point — a Payload admin custom view is the
 * natural upgrade once the cadence is real.
 */

import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, "../../.env.local") });
dotenv.config({ path: path.join(here, "../../.env") });

const { values } = parseArgs({ options: { days: { type: "string" } } });
const horizonDays = values.days ? Number(values.days) : null;

function fmtDate(d: string | null | undefined): string {
  if (!d) return "(no date)";
  const dt = new Date(d);
  return dt.toISOString().slice(0, 16).replace("T", " ");
}

async function main() {
  const { getPayload } = await import("payload");
  const { default: config } = await import("@payload-config");
  const payload = await getPayload({ config });

  const now = new Date();

  // ── Funnel: how much is in each pipeline stage ──
  const [ideas, outlines, drafts, cuts, pubs] = await Promise.all([
    payload.find({ collection: "ideas", limit: 0, depth: 0 }),
    payload.find({ collection: "outlines", limit: 0, depth: 0 }),
    payload.find({ collection: "drafts", limit: 0, depth: 0 }),
    payload.find({ collection: "cuts", limit: 0, depth: 0 }),
    payload.find({ collection: "publications", limit: 500, depth: 0, sort: "scheduled_date" }),
  ]);

  console.log("\n  EDITORIAL CALENDAR — protoLabs.studio\n  " + "─".repeat(48));
  console.log(
    `  Funnel:  ${ideas.totalDocs} ideas → ${outlines.totalDocs} outlines → ` +
      `${drafts.totalDocs} drafts → ${cuts.totalDocs} cuts → ${pubs.totalDocs} publications`,
  );

  type Pub = {
    title: string;
    pub_status: string;
    channel?: string;
    scheduled_date?: string | null;
    external_url?: string | null;
  };
  const docs = pubs.docs as unknown as Pub[];

  const horizon = horizonDays
    ? new Date(now.getTime() + horizonDays * 86_400_000)
    : null;

  const pastDue = docs.filter(
    (p) => p.pub_status === "scheduled" && p.scheduled_date && new Date(p.scheduled_date) < now,
  );
  const upcoming = docs.filter(
    (p) =>
      p.pub_status === "scheduled" &&
      p.scheduled_date &&
      new Date(p.scheduled_date) >= now &&
      (!horizon || new Date(p.scheduled_date) <= horizon),
  );
  const published = docs.filter((p) => p.pub_status === "published");
  const other = docs.filter((p) => p.pub_status === "missed" || p.pub_status === "cancelled");

  const section = (label: string, rows: Pub[]) => {
    console.log(`\n  ${label} (${rows.length})`);
    if (rows.length === 0) {
      console.log("    —");
      return;
    }
    for (const p of rows) {
      const chan = (p.channel ?? "?").padEnd(8);
      const url = p.external_url ? `  ${p.external_url}` : "";
      console.log(`    ${fmtDate(p.scheduled_date)}  ${chan}  ${p.title}${url}`);
    }
  };

  section("⚠  PAST DUE (scheduled, date passed)", pastDue);
  section(horizonDays ? `UPCOMING (next ${horizonDays}d)` : "UPCOMING", upcoming);
  section("PUBLISHED", published);
  if (other.length) section("MISSED / CANCELLED", other);

  console.log("");
  process.exit(0);
}

main().catch((err) => {
  console.error("[calendar] FAILED:", err);
  process.exit(1);
});
