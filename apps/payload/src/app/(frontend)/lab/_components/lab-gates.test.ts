import { describe, expect, it } from "vitest";

import type { LabResult } from "@/lib/lab/feed";

import {
  DEFAULT_GATE,
  FALLBACK_GATES,
  formatDelta,
  formatValue,
  getBaselineValue,
  getGateThreshold,
  getVerdict,
  isHigherBetter,
  statusForVerdict,
} from "./lab-gates";

// ---------------------------------------------------------------------------
// isHigherBetter
// ---------------------------------------------------------------------------

describe("isHigherBetter", () => {
  it("returns true for quality-related suites", () => {
    expect(isHigherBetter("claw-eval")).toBe(true);
    expect(isHigherBetter("functional-correctness")).toBe(true);
    expect(isHigherBetter("reasoning")).toBe(true);
    expect(isHigherBetter("code")).toBe(true);
  });

  it("returns true for speed/throughput/goodput suites", () => {
    expect(isHigherBetter("speed")).toBe(true);
    expect(isHigherBetter("throughput")).toBe(true);
    expect(isHigherBetter("goodput")).toBe(true);
  });

  it("returns false for latency metrics", () => {
    expect(isHigherBetter("latency")).toBe(false);
    expect(isHigherBetter("ttft")).toBe(false);
    expect(isHigherBetter("tpot")).toBe(false);
  });

  it("returns false for footprint/vram/size metrics", () => {
    expect(isHigherBetter("vram")).toBe(false);
    expect(isHigherBetter("model-size")).toBe(false);
    expect(isHigherBetter("memory-footprint")).toBe(false);
  });

  it("treats case-insensitively", () => {
    expect(isHigherBetter("LATENCY")).toBe(false);
    expect(isHigherBetter("Speed")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// getGateThreshold
// ---------------------------------------------------------------------------

describe("getGateThreshold", () => {
  it("returns the threshold for a direct match", () => {
    expect(getGateThreshold("claw-eval", FALLBACK_GATES)).toBe(0.03);
    expect(getGateThreshold("reasoning", FALLBACK_GATES)).toBe(0.05);
  });

  it("falls back to DEFAULT_GATE when no key matches", () => {
    expect(getGateThreshold("unknown-suite", FALLBACK_GATES)).toBe(DEFAULT_GATE);
  });

  it("matches case-insensitively", () => {
    expect(getGateThreshold("CLAW-EVAL", FALLBACK_GATES)).toBe(0.03);
  });

  it("returns DEFAULT_GATE for entries with no pass_rate number", () => {
    const gates = { "claw-eval": {} };
    expect(getGateThreshold("claw-eval", gates)).toBe(DEFAULT_GATE);
  });

  it("uses partial match when no direct match exists", () => {
    const gates = { reason: { pass_rate: 0.07 } };
    expect(getGateThreshold("reasoning", gates)).toBe(0.07);
  });
});

// ---------------------------------------------------------------------------
// formatDelta
// ---------------------------------------------------------------------------

describe("formatDelta", () => {
  it("prepends + for positive deltas", () => {
    expect(formatDelta(0.05)).toBe("+0.050");
    expect(formatDelta(1.5)).toBe("+1.500");
  });

  it("omits sign for negative and zero deltas", () => {
    expect(formatDelta(-0.05)).toBe("-0.050");
    expect(formatDelta(0)).toBe("0.000");
  });

  it("formats with three decimal places", () => {
    expect(formatDelta(0.1)).toBe("+0.100");
    expect(formatDelta(-1)).toBe("-1.000");
  });
});

// ---------------------------------------------------------------------------
// formatValue
// ---------------------------------------------------------------------------

describe("formatValue", () => {
  it("trims float noise via toFixed(3) then parseFloat", () => {
    expect(formatValue(0.7000000000000001)).toBe("0.7");
    expect(formatValue(0.1 + 0.2)).toBe("0.3");
  });

  it("appends % when unit is 'percent'", () => {
    expect(formatValue(95.5, "percent")).toBe("95.5%");
    expect(formatValue(0.95, "percent")).toBe("0.95%");
  });

  it("returns plain string when unit is not 'percent'", () => {
    expect(formatValue(95.5)).toBe("95.5");
    expect(formatValue(95.5, null)).toBe("95.5");
    expect(formatValue(95.5, "")).toBe("95.5");
  });

  it("handles zero", () => {
    expect(formatValue(0)).toBe("0");
    expect(formatValue(0, "percent")).toBe("0%");
  });

  it("handles negative numbers", () => {
    expect(formatValue(-5.25)).toBe("-5.25");
    expect(formatValue(-0.001, "percent")).toBe("-0.001%");
  });

  it("handles large values", () => {
    expect(formatValue(12345.6789)).toBe("12345.679");
  });
});

// ---------------------------------------------------------------------------
// getBaselineValue
// ---------------------------------------------------------------------------

describe("getBaselineValue", () => {
  it("returns null for undefined input", () => {
    expect(getBaselineValue(undefined)).toBeNull();
  });

  it("prefers baseline_bf16", () => {
    const res: LabResult = { baseline_bf16: 0.95, baseline_fp8_prod: 0.92 };
    expect(getBaselineValue(res)).toBe(0.95);
  });

  it("falls back to baseline_fp8_prod when bf16 is absent", () => {
    const res: LabResult = { baseline_fp8_prod: 0.92 };
    expect(getBaselineValue(res)).toBe(0.92);
  });

  it("falls back to baseline_fp8_official when only it is present", () => {
    const res: LabResult = { baseline_fp8_official: 0.90 };
    expect(getBaselineValue(res)).toBe(0.90);
  });

  it("returns null when all baselines are null", () => {
    const res: LabResult = {
      baseline_bf16: null,
      baseline_fp8_prod: null,
      baseline_fp8_official: null,
    };
    expect(getBaselineValue(res)).toBeNull();
  });

  it("returns null when no baseline fields exist", () => {
    const res = {} as LabResult;
    expect(getBaselineValue(res)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// getVerdict
// ---------------------------------------------------------------------------

describe("getVerdict", () => {
  const gates = FALLBACK_GATES;

  // --- higher-is-better suites (quality, speed) ---------------------------

  it("returns 'beats base' for improving delta above threshold on quality", () => {
    expect(getVerdict(0.05, "claw-eval", gates)).toBe("beats base");
  });

  it("returns 'within gate' for small improving delta on quality", () => {
    expect(getVerdict(0.01, "claw-eval", gates)).toBe("within gate");
  });

  it("returns 'over gate' for regression on quality", () => {
    expect(getVerdict(-0.05, "claw-eval", gates)).toBe("over gate");
  });

  it("returns 'within gate' for small regression on quality", () => {
    expect(getVerdict(-0.01, "claw-eval", gates)).toBe("within gate");
  });

  it("returns 'beats base' when delta exactly equals threshold + epsilon on quality", () => {
    // threshold is 0.03; 0.031 is just above it
    expect(getVerdict(0.031, "claw-eval", gates)).toBe("beats base");
  });

  // --- lower-is-better suites (latency, vram) -----------------------------

  it("returns 'beats base' for improving (negative) delta above threshold on latency", () => {
    // latency has no entry in FALLBACK_GATES, so it uses DEFAULT_GATE (0.03)
    expect(getVerdict(-0.05, "latency", gates)).toBe("beats base");
  });

  it("returns 'within gate' for small improving delta on latency", () => {
    expect(getVerdict(-0.01, "latency", gates)).toBe("within gate");
  });

  it("returns 'over gate' for regression (positive delta) on latency", () => {
    expect(getVerdict(0.05, "latency", gates)).toBe("over gate");
  });

  // --- vram / size / footprint (lower-is-better) --------------------------

  it("returns 'beats base' for improving delta on vram", () => {
    expect(getVerdict(-0.05, "vram", gates)).toBe("beats base");
  });

  it("returns 'beats base' for improving delta on model-size", () => {
    expect(getVerdict(-0.05, "model-size", gates)).toBe("beats base");
  });

  it("returns 'beats base' for improving delta on memory-footprint", () => {
    expect(getVerdict(-0.05, "memory-footprint", gates)).toBe("beats base");
  });

  // --- speed / throughput / goodput (higher-is-better) --------------------

  it("returns 'beats base' for improving delta on speed", () => {
    expect(getVerdict(0.05, "speed", gates)).toBe("beats base");
  });

  it("returns 'beats base' for improving delta on throughput", () => {
    expect(getVerdict(0.05, "throughput", gates)).toBe("beats base");
  });

  // --- edge: zero delta ---------------------------------------------------

  it("returns 'within gate' for zero delta", () => {
    expect(getVerdict(0, "claw-eval", gates)).toBe("within gate");
  });

  // --- edge: custom gates -------------------------------------------------

  it("uses custom gate thresholds", () => {
    const custom = { "my-suite": { pass_rate: 0.1 } };
    expect(getVerdict(0.05, "my-suite", custom)).toBe("within gate");
    expect(getVerdict(0.15, "my-suite", custom)).toBe("beats base");
  });
});

// ---------------------------------------------------------------------------
// statusForVerdict
// ---------------------------------------------------------------------------

describe("statusForVerdict", () => {
  it("maps verdicts to UI status", () => {
    expect(statusForVerdict("beats base")).toBe("success");
    expect(statusForVerdict("within gate")).toBe("neutral");
    expect(statusForVerdict("over gate")).toBe("error");
  });
});
