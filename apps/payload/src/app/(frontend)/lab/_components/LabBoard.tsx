"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Checkbox } from "@protolabsai/ui/forms";
import { Badge } from "@protolabsai/ui/primitives";
import { Tooltip } from "@protolabsai/ui/overlays";
import { Table, THead, TBody, Tr, Th, Td, StatusDot } from "@protolabsai/ui/data";
import type { LabModel, LabSuite, LabResult } from "@/lib/lab/feed";
import {
  getBaselineValue,
  getVerdict,
  formatDelta,
  formatValue,
  type GateThresholds,
  FALLBACK_GATES,
  GATES_URL,
} from "./lab-gates";

// ---------------------------------------------------------------------------
// Helpers (rendering-only — ordering is done server-side in page.tsx)
// ---------------------------------------------------------------------------


const TIER_LABEL: Record<LabModel["tier"], string> = {
  "daily-driver": "daily driver",
  candidate: "candidate",
  parked: "parked",
};

const NODE_LABEL: Record<LabModel["node"], string> = {
  ava: "ava · A6000",
  protolab: "protoLab · Blackwell",
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type LabBoardProps = {
  models: LabModel[];
  suites: LabSuite[];
  /** Serialized cell map: "modelSlug::suiteSlug" → LabResult (JSON-serializable) */
  cellEntries: [string, LabResult][];
  onSelectionChange?: (selected: string[]) => void;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function LabBoard({ models, suites, cellEntries, onSelectionChange }: LabBoardProps) {
  const cell = new Map<string, LabResult>(cellEntries);
  const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
  const [gates, setGates] = useState<GateThresholds>(FALLBACK_GATES);

  useEffect(() => {
    onSelectionChange?.(selectedOrder);
  }, [selectedOrder, onSelectionChange]);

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

  const handleToggle = useCallback(
    (slug: string) => (checked: boolean) => {
      if (checked) {
        setSelectedOrder((prev) => [...prev, slug]);
      } else {
        setSelectedOrder((prev) => prev.filter((s) => s !== slug));
      }
    },
    [],
  );

  // Coherence suites are those whose slug signals a depth/coherence probe.
  // The dataset uses "depth_probe" and "depth_coherence" for these rows.
  const coherenceSuiteSlugs = new Set(
    suites
      .filter((s) => s.slug.includes("probe") || s.slug.includes("coherence"))
      .map((s) => s.slug),
  );

  // Comparable models: only rows sharing harness+judge with the first selected model
  const comparableSlugs = useMemo(() => {
    if (selectedOrder.length === 0) return null; // no selection yet

    const refSlug = selectedOrder[0];
    // Collect all (harness, judge) pairs for the reference model
    const refPairs = new Set<string>();
    for (const [, res] of cellEntries) {
      if (res.model === refSlug && res.harness && res.judge) {
        refPairs.add(`${res.harness}::${res.judge}`);
      }
    }
    if (refPairs.size === 0) return null; // no harness/judge data — allow all

    // For each model, check if it shares at least one pair with the reference
    const comparable = new Set<string>();
    comparable.add(refSlug); // reference is always comparable to itself
    for (const [, res] of cellEntries) {
      if (res.harness && res.judge && refPairs.has(`${res.harness}::${res.judge}`)) {
        comparable.add(res.model);
      }
    }
    return comparable;
  }, [selectedOrder, cellEntries]);

  return (
    <Table>
      <THead>
        <Tr>
          <Th style={{ width: 1, whiteSpace: "nowrap" }}>
            {selectedOrder.length > 0 && (
              <>
                <button
                  onClick={() => setSelectedOrder([])}
                  style={{
                    fontSize: 12,
                    color: "var(--pl-color-fg-muted)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: 0,
                  }}
                  type="button"
                >
                  Clear
                </button>
                {selectedOrder.length === 3 && (
                  <span style={{ fontSize: 11, color: "var(--pl-color-fg-subtle)", display: "block", marginTop: 2 }}>
                    3 of 3 selected
                  </span>
                )}
              </>
            )}
          </Th>
          <Th>Model</Th>
          <Th>Node</Th>
          {suites.map((s) => (
            <Th key={s.slug}>{s.name}</Th>
          ))}
          <Th>Coherence</Th>
          <Th>VRAM</Th>
          <Th>Tier</Th>
        </Tr>
      </THead>
      <TBody>
        {models.map((mdl) => {
          const isSelected = selectedOrder.includes(mdl.slug);
          const atMax = selectedOrder.length >= 3;
          const isComparable = comparableSlugs ? comparableSlugs.has(mdl.slug) : true;

          return (
            <Tr key={mdl.slug} style={isComparable ? undefined : { opacity: 0.5 }}>
              <Td style={{ width: 1, whiteSpace: "nowrap" }}>
                {isComparable ? (
                  <Checkbox
                    checked={isSelected}
                    disabled={!isSelected && atMax}
                    onCheckedChange={handleToggle(mdl.slug)}
                    title={!isSelected && atMax ? "Maximum 3 models to compare" : undefined}
                    aria-label={`Select ${mdl.name}`}
                  />
                ) : (
                  <Tooltip label="Different harness/judge — not comparable">
                    <span>
                      <Checkbox
                        checked={false}
                        disabled={true}
                        aria-label={`Select ${mdl.name}`}
                      />
                    </span>
                  </Tooltip>
                )}
              </Td>
              <Td>
                <strong>{mdl.name}</strong>
                {selectedOrder.length > 0 && selectedOrder[0] === mdl.slug && (
                  <span style={{ marginLeft: "var(--pl-space-2)" }}>
                    <Badge status="info">baseline</Badge>
                  </span>
                )}
                {mdl.notes && (
                  <div style={{ color: "var(--pl-color-fg-muted)", fontSize: 13 }}>{mdl.notes}</div>
                )}
              </Td>
              <Td style={{ whiteSpace: "nowrap", color: "var(--pl-color-fg-muted)" }}>{NODE_LABEL[mdl.node]}</Td>
              {suites.map((s) => {
                const res = cell.get(`${mdl.slug}::${s.slug}`);
                if (!res) return <Td key={s.slug} style={{ color: "var(--pl-color-fg-subtle)" }}>—</Td>;
                const warn = s.slug === "safety" && res.value < 0.5;
                const text = formatValue(res.value, res.unit);
                return (
                  <Td key={s.slug}>
                    {res.run_url ? (
                      <a href={res.run_url} title={res.command ?? undefined} target="_blank" rel="noreferrer noopener">
                        {text}
                      </a>
                    ) : (
                      <span title={res.command ?? undefined}>{text}</span>
                    )}
                    {warn && <StatusDot status="warning" label="" />}
                    {(() => {
                      const baselineVal = getBaselineValue(res);
                      if (baselineVal === null) return null;
                      const delta = res.value - baselineVal;
                      const verdict = getVerdict(delta, s.slug, gates);
                      const deltaColor =
                        verdict === "beats base" ? "var(--pl-color-status-success)" :
                        verdict === "within gate" ? "var(--pl-color-fg-muted)" :
                        "var(--pl-color-status-error)";
                      return (
                        // Verdict is color-coded; title + aria-label give a text
                        // equivalent so it isn't conveyed by color alone.
                        <span
                          title={verdict}
                          aria-label={`${formatDelta(delta)} vs baseline — ${verdict}`}
                          style={{ fontFamily: "var(--pl-font-mono)", fontSize: 11, marginLeft: "var(--pl-space-1)", color: deltaColor }}
                        >
                          {formatDelta(delta)}
                        </span>
                      );
                    })()}
                  </Td>
                );
              })}
              {(() => {
                for (const slug of coherenceSuiteSlugs) {
                  const cres = cell.get(`${mdl.slug}::${slug}`);
                  if (!cres) continue;
                  if (cres.value >= 0.8) return <Td key="coherence"><Badge status="success">pass</Badge></Td>;
                  if (cres.value >= 0.5) return <Td key="coherence"><Badge status="warning">mixed</Badge></Td>;
                  return <Td key="coherence"><Badge status="error">fail</Badge></Td>;
                }
                return <Td key="coherence" style={{ color: "var(--pl-color-fg-subtle)" }}>—</Td>;
              })()}
              <Td>{typeof mdl.vram_gb === "number" ? `${mdl.vram_gb} GB` : "—"}</Td>
              <Td style={{ color: "var(--pl-color-fg-muted)" }}>{TIER_LABEL[mdl.tier]}</Td>
            </Tr>
          );
        })}
      </TBody>
    </Table>
  );
}
