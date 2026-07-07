import type { LabResult } from "@/lib/lab/feed";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type GateThresholds = Record<string, { pass_rate?: number }>;

export type DeltaVerdict = "beats base" | "within gate" | "over gate";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const FALLBACK_GATES: GateThresholds = {
  "claw-eval": { pass_rate: 0.03 },
  "functional-correctness": { pass_rate: 0.02 },
  reasoning: { pass_rate: 0.05 },
  code: { pass_rate: 0.05 },
};

export const GATES_URL =
  "https://huggingface.co/datasets/protoLabsAI/lab-benchmarks/resolve/main/gates.json";

export const DEFAULT_GATE = 0.03;

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

export function getBaselineValue(res: LabResult | undefined): number | null {
  if (!res) return null;
  if (typeof res.baseline_bf16 === "number") return res.baseline_bf16;
  if (typeof res.baseline_fp8_prod === "number") return res.baseline_fp8_prod;
  if (typeof res.baseline_fp8_official === "number") return res.baseline_fp8_official;
  return null;
}

export function isHigherBetter(suiteSlug: string): boolean {
  const lower = suiteSlug.toLowerCase();
  // Footprint metrics: lower is better.
  if (lower.includes("vram") || lower.includes("size") || lower.includes("footprint")) return false;
  // Latency metrics: lower is better (ttft/tpot/latency). NOTE: speed/throughput/goodput
  // (tok/s) are HIGHER-is-better — do NOT lump them in here, that inverts their verdict.
  if (lower.includes("latency") || lower.includes("ttft") || lower.includes("tpot")) return false;
  // Everything else — quality scores, speed, throughput, goodput — higher is better.
  return true;
}

export function formatDelta(delta: number): string {
  const sign = delta > 0 ? "+" : "";
  return `${sign}${delta.toFixed(3)}`;
}

/** Map suite slug to gate threshold value. */
export function getGateThreshold(suiteSlug: string, gates: GateThresholds): number {
  const lower = suiteSlug.toLowerCase();
  // Direct match
  for (const [key, val] of Object.entries(gates)) {
    if (key.toLowerCase() === lower && typeof val.pass_rate === "number") {
      return val.pass_rate;
    }
  }
  // Partial match — ONE direction only: the suite slug contains the gate key
  for (const [key, val] of Object.entries(gates)) {
    if (lower.includes(key.toLowerCase()) && typeof val.pass_rate === "number") {
      return val.pass_rate;
    }
  }
  return DEFAULT_GATE;
}

export function getVerdict(
  delta: number,
  suiteSlug: string,
  gates: GateThresholds,
): DeltaVerdict {
  const higherBetter = isHigherBetter(suiteSlug);
  const threshold = getGateThreshold(suiteSlug, gates);
  const improving = higherBetter ? delta > 0 : delta < 0;

  if (improving && Math.abs(delta) > threshold) return "beats base";
  if (Math.abs(delta) <= threshold) return "within gate";
  return "over gate";
}

export function statusForVerdict(verdict: DeltaVerdict): "success" | "neutral" | "error" {
  switch (verdict) {
    case "beats base":
      return "success";
    case "within gate":
      return "neutral";
    case "over gate":
      return "error";
  }
}

export function formatValue(value: number, unit?: string | null): string {
  // Trim float noise (0.1 + 0.2 → 0.30000000000000004) on BOTH branches, not
  // just the default — otherwise percents render with long decimal tails.
  const trimmed = parseFloat(value.toFixed(3));
  return unit === "percent" ? `${trimmed}%` : String(trimmed);
}
