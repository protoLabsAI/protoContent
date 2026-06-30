/**
 * Seed the lab collections from specs/lab/** (issue #368).
 *
 * Idempotent — upserts by the spec's stable id (slug, or result_id). Order
 * matters: model-cards + suites first, then benchmark-results (which reference
 * both by slug), then experiments (which reference benchmark-results + a
 * publication). Relationships are resolved spec-slug → Payload doc id; an
 * unresolved optional relationship (e.g. a publication not yet seeded) logs a
 * warning and is left null rather than failing the seed.
 *
 * Source of truth stays the JSON specs (owned by protoLabsAI/lab); Payload
 * mirrors them so /lab + the admin can serve + edit the data.
 */

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// apps/payload/src/seed → ../../../.. = repo root
const REPO_ROOT = path.resolve(__dirname, "../../../..");
const SPECS = path.join(REPO_ROOT, "specs/lab");

type ModelCard = {
  slug: string;
  name: string;
  node: "ava" | "protolab";
  tier: "daily-driver" | "candidate" | "parked";
  base: string;
  quant?: string;
  vram_gb?: number;
  tok_s?: number;
  served_via?: string;
  provenance_url?: string;
  flags?: string[];
  notes?: string;
};

type Suite = {
  slug: string;
  name: string;
  metric: string;
  direction?: "higher-better" | "lower-better";
  task_type?: string;
  description?: string;
  harness_url?: string;
};

type BenchmarkResult = {
  id: string;
  model: string;
  suite: string;
  metric: string;
  value: number;
  unit?: string;
  n_trials?: number;
  conditions?: Record<string, unknown>;
  run_url?: string;
  command?: string;
  measured_at: string;
};

type Experiment = {
  slug: string;
  title: string;
  status: "running" | "done" | "parked" | "inconclusive";
  question: string;
  method: string;
  result_summary: string;
  what_didnt_work?: string;
  reproduce_cmd?: string;
  repo_url?: string;
  related_publication?: string;
  hero_metric?: { label?: string; value?: string; benchmark_result?: string };
};

async function readDir<T>(sub: string): Promise<T[]> {
  const dir = path.join(SPECS, sub);
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json"));
  files.sort();
  return Promise.all(
    files.map(async (f) => JSON.parse(await readFile(path.join(dir, f), "utf-8")) as T),
  );
}

async function upsertByField<T extends Record<string, unknown>>(
  payload: Payload,
  collection: string,
  field: string,
  value: string,
  data: T,
): Promise<"created" | "updated"> {
  const existing = await payload.find({
    collection: collection as never,
    where: { [field]: { equals: value } } as never,
    limit: 1,
  });
  if (existing.docs.length > 0) {
    await payload.update({
      collection: collection as never,
      id: (existing.docs[0] as { id: string | number }).id as never,
      data: data as never,
    });
    return "updated";
  }
  await payload.create({ collection: collection as never, data: data as never });
  return "created";
}

/** Resolve a spec slug to a Payload doc id within a collection. Null if absent. */
async function resolveId(
  payload: Payload,
  collection: string,
  field: string,
  value: string,
): Promise<string | number | null> {
  const found = await payload.find({
    collection: collection as never,
    where: { [field]: { equals: value } } as never,
    limit: 1,
  });
  return found.docs.length ? ((found.docs[0] as { id: string | number }).id) : null;
}

export async function seedLab(payload: Payload): Promise<void> {
  // 1. Model cards.
  const models = await readDir<ModelCard>("model-cards");
  let mc = 0;
  for (const m of models) {
    const data = {
      slug: m.slug,
      name: m.name,
      node: m.node,
      tier: m.tier,
      base: m.base,
      quant: m.quant,
      vram_gb: m.vram_gb,
      tok_s: m.tok_s,
      served_via: m.served_via,
      provenance_url: m.provenance_url,
      flags: (m.flags ?? []).map((flag) => ({ flag })),
      notes: m.notes,
    };
    await upsertByField(payload, "model-cards", "slug", m.slug, data);
    mc++;
  }
  payload.logger.info(`[seed] model-cards: ${mc} upserted`);

  // 2. Suites.
  const suites = await readDir<Suite>("suites");
  let sc = 0;
  for (const s of suites) {
    const data = {
      slug: s.slug,
      name: s.name,
      metric: s.metric,
      direction: s.direction ?? "higher-better",
      task_type: s.task_type,
      description: s.description,
      harness_url: s.harness_url,
    };
    await upsertByField(payload, "suites", "slug", s.slug, data);
    sc++;
  }
  payload.logger.info(`[seed] suites: ${sc} upserted`);

  // 3. Benchmark results — resolve model + suite slugs to ids.
  const results = await readDir<BenchmarkResult>("benchmark-results");
  let rc = 0;
  let skipped = 0;
  for (const r of results) {
    const modelId = await resolveId(payload, "model-cards", "slug", r.model);
    const suiteId = await resolveId(payload, "suites", "slug", r.suite);
    if (modelId === null || suiteId === null) {
      payload.logger.warn(
        `[seed] benchmark-result '${r.id}' skipped — ${modelId === null ? `model '${r.model}'` : `suite '${r.suite}'`} not found`,
      );
      skipped++;
      continue;
    }
    const data = {
      result_id: r.id,
      model: modelId,
      suite: suiteId,
      metric: r.metric,
      value: r.value,
      unit: r.unit ?? "ratio",
      n_trials: r.n_trials,
      conditions: r.conditions,
      run_url: r.run_url,
      command: r.command,
      measured_at: r.measured_at,
    };
    await upsertByField(payload, "benchmark-results", "result_id", r.id, data);
    rc++;
  }
  payload.logger.info(`[seed] benchmark-results: ${rc} upserted${skipped ? `, ${skipped} skipped` : ""}`);

  // 4. Experiments — resolve optional publication + hero benchmark-result.
  const experiments = await readDir<Experiment>("experiments");
  let ec = 0;
  for (const e of experiments) {
    const pubId = e.related_publication
      ? await resolveId(payload, "publications", "slug", e.related_publication)
      : null;
    if (e.related_publication && pubId === null) {
      payload.logger.warn(
        `[seed] experiment '${e.slug}': related_publication '${e.related_publication}' not seeded yet — left null`,
      );
    }
    const heroResultId = e.hero_metric?.benchmark_result
      ? await resolveId(payload, "benchmark-results", "result_id", e.hero_metric.benchmark_result)
      : null;
    const data = {
      slug: e.slug,
      title: e.title,
      status: e.status,
      question: e.question,
      method: e.method,
      result_summary: e.result_summary,
      what_didnt_work: e.what_didnt_work,
      reproduce_cmd: e.reproduce_cmd,
      repo_url: e.repo_url,
      related_publication: pubId,
      hero_metric: e.hero_metric
        ? { label: e.hero_metric.label, value: e.hero_metric.value, benchmark_result: heroResultId }
        : undefined,
    };
    await upsertByField(payload, "experiments", "slug", e.slug, data);
    ec++;
  }
  payload.logger.info(`[seed] experiments: ${ec} upserted`);
}
