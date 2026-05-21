/**
 * One-shot script: capture Josh's "split the codebase instead of refactoring"
 * workflow insight as an Idea in the content pipeline.
 *
 * Run with:  pnpm tsx src/scripts/add-workflow-split-idea.ts
 *
 * Idempotent — upserts by a stable slug-equivalent (idea_status + title match).
 * Future workflow-capture scripts follow this same shape.
 */

import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, "../../.env.local") });
dotenv.config({ path: path.join(here, "../../.env") });

const TITLE = "Split the prototype, don't refactor it";

async function main() {
  const { getPayload } = await import("payload");
  const { default: config } = await import("@payload-config");

  const payload = await getPayload({ config });

  // Idempotency: skip if an Idea with this title already exists.
  const existing = await payload.find({
    collection: "ideas",
    where: { title: { equals: TITLE } },
    limit: 1,
  });
  if (existing.docs.length > 0) {
    payload.logger.info(`[add-idea] '${TITLE}' already exists (id=${existing.docs[0].id}); skipping.`);
    process.exit(0);
  }

  const candidateSurfaces = await payload.find({
    collection: "surface-templates",
    where: {
      surface_id: { in: ["twitter-single", "twitter-thread", "blog-opening", "youtube-intro"] },
    },
    limit: 10,
  });
  const surfaceIds = candidateSurfaces.docs.map((d) => d.id);

  const RAW_NOTES_TEXT = [
    'Josh, 2026-05-21:',
    '',
    '"Instead of refactoring a code base too early, I split it and that way I can have one that\'s quick and loose and the other one I can start refactoring. So I don\'t slow down the momentum on the actual prototype."',
    '',
    '— Insight: refactoring-too-early kills prototype velocity. The fix is to fork the codebase — one branch stays quick-and-loose so the prototype keeps moving; the other absorbs the refactor work in parallel. They reconverge when the refactor lands. Specifically applicable to AI-assisted dev where prototype velocity is high and locking the shape too early defeats the agent-driven iteration cycle.',
    '',
    '— Possible framings: "Don\'t refactor your prototype. Fork it." / "The fork-then-refactor pattern" / "Why I split codebases instead of refactoring." All thread-able as a Twitter thread or blog opener.',
    '',
    '— Sibling pattern to: protoMaker worktree-isolation (parallel agent work without conflicts). This is the same idea at the human/codebase level — parallelism beats serialization when velocity matters.',
  ].join('\n');

  const created = await payload.create({
    collection: "ideas",
    data: {
      title: TITLE,
      idea_status: "raw",
      source: "Josh, 2026-05-21 direct quote during session",
      summary:
        "Refactoring a codebase too early kills prototype momentum. Fork the repo instead — one stays quick-and-loose (prototype keeps moving), the other gets the refactor. They reconverge later.",
      raw_notes: {
        root: {
          type: "root",
          format: "",
          indent: 0,
          direction: "ltr",
          version: 1,
          children: [
            {
              type: "paragraph",
              format: "",
              indent: 0,
              direction: "ltr",
              textFormat: 0,
              textStyle: "",
              version: 1,
              children: [
                {
                  type: "text",
                  format: 0,
                  style: "",
                  mode: "normal",
                  detail: 0,
                  text: RAW_NOTES_TEXT,
                  version: 1,
                },
              ],
            },
          ],
        },
      },
      candidate_surfaces: surfaceIds,
      tags: [{ tag: "workflow-patterns" }, { tag: "ai-assisted-dev" }, { tag: "operator-quote" }],
    } as never,
  });

  payload.logger.info(
    `[add-idea] created '${TITLE}' (id=${created.id}); candidate surfaces: ${candidateSurfaces.docs.map((d) => (d as { surface_id: string }).surface_id).join(", ")}`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("[add-idea] FAILED:", err);
  process.exit(1);
});
