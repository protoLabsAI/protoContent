/**
 * HF dataset reader for lab benchmarks (protoLabsAI/lab-benchmarks).
 *
 * Discovers JSONL files dynamically via the HF API, fetches and parses each,
 * and returns typed LabData (models, suites, results) for the /lab page.
 *
 * Pure data layer — no UI dependency. Part of issue #394.
 *
 * @module lib/lab/feed
 */

/** A single row from the HF JSONL — all fields optional since rows vary by kind. */
export type LabRow = {
  model: string;
  quant?: string;
  artifact?: string;
  date: string;
  harness?: string;
  judge?: string;
  budget?: number;
  kind: "gate" | "speed" | "coherence";
  suite?: string;
  config?: string;
  n?: number;
  metric: string;
  value: number | string;
  baseline_bf16?: number;
  baseline_fp8_prod?: number;
  baseline_fp8_official?: number;
  trials?: number | string;
  baseline_trials?: number | string;
  stddev?: number;
  baseline_stddev?: number;
  grading?: string;
  hardware?: string;
  engine?: string;
  method?: string;
  note?: string;
  regime?: string;
  concurrency?: number;
  ttft_p50_ms?: number;
  tpot_p50_ms?: number;
  goodput?: number;
};

export type LabModel = {
  slug: string;
  name: string;
  node: "ava" | "protolab";
  tier: "daily-driver" | "candidate" | "parked";
  vram_gb?: number | null;
  notes?: string | null;
  flags?: { flag?: string | null }[] | null;
};

export type LabSuite = {
  slug: string;
  name: string;
};

export type LabResult = {
  result_id: string;
  /** Slug of the LabModel this result belongs to */
  model: string;
  /** Slug of the LabSuite this result belongs to */
  suite: string;
  metric: string;
  value: number;
  unit?: string | null;
  run_url?: string | null;
  command?: string | null;
  baseline_bf16?: number | null;
  baseline_fp8_prod?: number | null;
  baseline_fp8_official?: number | null;
};

export type LabData = {
  models: LabModel[];
  suites: LabSuite[];
  results: LabResult[];
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const HF_API =
  "https://huggingface.co/api/datasets/protoLabsAI/lab-benchmarks";
const HF_RESOLVE =
  "https://huggingface.co/datasets/protoLabsAI/lab-benchmarks/resolve/main";
const REVALIDATE = 900;

/** Known VRAM capacities (GB) keyed by case-insensitive GPU model substring. */
const VRAM_MAP: Record<string, number> = {
  a6000: 48,
  rtx_a6000: 48,
  a100: 40,
  a100_40gb: 40,
  a100_80gb: 80,
  h100: 80,
  h200: 141,
  b100: 192,
  b200: 192,
};

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

function extractVram(hardware?: string): number | null {
  if (!hardware) return null;
  const lower = hardware.toLowerCase();
  for (const [key, vram] of Object.entries(VRAM_MAP)) {
    if (lower.includes(key)) return vram;
  }
  return null;
}

/**
 * Derive a model slug from the full model identifier and optional quant.
 *
 * Takes the last `/` segment, lowercases, replaces non-alphanumeric with
 * hyphens, and collapses consecutive hyphens. When a quant is present,
 * appends a short suffix from its first segment so that different quant
 * variants of the same model get distinct slugs.
 *
 * @example "deepreinforce-ai/Ornith-1.0-9B"              → "ornith-1-0-9b"
 * @example ("InternScience/Agents-A1", "nvfp4-w4a4-calibrated") → "agents-a1-nvfp4"
 * @example ("InternScience/Agents-A1", "gguf-mixed")              → "agents-a1-gguf"
 */
function deriveSlug(model: string, quant?: string): string {
  const lastSegment = model.split("/").pop() ?? model;
  const base = lastSegment
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!quant) return base;

  const quantSuffix = quant
    .split("-")[0]
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  return quantSuffix ? `${base}-${quantSuffix}` : base;
}

/**
 * Derive a display-friendly model name.
 *
 * Drops version-like segments (e.g. "1.0") from the last `/` segment,
 * capitalises each word, and appends the quant short-label.
 *
 * @example ("deepreinforce-ai/Ornith-1.0-9B", "nvfp4-w4a4-calibrated") → "Ornith 9B NVFP4"
 */
