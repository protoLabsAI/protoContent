import { describe, expect, it } from "vitest";

import {
  formatDelta,
  formatValue,
  getBaselineValue,
  getVerdict,
  FALLBACK_GATES,
  type GateThresholds,
} from "./lab-gates";
import type { LabResult } from "@/lib/lab/feed";

// ---------------------------------------------------------------------------
// getVerdict
// ---------------------------------------------------------------------------

describe("getVerdict", () => {
  const suiteHigher = "code"; // higher-is-better (quality score)
  const suiteLower = "latency"; // lower-is-better (latency metric)
  const suiteHigher2 = "claw-eval"; // higher-is-better, direct match gate

  it("returns 'beats base' when improving and delta exceeds threshold (higher-is-better)", () => {
    expect(getVerdict(0.06, suiteHigher, FALLBACK_GATES)).toBe("beats base");
  });

  it("returns 'beats base' when improving and delta exceeds threshold (lower-is-better)", () => {
    expect(getVerdict(-0.06, suiteLower, FALLBACK_GATES)).toBe("beats base");
  });

  it("returns 'within gate' when delta is within threshold (higher-is-better)", () => {
    expect(getVerdict(0.04, suiteHigher, FALLBACK_GATES)).toBe("within gate");
  });

  it("returns 'within gate' when delta is within threshold (lower-is-better)", () => {
    expect(getVerdict(-0.01, suiteLower, FALLBACK_GATES)).toBe("within gate");
  });

  it("returns 'over gate' when not improving and delta exceeds threshold (higher-is-better)", () => {
    expect(getVerdict(-0.06, suiteHigher, FALLBACK_GATES)).toBe("over gate");
  });

  it("returns 'over gate' when not improving and delta exceeds threshold (lower-is-better)", () => {
    expect(getVerdict(0.06, suiteLower, FALLBACK_GATES)).toBe("over gate");
  });

  it("returns 'within gate' when delta exactly equals threshold", () => {
    expect(getVerdict(0.05, suiteHigher, FALLBACK_GATES)).toBe("within gate");
    expect(getVerdict(-0.05, suiteLower, FALLBACK_GATES)).toBe("within gate");
  });

  it("handles a zero-threshold gate", () => {
    const gates: GateThresholds = { code: { pass_rate: 0 } };
    // zero improvement = within gate (abs(delta) <= 0)
    expect(getVerdict(0, suiteHigher, gates)).toBe("within gate");
    // any positive improvement is > 0, so beats base
    expect(getVerdict(0.001, suiteHigher, gates)).toBe("beats base");
    // any regression is over gate
    expect(getVerdict(-0.001, suiteHigher, gates)).toBe("over gate");
  });

  it("handles negative delta values for higher-is-better", () => {
    // negative delta = regression; if |delta| > threshold → over gate
    expect(getVerdict(-0.06, suiteHigher, FALLBACK_GATES)).toBe("over gate");
  });

  it("handles negative delta values for lower-is-better", () => {
    // negative delta = improvement (lower is better)
    expect(getVerdict(-0.06, suiteLower, FALLBACK_GATES)).toBe("beats base");
  });

  it("uses direct match gate threshold via claw-eval", () => {
    // FALLBACK_GATES has "claw-eval": { pass_rate: 0.03 }
    expect(getVerdict(0.05, suiteHigher2, FALLBACK_GATES)).toBe("beats base");
    expect(getVerdict(0.02, suiteHigher2, FALLBACK_GATES)).toBe("within gate");
  });

  it("falls back to DEFAULT_GATE when no match found", () => {
    const empty: GateThresholds = {};
    // DEFAULT_GATE = 0.03
    expect(getVerdict(0.05, suiteHigher, empty)).toBe("beats base");
    expect(getVerdict(0.02, suiteHigher, empty)).toBe("within gate");
  });
});

// ---------------------------------------------------------------------------
// formatValue
// ---------------------------------------------------------------------------

