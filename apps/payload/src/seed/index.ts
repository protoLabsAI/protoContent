/**
 * Seed CLI — `pnpm seed`.
 *
 * Reads the JSON specs at the repo root, populates the Payload collections
 * via the local API. Idempotent: re-running upserts by stable identifier.
 *
 * dotenv loads before the Payload config import — ESM hoists imports, so
 * the config has to be loaded dynamically after we set env vars.
 */

import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, "../../.env.local") });
dotenv.config({ path: path.join(here, "../../.env") });

async function main() {
  const { getPayload } = await import("payload");
  const { default: config } = await import("@payload-config");
  const { seedVoice } = await import("./voice");
  const { seedAgenticHistorySeries } = await import("./series");
  const { seedA2AMigration } = await import("./a2a-migration");
  const { seedAgentFirstWeb } = await import("./agent-first-web");
  const { seedFusionGateway } = await import("./fusion-gateway");
  const { seedLitellmGateway } = await import("./litellm-gateway");
  const { seedLitellmGatewayLearn } = await import("./litellm-gateway-learn");
  const { seedClaudeCodeGatewayLearn } = await import("./claude-code-gateway-learn");
  const { seedOrnithScaffolding } = await import("./ornith-scaffolding");
  const { seedWebmcpBlogHub } = await import("./webmcp-blog-hub");
  const { seedWebmcpLearnGuide } = await import("./webmcp-learn-guide");
  const { seedSpeedTestSingleStream } = await import("./speed-test-single-stream");
  const { seedLab } = await import("./lab");
  const { seedLabIq2Card } = await import("./lab-iq2-card");

  const payload = await getPayload({ config });
  await seedVoice(payload);
  // Content-pipeline seeds — depend on surface-templates existing (seedVoice).
  await seedAgenticHistorySeries(payload);
  await seedA2AMigration(payload);
  await seedAgentFirstWeb(payload);
  await seedFusionGateway(payload);
  await seedLitellmGateway(payload);
  await seedLitellmGatewayLearn(payload);
  await seedClaudeCodeGatewayLearn(payload);
  await seedOrnithScaffolding(payload);
  await seedWebmcpBlogHub(payload);
  await seedWebmcpLearnGuide(payload);
  await seedSpeedTestSingleStream(payload);
  // The lab blog write-up — seeds the publication before seedLab so the
  // experiment's related_publication resolves to it.
  await seedLabIq2Card(payload);
  // Lab data surface (issue #368) — independent of the content-pipeline seeds.
  await seedLab(payload);
  process.exit(0);
}

main().catch((err) => {
  console.error("[seed] FAILED:", err);
  process.exit(1);
});