function deriveName(model: string, quant?: string): string {
  const lastSegment = model.split("/").pop() ?? model;
  const parts = lastSegment
    .split("-")
    .filter((p) => !/^\d+\.\d+$/.test(p));
  const baseName = parts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");

  let quantLabel = "";
  if (quant) {
    quantLabel = " " + quant.split("-")[0].toUpperCase();
  }

  return baseName + quantLabel;
}

/** Convert a snake_case suite slug to Title Case. */
function suiteNameFromSlug(slug: string): string {
  return slug
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function parseValue(value: number | string): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function deriveUnit(metric: string, value: number): string | null {
  if (metric === "pass_rate") return "percent";
  if (metric.toLowerCase().includes("score") && value >= 0 && value <= 1)
    return "percent";
  return null;
}

// ---------------------------------------------------------------------------
// Shared fetch helper
// ---------------------------------------------------------------------------

/**
 * Discover JSONL files from the HF dataset, fetch and parse all rows.
 *
 * Handles discovery failures and per-file fetch/parse errors gracefully —
 * returns whatever rows were successfully parsed. Returns an empty array
 * only when discovery itself fails or no JSONL files are found.
 */
async function fetchAllRows(): Promise<LabRow[]> {
  // ---- discovery ----------------------------------------------------------
  let siblings: Array<{ rfilename: string }> = [];
  try {
    const res = await fetch(HF_API, { next: { revalidate: REVALIDATE } });
    if (!res.ok) {
      console.warn("lab/feed: HF API returned", res.status);
      return [];
    }
    const data = (await res.json()) as { siblings?: typeof siblings };
    siblings = data?.siblings ?? [];
  } catch (e) {
    console.warn("lab/feed: failed to fetch HF dataset listing", e);
    return [];
  }

  const jsonlFiles = siblings
    .map((s) => s.rfilename)
    .filter((f: string) => f.endsWith(".jsonl"));

  if (jsonlFiles.length === 0) {
    console.warn("lab/feed: no JSONL files found in dataset");
    return [];
  }

  // ---- fetch & parse each JSONL -------------------------------------------
  const allRows: LabRow[] = [];

  for (const filename of jsonlFiles) {
    try {
      const url = `${HF_RESOLVE}/${filename}`;
      const res = await fetch(url, { next: { revalidate: REVALIDATE } });
      if (!res.ok) {
        console.warn("lab/feed: failed to fetch", filename, res.status);
        continue;
      }
      const text = await res.text();
      const lines = text.split("\n").filter((l) => l.trim() !== "");
      for (const line of lines) {
        try {
          allRows.push(JSON.parse(line) as LabRow);
        } catch {
          // skip malformed lines
        }
      }
    } catch (e) {
      console.warn("lab/feed: error fetching/parsing", filename, e);
    }
  }

  return allRows;
}

// ---------------------------------------------------------------------------
// Main exports
// ---------------------------------------------------------------------------

/**
 * Fetch, parse, and type the protoLabsAI/lab-benchmarks HF dataset.
 *
 * Discovers JSONL files dynamically, fetches each with a 15-minute
 * `stale-while-revalidate` cache, and returns typed {@link LabData}.
 *
 * Every external call is wrapped — if HF is unreachable or every file fails,
 * the function returns `{ models: [], suites: [], results: [] }` rather than
 * throwing, so the /lab page degrades gracefully.
 */
export async function getLabData(): Promise<LabData> {
  const allRows = await fetchAllRows();

  if (allRows.length === 0) {
    return { models: [], suites: [], results: [] };
  }

  // ---- build models -------------------------------------------------------
  const modelMap = new Map<string, LabModel>();
  for (const row of allRows) {
    const slug = deriveSlug(row.model, row.quant);
    if (modelMap.has(slug)) continue;
    modelMap.set(slug, {
      slug,
      name: deriveName(row.model, row.quant),
      node: "protolab",
      tier: "candidate",
      vram_gb: extractVram(row.hardware),
      notes: null,
      flags: null,
    });
  }
  const models = [...modelMap.values()];

  // ---- build suites -------------------------------------------------------
  const suiteSlugs = new Set<string>();
  for (const row of allRows) {
    if ((row.kind === "gate" || row.kind === "coherence") && row.suite) {
      suiteSlugs.add(row.suite);
    }
  }
  const suites: LabSuite[] = [...suiteSlugs].map((slug) => ({
    slug,
    name: suiteNameFromSlug(slug),
  }));

  // ---- build results ------------------------------------------------------
  const resultMap = new Map<string, LabResult>();
  for (const row of allRows) {
    if (row.kind !== "gate" && row.kind !== "coherence") continue;
    if (!row.suite) continue;

    const modelSlug = deriveSlug(row.model, row.quant);
    const value = parseValue(row.value);
    if (value === null) continue;

    const resultId = `${modelSlug}::${row.suite}::${row.metric}`;
    // Later rows overwrite earlier ones for the same result_id (later
    // date/file wins since we process files in discovery order).
    resultMap.set(resultId, {
      result_id: resultId,
      model: modelSlug,
      suite: row.suite,
      metric: row.metric,
      value,
      unit: deriveUnit(row.metric, value),
      run_url: row.artifact ?? null,
      command: row.harness ?? null,
      baseline_bf16: typeof row.baseline_bf16 === "number" ? row.baseline_bf16 : null,
      baseline_fp8_prod: typeof row.baseline_fp8_prod === "number" ? row.baseline_fp8_prod : null,
      baseline_fp8_official: typeof row.baseline_fp8_official === "number" ? row.baseline_fp8_official : null,
    });
  }
  const results = [...resultMap.values()];

  return { models, suites, results };
}

// ---------------------------------------------------------------------------
// Speed data
// ---------------------------------------------------------------------------

export type SpeedData = {
  /** One entry per unique (hardware, engine) pair found in speed rows. */
  hardwareGroups: {
    hardware: string;
    engine: string | null;
    models: {
      slug: string;
      name: string;
      value: number;
      metric: string;
    }[];
  }[];
  /** All model slugs across all hardware groups, in discovery order. */
  modelSlugs: string[];
};

/**
 * Fetch speed benchmark rows from the HF dataset and group by hardware.
 *
 * Filters to `kind === "speed"` rows only. Groups by hardware → then
 * collects per-model tok/s values. Reuses the same HF dataset discovery
 * + fetch logic as `getLabData()`.
 */
export async function getSpeedData(): Promise<SpeedData> {
  const allRows = await fetchAllRows();
  const speedRows = allRows.filter((r) => r.kind === "speed");

  if (speedRows.length === 0) {
    return { hardwareGroups: [], modelSlugs: [] };
  }

  // Group by (hardware, engine)
  const groupMap = new Map<
    string,
    {
      hardware: string;
      engine: string | null;
      models: Map<string, { slug: string; name: string; value: number; metric: string }>;
    }
  >();

  for (const row of speedRows) {
    if (!row.hardware) continue;
    const key = `${row.hardware}::${row.engine ?? "none"}`;
    if (!groupMap.has(key)) {
      groupMap.set(key, {
        hardware: row.hardware,
        engine: row.engine ?? null,
        models: new Map(),
      });
    }
    const group = groupMap.get(key)!;
    const slug = deriveSlug(row.model, row.quant);
    const value = parseValue(row.value);
    if (value === null) continue;
    group.models.set(slug, {
      slug,
      name: deriveName(row.model, row.quant),
      value,
      metric: row.metric,
    });
  }

  const hardwareGroups = [...groupMap.values()].map((g) => ({
    hardware: g.hardware,
    engine: g.engine,
    models: [...g.models.values()],
  }));

  // Build modelSlugs list from all unique slugs across all groups, in discovery order
  const modelSlugsSet = new Set<string>();
  for (const group of hardwareGroups) {
    for (const model of group.models) {
      modelSlugsSet.add(model.slug);
    }
  }
  const modelSlugs = [...modelSlugsSet];

  return { hardwareGroups, modelSlugs };
}
