"use client";

import { useState, useEffect } from "react";
import { Button } from "@protolabsai/ui/primitives";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type CompareBarProps = {
  /** Ordered model slugs (first = baseline) */
  selected: string[];
  /** slug → display name */
  modelNames: Map<string, string>;
  onCompare: (selected: string[]) => void;
  onClear: () => void;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CompareBar({ selected, modelNames, onCompare, onClear }: CompareBarProps) {
  const [appeared, setAppeared] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Detect reduced-motion preference.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Enter/leave transition trigger.
  useEffect(() => {
    if (selected.length < 2) {
      setAppeared(false);
      return;
    }
    const raf = requestAnimationFrame(() => setAppeared(true));
    return () => cancelAnimationFrame(raf);
  }, [selected.length]);

  if (selected.length < 2) return null;

  const baselineName = modelNames.get(selected[0]) ?? selected[0];
  const challengerNames = selected.slice(1).map((s) => modelNames.get(s) ?? s);
  const label = `${baselineName} vs ${challengerNames.join(" vs ")}`;

  const transition = prefersReducedMotion
    ? "opacity 150ms ease"
    : "opacity 150ms ease, transform 150ms ease";

  return (
    <div
      style={{
        position: "sticky",
        bottom: 0,
        zIndex: 10,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "var(--pl-space-4)",
        background: "var(--pl-color-bg-raised)",
        borderTop: "1px solid var(--pl-color-border)",
        borderRadius: "var(--pl-radius-sm)",
        fontFamily: "var(--pl-font-sans)",
        fontSize: 14,
        opacity: appeared ? 1 : 0,
        transform: prefersReducedMotion ? undefined : appeared ? "translateY(0)" : "translateY(8px)",
        transition,
      }}
    >
      <span style={{ color: "var(--pl-color-fg)" }}>{label}</span>
      <span style={{ display: "flex", gap: "var(--pl-space-2)" }}>
        <Button variant="primary" onClick={() => onCompare(selected)}>
          Compare
        </Button>
        <Button variant="ghost" onClick={onClear}>
          Clear
        </Button>
      </span>
    </div>
  );
}
