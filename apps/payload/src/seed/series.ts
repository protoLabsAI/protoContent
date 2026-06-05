/**
 * Seed the agentic-history blog series into the content pipeline.
 *
 * Four parts, each its own Idea at `accepted` status — "in a workspace,
 * pre-outline." No agent hook fires on `accepted` (idea_refine fires on `raw`,
 * outline_gen on `promoted`), so re-seeding costs nothing. Grouped by
 * series_slug + series_part so the parts hang together across the pipeline.
 *
 * Source of truth for the spine (receipts, full outlines) is
 * docs/explanation/agentic-history-series.md. This file encodes the pipeline
 * entry points only. Idempotent: upserts by (series_slug, series_part).
 */

import type { Payload } from "payload";

import { resolveSurfaceId } from "../lib/surfaces";

const SERIES_SLUG = "agentic-history";
const SOURCE = "series spine — docs/explanation/agentic-history-series.md";

interface SeriesPart {
  part: number;
  title: string;
  summary: string;
  /** Surface slugs the part targets — resolved to surface-template doc ids. */
  surfaces: string[];
}

// Each part ships hub-and-spoke: a deep dive on the blog (blog-opening) + a
// Substack teaser that funnels to it. Both surfaces seeded as candidates.
const PARTS: SeriesPart[] = [
  {
    part: 1,
    title: "Part 1 — How agentic AI actually got here",
    summary:
      "A working history of agentic AI, braided with the ai-citizens repo lineage (ac-agi-scriptkit → acai.so → ava → protoCLI). The bet: chaining model calls is not building an agent, and the distance between them is the last two years of the field. Opens on the acai.so archive (878 commits, killed Mar 2026).",
    surfaces: ["blog-opening", "substack"],
  },
  {
    part: 2,
    title: "Part 2 — The protocol layer: A2A, ACP, MCP",
    summary:
      "Agents become composable only when they share a protocol. Maps A2A, ACP, and MCP — what each solves, what's still unsolved — grounded in the studio's live A2A wiring and langgraphjs as the agents-as-graphs precursor.",
    surfaces: ["blog-opening", "substack"],
  },
  {
    part: 3,
    title: "Part 3 — How you know it works: evals, determinism, replay",
    summary:
      "Agents without evals are vibes. Determinism and replay are how you trust a fleet you can't watch run. What you measure, what you can't, and where it breaks first (P2).",
    surfaces: ["blog-opening", "substack"],
  },
  {
    part: 4,
    title:
      "Part 4 — Orchestration & harnesses beyond code: from game-agents to MythXEngine RPG",
    summary:
      "A harness that runs a code agent runs a game world too. From game-agents (May 2023 — agents in game worlds came first) to pointing the studio harness at MythXEngine RPG. Orchestration is the general primitive, and the loop closes.",
    surfaces: ["blog-opening", "substack"],
  },
];

async function upsertPart(payload: Payload, part: SeriesPart): Promise<"created" | "updated"> {
  const candidate_surfaces = (
    await Promise.all(part.surfaces.map((s) => resolveSurfaceId(payload, s, false)))
  ).filter((id): id is string | number => id != null);

  const data = {
    title: part.title,
    idea_status: "accepted",
    source: SOURCE,
    summary: part.summary,
    series_slug: SERIES_SLUG,
    series_part: part.part,
    candidate_surfaces,
    tags: [{ tag: `series:${SERIES_SLUG}` }, { tag: `part:${part.part}` }],
  };

  const existing = await payload.find({
    collection: "ideas",
    where: {
      and: [{ series_slug: { equals: SERIES_SLUG } }, { series_part: { equals: part.part } }],
    },
    limit: 1,
  });

  if (existing.docs.length > 0) {
    await payload.update({
      collection: "ideas",
      id: existing.docs[0].id,
      data: data as never,
    });
    return "updated";
  }
  await payload.create({ collection: "ideas", data: data as never });
  return "created";
}

export async function seedAgenticHistorySeries(payload: Payload): Promise<void> {
  let created = 0;
  let updated = 0;
  for (const part of PARTS) {
    const result = await upsertPart(payload, part);
    result === "created" ? created++ : updated++;
  }
  payload.logger.info(
    `[seed] series '${SERIES_SLUG}': ${created} created, ${updated} updated (${PARTS.length} parts)`,
  );
}
