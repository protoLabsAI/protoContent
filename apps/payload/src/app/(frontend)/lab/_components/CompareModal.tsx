"use client";

import { useState, useEffect, useMemo } from "react";
import { Dialog } from "@protolabsai/ui/overlays";
import { Table, THead, TBody, Tr, Th, Td } from "@protolabsai/ui/data";
import { Badge, Button } from "@protolabsai/ui/primitives";
import type { LabModel, LabSuite, LabResult } from "@/lib/lab/feed";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type CompareModalProps = {
  open: boolean;
  onClose: () => void;
  /** Ordered model slugs (first = baseline) */
  selected: string[];
  models: LabModel[];
  suites: LabSuite[];
  cellEntries: [string, LabResult][];
};

type GateThresholds = Record<string, { pass_rate?: number }>;

type DeltaVerdict = "beats base" | "within gate" | "over gate";

type MetricRow = {
  suiteSlug: string;
  suiteName: string;
  metric: string;
  section: "Quality" | "Footprint" | "Speed";
  /** model slug → value */
  values: Map<string, number>;
  /** model slug → baseline value (from baseline_* field or first selected) */
  baseline: Map<string, number>;
  unit?: string | null;
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FALLBACK_GATES: GateThresholds = {
  "claw-eval": { pass_rate: 0.03 },
  "functional-correctness": { pass_rate: 0.02 },
  reasoning: { pass_rate: 0.05 },
  code: { pass_rate: 0.05 },
};

const GATES_URL =
  "https://huggingface.co/datasets/protoLabsAI/lab-benchmarks/resolve/main/gates.json";

const DEFAULT_GATE = 0.03;

// ---------------------------------------------------------------------------
// Section classifier
// ---------------------------------------------------------------------------

const QUALITY_SUITES = new Set([
  "claw-eval",
  "claw_eval",
  "reasoning",
  "code",
  "functional-correctness",
  "functional_correctness",
]);

const FOOTPRINT_SUITES = new Set([
  "vram",
  "model-size",
  "model_size",
  "footprint",
]);

const SPEED_SUITES = new Set([
  "speed",
  "throughput",
  "latency",
]);

function classifySection(suiteSlug: string): MetricRow["section"] {
  const lower = suiteSlug.toLowerCase();
  // Direct match
  if (QUALITY_SUITES.has(lower)) return "Quality";
  if (FOOTPRINT_SUITES.has(lower)) return "Footprint";
  if (SPEED_SUITES.has(lower)) return "Speed";
  // Substring match
  if (lower.includes("claw") || lower.includes("reasoning") || lower.includes("functional")) return "Quality";
  if (lower.includes("vram") || lower.includes("size") || lower.includes("footprint")) return "Footprint";
  if (lower.includes("speed") || lower.includes("throughput") || lower.includes("latency")) return "Speed";
  return "Quality";
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getBaselineValue(res: LabResult | undefined): number | null {
  if (!res) return null;
  if (typeof res.baseline_bf16 === "number") return res.baseline_bf16;
  if (typeof res.baseline_fp8_prod === "number") return res.baseline_fp8_prod;
  if (typeof res.baseline_fp8_official === "number") return res.baseline_fp8_official;
  return null;
}

function isHigherBetter(suiteSlug: string): boolean {
  const lower = suiteSlug.toLowerCase();
  // Footprint metrics: lower is better.
  if (lower.includes("vram") || lower.includes("size") || lower.includes("footprint")) return false;
  // Latency metrics: lower is better (ttft/tpot/latency). NOTE: speed/throughput/goodput
  // (tok/s) are HIGHER-is-better — do NOT lump them in here, that inverts their verdict.
  if (lower.includes("latency") || lower.includes("ttft") || lower.includes("tpot")) return false;
  // Everything else — quality scores, speed, throughput, goodput — higher is better.
  return true;
}

function formatDelta(delta: number): string {
  const sign = delta > 0 ? "+" : "";
  return `${sign}${delta.toFixed(3)}`;
}

/** Map suite slug to gate threshold value. */
function getGateThreshold(suiteSlug: string, gates: GateThresholds): number {
  const lower = suiteSlug.toLowerCase();
  // Direct match
  for (const [key, val] of Object.entries(gates)) {
    if (key.toLowerCase() === lower && typeof val.pass_rate === "number") {
      return val.pass_rate;
    }
  }
  // Partial match — ONE direction only: the suite slug contains the gate key
  // (e.g. "reasoning_v2" → "reasoning", "code_exec_v2" → "code"). The reverse
  // (gate key contains the slug) is backwards and mis-assigns thresholds, which
  // corrupts the gate-aware verdicts — so it's removed.
  for (const [key, val] of Object.entries(gates)) {
    if (lower.includes(key.toLowerCase()) && typeof val.pass_rate === "number") {
      return val.pass_rate;
    }
  }
  return DEFAULT_GATE;
}

function getVerdict(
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

function statusForVerdict(verdict: DeltaVerdict): "success" | "neutral" | "error" {
  switch (verdict) {
    case "beats base":
      return "success";
    case "within gate":
      return "neutral";
    case "over gate":
      return "error";
  }
}

function formatValue(value: number, unit?: string | null): string {
  if (unit === "percent") return `${value}%`;
  return String(parseFloat(value.toFixed(3)));
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CompareModal({
  open,
  onClose,
  selected,
  models,
  suites,
  cellEntries,
}: CompareModalProps) {
  const [gates, setGates] = useState<GateThresholds>(FALLBACK_GATES);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Fetch gates on mount
  useEffect(() => {
    fetch(GATES_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<GateThresholds>;
      })
      .then((data) => setGates(data))
      .catch(() => {
        // keep fallback
      });
  }, []);

  // Reduced motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Per-model lookup: slug → LabModel
  const modelBySlug = useMemo(
    () => new Map(models.map((m) => [m.slug, m])),
    [models],
  );

  // Cell lookup: "model::suite" → LabResult
  const cellMap = useMemo(() => new Map(cellEntries), [cellEntries]);

  // Collect harness/judge context for each selected model
  const contextBySlug = useMemo(() => {
    const map = new Map<string, { harness?: string | null; judge?: string | null }>();
    for (const slug of selected) {
      for (const [, res] of cellEntries) {
        if (res.model === slug) {
          map.set(slug, { harness: res.harness, judge: res.judge });
          break; // first result per model is enough
        }
      }
    }
    return map;
  }, [selected, cellEntries]);

  // Build metric rows grouped by section
  const sections = useMemo(() => {
    const rowMap = new Map<string, MetricRow>();
    const modelSlugs = selected;

    for (const suite of suites) {
      // Collect all metrics for this suite across selected models
      const metrics = new Set<string>();
      const valuesByModel = new Map<string, Map<string, number>>();
      const baselinesByModel = new Map<string, Map<string, number>>();
      const units = new Map<string, string | null | undefined>();

      for (const slug of modelSlugs) {
        const key = `${slug}::${suite.slug}`;
        const res = cellMap.get(key);
        if (!res) continue;
        metrics.add(res.metric);
        if (!valuesByModel.has(slug)) valuesByModel.set(slug, new Map());
        if (!baselinesByModel.has(slug)) baselinesByModel.set(slug, new Map());
        valuesByModel.get(slug)!.set(res.metric, res.value);

        const baselineRaw = getBaselineValue(res);
        if (baselineRaw !== null) {
          baselinesByModel.get(slug)!.set(res.metric, baselineRaw);
        }
        if (!units.has(res.metric)) units.set(res.metric, res.unit);
      }

      for (const metric of metrics) {
        const rowId = `${suite.slug}::${metric}`;
        const section = classifySection(suite.slug);
        const values = new Map<string, number>();
        const baseline = new Map<string, number>();

        for (const slug of modelSlugs) {
          const v = valuesByModel.get(slug)?.get(metric);
          if (v !== undefined) values.set(slug, v);
          const b = baselinesByModel.get(slug)?.get(metric);
          if (b !== undefined) baseline.set(slug, b);
        }

        // Baseline for delta: use baseline_* field if available, else
        // fall back to the first selected model's value.
        const firstSlug = modelSlugs[0];
        const baseValue = baseline.get(firstSlug) ?? values.get(firstSlug);

        rowMap.set(rowId, {
          suiteSlug: suite.slug,
          suiteName: suite.name,
          metric,
          section,
          values,
          baseline: new Map(modelSlugs.map((s) => [s, baseValue ?? 0])),
          unit: units.get(metric),
        });
      }
    }

    // Add VRAM as a Footprint row
    if (modelSlugs.length >= 2) {
      const vramValues = new Map<string, number>();
      let hasVram = false;
      for (const slug of modelSlugs) {
        const mdl = modelBySlug.get(slug);
        if (mdl && typeof mdl.vram_gb === "number") {
          vramValues.set(slug, mdl.vram_gb);
          hasVram = true;
        }
      }
      if (hasVram) {
        const firstSlug = modelSlugs[0];
        const baseVRAM = vramValues.get(firstSlug);
        rowMap.set("__vram__", {
          suiteSlug: "__vram__",
          suiteName: "VRAM",
          metric: "VRAM (GB)",
          section: "Footprint",
          values: vramValues,
          baseline: new Map(modelSlugs.map((s) => [s, baseVRAM ?? 0])),
          unit: null,
        });
      }
    }

    // Group by section in order
    const sectionOrder: MetricRow["section"][] = ["Quality", "Footprint", "Speed"];
    const grouped = new Map<MetricRow["section"], MetricRow[]>();
    for (const sec of sectionOrder) grouped.set(sec, []);
    for (const row of rowMap.values()) {
      grouped.get(row.section)!.push(row);
    }

    return sectionOrder
      .filter((sec) => grouped.get(sec)!.length > 0)
      .map((sec) => ({ section: sec, rows: grouped.get(sec)! }));
  }, [suites, selected, cellMap, modelBySlug]);

  if (selected.length < 2) return null;

  const modelSlugs = selected;
  const baseSlug = modelSlugs[0];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Compare models"
      width={960}
      footer={
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div
        style={{
          fontFamily: "var(--pl-font-sans)",
          fontSize: 14,
        }}
      >
        {selected.length >= 2 && (
          <div
            style={{
              marginBottom: "var(--pl-space-3)",
              padding: "var(--pl-space-2) var(--pl-space-3)",
              backgroundColor: "var(--pl-color-bg-subtle)",
              borderRadius: "var(--pl-radius-sm)",
              fontSize: 12,
              color: "var(--pl-color-fg-muted)",
            }}
          >
            <span style={{ fontWeight: 600 }}>Measurement context</span>
            <div style={{ marginTop: "var(--pl-space-1)", display: "flex", flexWrap: "wrap", gap: "var(--pl-space-3)" }}>
              {selected.map((slug) => {
                const ctx = contextBySlug.get(slug);
                const name = modelBySlug.get(slug)?.name ?? slug;
                return (
                  <span key={slug}>
                    <strong>{name}</strong>:{" "}
                    {ctx?.harness ? `Harness: ${ctx.harness}` : "Harness: —"}{" · "}
                    {ctx?.judge ? `Judge: ${ctx.judge}` : "Judge: —"}
                  </span>
                );
              })}
            </div>
          </div>
        )}
        <Table>
          <THead>
            <Tr>
              <Th>Metric</Th>
              <Th style={{ textAlign: "center" }}>
                {modelBySlug.get(baseSlug)?.name ?? baseSlug}
              </Th>
              {modelSlugs.slice(1).map((slug) => (
                <Th key={slug} style={{ textAlign: "center" }}>
                  {modelBySlug.get(slug)?.name ?? slug}
                </Th>
              ))}
              {modelSlugs.slice(1).map((slug) => (
                <Th key={`delta-${slug}`} style={{ textAlign: "center" }}>
                  Δ
                </Th>
              ))}
            </Tr>
          </THead>
          <TBody>
            {sections.map(({ section, rows }) => (
              <>
                <Tr key={`section-${section}`}>
                  <Th
                    colSpan={2 + modelSlugs.slice(1).length * 2}
                    style={{
                      fontFamily: "var(--pl-font-sans)",
                      fontWeight: 600,
                      fontSize: 13,
                      color: "var(--pl-color-fg-muted)",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      paddingTop: "var(--pl-space-3)",
                      paddingBottom: "var(--pl-space-1)",
                      borderBottom: "1px solid var(--pl-color-border)",
                    }}
                  >
                    {section}
                  </Th>
                </Tr>
                {rows.map((row) => {
                  const rowKey = `${row.suiteSlug}::${row.metric}`;
                  const baseValue = row.values.get(baseSlug);

                  return (
                    <Tr key={rowKey}>
                      <Td style={{ whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            fontFamily: "var(--pl-font-mono)",
                            fontSize: 13,
                          }}
                        >
                          {row.metric}
                        </span>
                        <span
                          style={{
                            display: "block",
                            fontSize: 11,
                            color: "var(--pl-color-fg-subtle)",
                          }}
                        >
                          {row.suiteName}
                        </span>
                      </Td>
                      {/* Baseline column */}
                      <Td
                        style={{
                          textAlign: "center",
                          fontFamily: "var(--pl-font-mono)",
                          fontWeight: 600,
                          fontSize: 13,
                        }}
                      >
                        {baseValue != null ? formatValue(baseValue, row.unit) : "—"}
                      </Td>
                      {/* Challenger columns */}
                      {modelSlugs.slice(1).map((slug) => {
                        const val = row.values.get(slug);
                        return (
                          <Td
                            key={`val-${slug}`}
                            style={{
                              textAlign: "center",
                              fontFamily: "var(--pl-font-mono)",
                              fontSize: 13,
                            }}
                          >
                            {val != null ? formatValue(val, row.unit) : "—"}
                          </Td>
                        );
                      })}
                      {/* Delta columns */}
                      {modelSlugs.slice(1).map((slug) => {
                        const val = row.values.get(slug);
                        const baselineVal = row.baseline.get(slug);
                        if (val == null || baselineVal == null) {
                          return (
                            <Td key={`delta-${slug}`} style={{ textAlign: "center" }}>
                              —
                            </Td>
                          );
                        }
                        const delta = val - baselineVal;
                        const verdict = getVerdict(delta, row.suiteSlug, gates);
                        return (
                          <Td key={`delta-${slug}`} style={{ textAlign: "center" }}>
                            <Badge status={statusForVerdict(verdict)}>
                              {formatDelta(delta)}
                            </Badge>
                          </Td>
                        );
                      })}
                    </Tr>
                  );
                })}
              </>
            ))}
          </TBody>
        </Table>

        <div
          style={{
            marginTop: "var(--pl-space-3)",
            fontSize: 12,
            color: "var(--pl-color-fg-subtle)",
          }}
        >
          <span>
            <Badge status="success">+0.050</Badge> beats base ·{" "}
            <Badge status="neutral">−0.010</Badge> within gate ·{" "}
            <Badge status="error">−0.050</Badge> over gate
          </span>
        </div>
      </div>
    </Dialog>
  );
}
