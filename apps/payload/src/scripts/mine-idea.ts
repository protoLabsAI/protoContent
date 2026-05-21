/**
 * Mining helper — capture a content Idea from anywhere (historical repo,
 * Josh-quote, community signal, build observation) into the Payload
 * ideas collection.
 *
 * Usage:
 *   pnpm tsx src/scripts/mine-idea.ts \
 *     --title "Sharp claim, not a question" \
 *     --source "repo:protoMaker/CHANGELOG.md @ <sha>" \
 *     --summary "One-line distillation of the bet." \
 *     --notes "Paragraph or three of context, quotes, links." \
 *     --surfaces "twitter-thread,blog-opening" \
 *     --tags "workflow-patterns,protoMaker"
 *
 * All flags except --title are optional. Idempotent — skips on title match.
 *
 * This is the standing helper for old-repo mining + any other Idea capture
 * that isn't a one-shot script. Long-running pattern; will accrete features
 * (auto-detect candidate surfaces from tags, pull metadata from a git URL,
 * etc.) but starts simple.
 */

import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, "../../.env.local") });
dotenv.config({ path: path.join(here, "../../.env") });

const { values } = parseArgs({
  options: {
    title: { type: "string" },
    source: { type: "string" },
    summary: { type: "string" },
    notes: { type: "string" },
    surfaces: { type: "string" }, // CSV
    tags: { type: "string" }, // CSV
    status: { type: "string", default: "raw" },
  },
});

if (!values.title) {
  console.error("missing --title (required)");
  process.exit(1);
}

const TITLE = values.title;

async function main() {
  const { getPayload } = await import("payload");
  const { default: config } = await import("@payload-config");

  const payload = await getPayload({ config });

  const existing = await payload.find({
    collection: "ideas",
    where: { title: { equals: TITLE } },
    limit: 1,
  });
  if (existing.docs.length > 0) {
    payload.logger.info(`[mine-idea] '${TITLE}' already exists (id=${existing.docs[0].id}); skipping.`);
    process.exit(0);
  }

  const surfaceIds = values.surfaces
    ? (
        await payload.find({
          collection: "surface-templates",
          where: {
            surface_id: { in: values.surfaces.split(",").map((s) => s.trim()) },
          },
          limit: 20,
        })
      ).docs.map((d) => d.id)
    : [];

  const tagsArr = values.tags
    ? values.tags.split(",").map((t) => ({ tag: t.trim() }))
    : [];

  const notesText = values.notes ?? "";
  const rawNotes = notesText
    ? {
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
                  text: notesText,
                  version: 1,
                },
              ],
            },
          ],
        },
      }
    : undefined;

  const created = await payload.create({
    collection: "ideas",
    data: {
      title: TITLE,
      idea_status: (values.status ?? "raw") as never,
      source: values.source,
      summary: values.summary,
      raw_notes: rawNotes,
      candidate_surfaces: surfaceIds,
      tags: tagsArr,
    } as never,
  });

  payload.logger.info(
    `[mine-idea] created '${TITLE}' (id=${created.id}); surfaces=${values.surfaces ?? "(none)"}, tags=${values.tags ?? "(none)"}`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("[mine-idea] FAILED:", err);
  process.exit(1);
});
