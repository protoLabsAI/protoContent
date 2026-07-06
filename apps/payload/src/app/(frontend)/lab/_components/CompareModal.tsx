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
  modelNames: Map<string, string>;
};

type GateThresholds = Record<string, { gate?: number }>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatValue(value: number, unit?: string | null): string {
  if (unit === "percent") return `${value}%`;
  return String(parseFloat(value.toFixed(3)));
}

const GATES_URL =
  "https://huggingface.co/datasets/protoLabsAI/lab-benchmarks/resolve/main/gates.json";

function getFallbackGate(suiteSlug: string): number {
  const lower = suiteSlug.toLowerCase();
  if (lower.includes("claw")) return 0.03;
  if (lower.includes("fc")) return 0.02;
  return 0.05;
}

function getGateThreshold(
  suiteSlug: string,
  gates: GateThresholds,
): number {
  const lower = suiteSlug.toLowerCase();
  // Direct key match
  for (const [key, val] of Object.entries(gates)) {
    if (key.toLowerCase() === lower && typeof val.gate === "number") {
      return val.gate;
    }
  }
  // Partial match
  for (const [key, val] of Object.entries(gates)) {
    if (
      (lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) &&
      typeof val.gate === "number"
    ) {
      return val.gate;
    }
  }
  return getFallbackGate(suiteSlug);
}

type Verdict = "success" | "neutral" | "error";

function getVerdict(
  delta: number,
  suiteSlug: string,
  gates: GateThresholds,
): { status: Verdict; label: string } {
  const gate = getGateThreshold(suiteSlug, gates);
  const signed = delta > 0 ? `+${delta.toFixed(3)}` : delta.toFixed(3);

  if (delta > 0) {
    return { status: "success", label: `${signed} beats base` };
  }
  if (Math.abs(delta) <= gate) {
    return { status: "neutral", label: `${signed} within gate` };
  }
  return { status: "error", label: `${signed} over gate` };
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
  modelNames,
}: CompareModalProps) {
  const [gates, setGates] = useState<GateThresholds>({});
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Fetch gate thresholds
  useEffect(() => {
    fetch(GATES_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<GateThresholds>;
      })
      .then((data) => setGates(data))
      .catch(() => {
        // keep empty, fallback used per-suite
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

  // Cell lookup: "modelSlug::suiteSlug" → LabResult
  const cellMap = useMemo(() => new Map(cellEntries), [cellEntries]);

  // Model lookup: slug → LabModel
  const modelBySlug = useMemo(
    () => new Map(models.map((m) => [m.slug, m])),
    [models],
  );

  if (selected.length < 2) return null;

  const baseSlug = selected[0];
  const challengers = selected.slice(1);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Model Comparison"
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
        <Table>
          <THead>
            <Tr>
              <Th>Metric</Th>
              {selected.map((slug) => {
                const isBase = slug === baseSlug;
                return (
                  <Th key={slug} style={{ textAlign: "center" }}>
                    {modelNames.get(slug) ?? slug}
                    {isBase && (
                      <Badge status="info">
                        baseline
                      </Badge>
                    )}
                  </Th>
                );
              })}
            </Tr>
          </THead>
          <TBody>
            {suites.map((suite) => {
              const baseResult = cellMap.get(`${baseSlug}::${suite.slug}`);
              const baseValue = baseResult?.value;

              return (
                <Tr key={suite.slug}>
                  <Td
                    style={{
                      whiteSpace: "nowrap",
                      fontFamily: "var(--pl-font-sans)",
                      fontSize: 13,
                    }}
                  >
                    {suite.name}
                  </Td>

                  {/* Baseline column */}
                  <Td
                    style={{
                      textAlign: "center",
                      fontFamily: "var(--pl-font-mono)",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {baseResult
                      ? formatValue(baseResult.value, baseResult.unit)
                      : "—"}
                  </Td>

                  {/* Challenger columns */}
                  {challengers.map((slug) => {
                    const result = cellMap.get(`${slug}::${suite.slug}`);

                    if (!result || baseValue == null) {
                      return (
                        <Td
                          key={slug}
                          style={{
                            textAlign: "center",
                            color: "var(--pl-color-fg-muted)",
                            fontSize: 13,
                          }}
                        >
                          —
                        </Td>
                      );
                    }

                    const delta = result.value - baseValue;
                    const { status, label } = getVerdict(
                      delta,
                      suite.slug,
                      gates,
                    );

                    return (
                      <Td key={slug} style={{ textAlign: "center" }}>
                        <div
                          style={{
                            fontFamily: "var(--pl-font-mono)",
                            fontSize: 13,
                          }}
                        >
                          {formatValue(result.value, result.unit)}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <Badge status={status}>{label}</Badge>
                        </div>
                      </Td>
                    );
                  })}
                </Tr>
              );
            })}
          </TBody>
        </Table>
      </div>
    </Dialog>
  );
}
