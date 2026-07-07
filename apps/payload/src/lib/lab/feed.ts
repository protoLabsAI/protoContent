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
  /** Published weight-file size in GB (protoLabsAI/lab-benchmarks, added protoLab#14). Per-artifact, so constant across a model+quant slug. */
  vram_gb?: number | null;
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
  harness?: string | null;
  judge?: string | null;
  baseline_bf16?: number | null;
  baseline_fp8_prod?: number | null;
  baseline_fp8_official?: number | null;
};

export type LabData = {
  models: LabModel[];
  suites: LabSuite[];
  results: LabResult[];
};

export type SpeedRow = {
  model: string;
  modelName: string;
  quant?: string;
  ttft_p50_ms?: number;
  tpot_p50_ms?: number;
  goodput?: number;
  concurrency?: number;
  hardware?: string;
  engine?: string;
  method?: string;
  note?: string;
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const HF_API =
  "https://huggingface.co/api/datasets/protoLabsAI/lab-benchmarks";
const HF_RESOLVE =
  "https://huggingface.co/datasets/protoLabsAI/lab-benchmarks/resolve/main";
const REVALIDATE = 900;

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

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
export function deriveSlug(model: string, quant?: string): string {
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
export function deriveName(model: string, quant?: string): string {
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

export function parseValue(value: number | string): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function deriveUnit(metric: string, value: number): string | null {
  if (metric === "pass_rate") return "percent";
  if (metric.toLowerCase().includes("score") && value >= 0 && value <= 1)
    return "percent";
  return null;
}

// ---------------------------------------------------------------------------
// Main export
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
  // ---- discovery ----------------------------------------------------------
  let siblings: Array<{ rfilename: string }> = [];
  try {
    const res = await fetch(HF_API, { next: { revalidate: REVALIDATE } });
    if (!res.ok) {
      console.warn("lab/feed: HF API returned", res.status);
      return { models: [], suites: [], results: [] };
    }
    const data = (await res.json()) as { siblings?: typeof siblings };
    siblings = data?.siblings ?? [];
  } catch (e) {
    console.warn("lab/feed: failed to fetch HF dataset listing", e);
    return { models: [], suites: [], results: [] };
  }

  const jsonlFiles = siblings
    .map((s) => s.rfilename)
    .filter((f: string) => f.endsWith(".jsonl"));

  if (jsonlFiles.length === 0) {
    console.warn("lab/feed: no JSONL files found in dataset");
    return { models: [], suites: [], results: [] };
  }

  // ---- fetch & parse each JSONL -------------------------------------------
  const allRows: LabRow[] = [];
  let anySucceeded = false;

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
      anySucceeded = true;
    } catch (e) {
      console.warn("lab/feed: error fetching/parsing", filename, e);
    }
  }

  if (!anySucceeded) {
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
      // Weight-file size from the enriched dataset (protoLab#14). Constant per
      // slug, so the first row's value is authoritative; null when a row predates
      // the backfill (chart drops non-finite points).
      vram_gb: row.vram_gb ?? null,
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
  // Sort by date first (stable tiebreak on the full variant key) so a genuine
  // duplicate resolves to the LATEST measurement deterministically, never by
  // JSONL row order — mirrors the speed-row dedup below.
  const gateRows = allRows
    .filter((r) => (r.kind === "gate" || r.kind === "coherence") && r.suite)
    .sort(
      (a, b) =>
        (a.date ?? "").localeCompare(b.date ?? "") ||
        `${a.model}::${a.quant ?? ""}::${a.suite ?? ""}::${a.metric}::${a.judge ?? ""}::${a.harness ?? ""}`.localeCompare(
          `${b.model}::${b.quant ?? ""}::${b.suite ?? ""}::${b.metric}::${b.judge ?? ""}::${b.harness ?? ""}`,
        ),
    );
  const resultMap = new Map<string, LabResult>();
  for (const row of gateRows) {
    if (!row.suite) continue; // gateRows already filters this; the guard also narrows the type for TS.
    const modelSlug = deriveSlug(row.model, row.quant);
    const value = parseValue(row.value);
    if (value === null) continue;

    // Key on the full variant identity — model::suite::metric PLUS judge + harness.
    // Two rows that differ only by judge or harness are distinct measurements, not
    // duplicates; keying on model::suite::metric alone silently dropped every variant
    // but the last-seen (399.5b data-loss). A collision on this full key is a genuine
    // duplicate (a re-run) — the date sort above means the later set() keeps the most
    // recent measurement; warn so the collapse is never silent.
    const resultId = `${modelSlug}::${row.suite}::${row.metric}::${row.judge ?? ""}::${row.harness ?? ""}`;
    if (resultMap.has(resultId)) {
      console.warn(`[lab/feed] duplicate result '${resultId}' — keeping the latest by date`);
    }
    resultMap.set(resultId, {
      result_id: resultId,
      model: modelSlug,
      suite: row.suite,
      metric: row.metric,
      value,
      unit: deriveUnit(row.metric, value),
      run_url: row.artifact != null && (row.artifact.startsWith("http://") || row.artifact.startsWith("https://")) ? row.artifact : null,
      command: row.harness ?? null,
      harness: row.harness ?? null,
      judge: row.judge ?? null,
      baseline_bf16: typeof row.baseline_bf16 === "number" ? row.baseline_bf16 : null,
      baseline_fp8_prod: typeof row.baseline_fp8_prod === "number" ? row.baseline_fp8_prod : null,
      baseline_fp8_official: typeof row.baseline_fp8_official === "number" ? row.baseline_fp8_official : null,
    });
  }
  const results = [...resultMap.values()];

  return { models, suites, results };
}

/**
 * Fetch speed benchmark rows from the lab-benchmarks dataset.
 *
 * Uses the same HF dataset discovery + JSONL parse loop as
 * {@link getLabData}, filters to rows where `kind === "speed"`,
 * and returns typed {@link SpeedRow}[] sorted by model name.
 *
 * Gracefully returns `[]` if HF is unreachable or no speed rows exist.
 */
export async function getSpeedData(): Promise<SpeedRow[]> {
  // ---- discovery ----------------------------------------------------------
  let siblings: Array<{ rfilename: string }> = [];
  try {
    const res = await fetch(HF_API, { next: { revalidate: REVALIDATE } });
    if (!res.ok) {
      console.warn("lab/feed(speed): HF API returned", res.status);
      return [];
    }
    const data = (await res.json()) as { siblings?: typeof siblings };
    siblings = data?.siblings ?? [];
  } catch (e) {
    console.warn("lab/feed(speed): failed to fetch HF dataset listing", e);
    return [];
  }

  const jsonlFiles = siblings
    .map((s) => s.rfilename)
    .filter((f: string) => f.endsWith(".jsonl"));

  if (jsonlFiles.length === 0) {
    console.warn("lab/feed(speed): no JSONL files found in dataset");
    return [];
  }

  // ---- fetch & parse each JSONL -------------------------------------------
  const allRows: LabRow[] = [];

  for (const filename of jsonlFiles) {
    try {
      const url = `${HF_RESOLVE}/${filename}`;
      const res = await fetch(url, { next: { revalidate: REVALIDATE } });
      if (!res.ok) {
        console.warn("lab/feed(speed): failed to fetch", filename, res.status);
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
      console.warn("lab/feed(speed): error fetching/parsing", filename, e);
    }
  }

  // ---- filter, map, deduplicate, sort -------------------------------------
  const speedMap = new Map<string, SpeedRow>();
  // Process speed rows in a deterministic order — oldest `date` first, so the later
  // (newest) measurement wins the dedup regardless of file-discovery order, which is
  // NOT guaranteed to match date order (the old "later file wins" comment assumed it
  // did). Stable tiebreak on hardware/engine/concurrency keeps same-date collisions
  // deterministic too.
  const speedRows = allRows
    .filter((r) => (r.kind as string).toLowerCase() === "speed")
    .sort(
      (a, b) =>
        (a.date ?? "").localeCompare(b.date ?? "") ||
        `${a.hardware ?? ""}::${a.engine ?? ""}::${a.concurrency ?? ""}`.localeCompare(
          `${b.hardware ?? ""}::${b.engine ?? ""}::${b.concurrency ?? ""}`,
        ),
    );
  for (const row of speedRows) {
    // Derive the model key the same way getLabData does (deriveSlug) so a model's
    // identity is consistent across the board and the speed table, and warn on a
    // genuine duplicate instead of silently overwriting (mirrors the result map above).
    const key = deriveSlug(row.model, row.quant);
    if (speedMap.has(key)) {
      console.warn(`[lab/feed] duplicate speed row '${key}' — keeping the latest by date`);
    }
    speedMap.set(key, {
      model: row.model,
      modelName: deriveName(row.model, row.quant),
      quant: row.quant,
      ttft_p50_ms: row.ttft_p50_ms,
      tpot_p50_ms: row.tpot_p50_ms,
      goodput: row.goodput,
      concurrency: row.concurrency,
      hardware: row.hardware,
      engine: row.engine,
      method: row.method,
      note: row.note,
    });
  }

  return [...speedMap.values()].sort((a, b) =>
    a.modelName.localeCompare(b.modelName),
  );
}