describe("formatValue", () => {
  it("formats a plain number with trimmed precision", () => {
    expect(formatValue(42)).toBe("42");
    expect(formatValue(3.14159)).toBe("3.142");
  });

  it("formats a percent value with % suffix", () => {
    expect(formatValue(85.1234, "percent")).toBe("85.123%");
  });

  it("trims float noise from 0.1 + 0.2", () => {
    // 0.1 + 0.2 === 0.30000000000000004 in IEEE 754
    expect(formatValue(0.1 + 0.2)).toBe("0.3");
    expect(formatValue(0.1 + 0.2, "percent")).toBe("0.3%");
  });

  it("handles zero", () => {
    expect(formatValue(0)).toBe("0");
    expect(formatValue(0, "percent")).toBe("0%");
  });

  it("handles null unit like a plain number", () => {
    expect(formatValue(1.5, null)).toBe("1.5");
  });

  it("preserves significant digits up to 3 decimal places", () => {
    expect(formatValue(1.2345)).toBe("1.235");
    expect(formatValue(1.0005)).toBe("1.001"); // toFixed(3) rounds → "1.001", parseFloat → 1.001 → "1.001"
  });

  it("handles negative values", () => {
    expect(formatValue(-3.5)).toBe("-3.5");
    expect(formatValue(-0.1 - 0.2)).toBe("-0.3");
  });
});

// ---------------------------------------------------------------------------
// formatDelta
// ---------------------------------------------------------------------------

describe("formatDelta", () => {
  it("prefixes positive deltas with '+'", () => {
    expect(formatDelta(0.1234)).toBe("+0.123");
    expect(formatDelta(5)).toBe("+5.000");
  });

  it("does not add extra sign for negative deltas", () => {
    expect(formatDelta(-0.1234)).toBe("-0.123");
    expect(formatDelta(-5)).toBe("-5.000");
  });

  it("handles zero delta (no sign prefix)", () => {
    // delta > 0 is false, so sign = ""
    expect(formatDelta(0)).toBe("0.000");
  });

  it("rounds to 3 decimal places", () => {
    expect(formatDelta(0.12345)).toBe("+0.123");
    expect(formatDelta(-0.12345)).toBe("-0.123");
  });
});

// ---------------------------------------------------------------------------
// getBaselineValue
// ---------------------------------------------------------------------------

describe("getBaselineValue", () => {
  function makeResult(overrides: Partial<LabResult> = {}): LabResult {
    return {
      result_id: "r-1",
      model: "m-1",
      suite: "code",
      metric: "pass@1",
      value: 0.5,
      ...overrides,
    };
  }

  it("returns null when result is undefined", () => {
    expect(getBaselineValue(undefined)).toBeNull();
  });

  it("returns null when result has no baseline fields", () => {
    expect(getBaselineValue(makeResult())).toBeNull();
  });

  it("returns null when all baseline fields are null", () => {
    expect(
      getBaselineValue(
        makeResult({
          baseline_bf16: null,
          baseline_fp8_prod: null,
          baseline_fp8_official: null,
        }),
      ),
    ).toBeNull();
  });

  it("returns baseline_bf16 when present (priority 1)", () => {
    expect(
      getBaselineValue(
        makeResult({
          baseline_bf16: 0.42,
          baseline_fp8_prod: 0.35,
          baseline_fp8_official: 0.30,
        }),
      ),
    ).toBe(0.42);
  });

  it("returns baseline_fp8_prod when bf16 is absent (priority 2)", () => {
    expect(
      getBaselineValue(
        makeResult({
          baseline_fp8_prod: 0.35,
          baseline_fp8_official: 0.30,
        }),
      ),
    ).toBe(0.35);
  });

  it("returns baseline_fp8_official when others are absent (priority 3)", () => {
    expect(
      getBaselineValue(
        makeResult({
          baseline_fp8_official: 0.30,
        }),
      ),
    ).toBe(0.30);
  });

  it("returns 0 as a valid baseline value (not null)", () => {
    expect(
      getBaselineValue(
        makeResult({
          baseline_bf16: 0,
        }),
      ),
    ).toBe(0);
  });
});
