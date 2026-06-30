/**
 * Deploy-time seed — runs in the container CMD between `payload migrate` and
 * `next start` (see apps/payload/Dockerfile).
 *
 * Scope: the lab data surface only (the board + its blog write-up). The new
 * lab tables ship empty (migrate creates them, nothing populates them), so
 * `/lab` reads "No results seeded yet" until this runs. Voice + content-pipeline
 * records are NOT touched here — they're seeded once via `pnpm seed` and then
 * operator-owned; re-running their seeds on every boot would reset spec-sourced
 * fields and is unnecessary.
 *
 * Idempotent: seedLab upserts by stable id, seedLabIq2Card skips existing
 * records and never overwrites a published body, so re-running on every deploy
 * just re-syncs the board to the committed specs.
 *
 * Non-fatal by design: a seed error logs and exits 0 so a bad spec can't take
 * the site down. `payload migrate` already guaranteed the schema (it IS fatal),
 * and the app can serve everything else while the lab data is re-tried next
 * deploy or seeded by hand.
 */

import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
// Harmless in prod (files absent) — Infisical-injected env vars in process.env
// win, since dotenv doesn't override what's already set.
dotenv.config({ path: path.join(here, "../../.env.local") });
dotenv.config({ path: path.join(here, "../../.env") });

async function main() {
  const { getPayload } = await import("payload");
  const { default: config } = await import("@payload-config");
  const { seedLabIq2Card } = await import("./lab-iq2-card");
  const { seedLab } = await import("./lab");

  const payload = await getPayload({ config });
  // Publication before the board, so the experiment's related_publication resolves.
  await seedLabIq2Card(payload);
  await seedLab(payload);
  payload.logger.info("[seed:deploy] lab seed complete");
  process.exit(0);
}

main().catch((err) => {
  // Non-fatal: log and exit 0 so the container continues to `next start`.
  console.error("[seed:deploy] FAILED (non-fatal, continuing to start):", err);
  process.exit(0);
});
