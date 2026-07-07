import { describe, expect, it } from "vitest";

import type { LabResult } from "@/lib/lab/feed";
import {
  formatDelta,
  formatValue,
  getBaselineValue,
  getVerdict,
  type GateThresholds,
} from "./lab-gates";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeResult(overrides: Partial<LabResult> = {}): LabResult {
  return {
    result_id: "res-1",
    model: "test-model",
    suite: "code",
    metric: "pass@1",
    value: 0.5,
    ...overrides,
  };
}

const DEFAULT_GATES: GateThresholds = {
  code: { pass_rate: 0.05 },
  "claw-eval": { pass_rate: 0.03 },
  reasoning: { pass_rate: 0.05 },
  latency: { pass_rate: 0.02 },
};

// ---------------------------------------------------------------------------
// getBaselineValue
// ---------------------------------------------------------------------------

describe("getBaselineValue", () => {
  it("returns baseline_bf16 when present", () => {
    const res = makeResult({ baseline_bf16: 0.85 });
    expect(getBaselineValue(res)).toBe(0.85);
  });

  it("falls back to baseline_fp8_prod when baseline_bf16 is not set", () => {
    const res = makeResult({
      baseline_fp8_prod: 0.72,
      baseline_fp8_official: 0.9,
    });
    expect(getBaselineValue(res)).toBe(0.72);
  });

  it("falls back to baseline_fp8_official when only that is set", () => {
    const res = makeResult({ baseline_fp8_official: 0.68 });
    expect(getBaselineValue(res)).toBe(0.68);
  });

  it("returns null when all baselines are null", () => {
    const res = makeResult({
      baseline_bf16: null,
      baseline_fp8_prod: null,
      baseline_fp8_official: null,
    });
    expect(getBaselineValue(res)).toBeNull();
  });

  it("returns null when no baseline fields are present", () => {
    const res = makeResult();
    expect(getBaselineValue(res)).toBeNull();
  });

  it("returns null for undefined input", () => {
    expect(getBaselineValue(undefined)).toBeNull();
  });

  it("prioritises baseline_bf16 over other baselines even when all are set", () => {
    const res = makeResult({
      baseline_bf16: 0.91,
      baseline_fp8_prod: 0.82,
      baseline_fp8_official: 0.73,
    });
    expect(getBaselineValue(res)).toBe(0.91);
  });

  it("treats baseline_bf16 of 0 as a valid value (not falsy)", () => {
    const res = makeResult({
      baseline_bf16: 0,
      baseline_fp8_prod: 0.5,
    });
    expect(getBaselineValue(res)).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// formatValue
// ---------------------------------------------------------------------------

describe("formatValue", () => {
  it("formats a whole number as a string", () => {
    expect(formatValue(42)).toBe("42");
  });

  it("formats a decimal value", () => {
    expect(formatValue(3.14)).toBe("3.14");
  });

  it("trims float noise from common arithmetic", () => {
    // 0.1 + 0.2 → 0.30000000000000004 in IEEE 754
    expect(formatValue(0.1 + 0.2)).toBe("0.3");
  });

  it("handles 0.9000000000000001 → 0.9", () => {
    expect(formatValue(0.9000000000000001)).toBe("0.9");
  });

  it("rounds beyond 3 decimals down", () => {
    expect(formatValue(0.1234)).toBe("0.123");
  });

  it("rounds beyond 3 decimals up", () => {
    // 0.1236 is unambiguously above 0.1235 in IEEE 754
    expect(formatValue(0.1236)).toBe("0.124");
  });

  it("rounds 0.9999 up to 1", () => {
    expect(formatValue(0.9999)).toBe("1");
  });

  it("formats negative values", () => {
    expect(formatValue(-2.5)).toBe("-2.5");
  });

  it("formats zero", () => {
    expect(formatValue(0)).toBe("0");
  });

  it("appends % suffix when unit is 'percent'", () => {
    expect(formatValue(0.9, "percent")).toBe("0.9%");
  });

  it("trims float noise when unit is 'percent'", () => {
    expect(formatValue(0.1 + 0.2, "percent")).toBe("0.3%");
  });

  it("handles null unit same as no unit", () => {
    expect(formatValue(5.5, null)).toBe("5.5");
  });

  it("handles undefined unit same as no unit", () => {
    expect(formatValue(5.5, undefined)).toBe("5.5");
  });

  it("rounds with percent unit", () => {
    expect(formatValue(0.9999, "percent")).toBe("1%");
  });
});

// ---------------------------------------------------------------------------
// formatDelta
// ---------------------------------------------------------------------------

describe("formatDelta", () => {
  it("prefixes positive delta with +", () => {
    expect(formatDelta(0.05)).toBe("+0.050");
  });

  it("prefixes negative delta with -", () => {
    expect(formatDelta(-0.02)).toBe("-0.020");
  });

  it("formats zero delta without sign", () => {
    expect(formatDelta(0)).toBe("0.000");
  });

  it("rounds delta to 3 decimal places", () => {
    expect(formatDelta(0.1234)).toBe("+0.123");
  });

  it("handles very small positive delta", () => {
    expect(formatDelta(0.0001)).toBe("+0.000");
  });

  it("handles negative delta with many decimals rounding down", () => {
    expect(formatDelta(-1.2341)).toBe("-1.234");
  });
});

// ---------------------------------------------------------------------------
// getVerdict
// ---------------------------------------------------------------------------

describe("getVerdict", () => {
  describe("higher-is-better suites", () => {
    it('returns "beats base" when positive delta exceeds threshold', () => {
      // code gate is 0.05; +0.06 > 0.05 and improving
      expect(getVerdict(0.06, "code", DEFAULT_GATES)).toBe("beats base");
    });

    it('returns "within gate" when positive delta equals threshold', () => {
      // exactly at threshold → |delta| <= threshold
      expect(getVerdict(0.05, "code", DEFAULT_GATES)).toBe("within gate");
    });

    it('returns "within gate" when positive delta is below threshold', () => {
      expect(getVerdict(0.01, "code", DEFAULT_GATES)).toBe("within gate");
    });

    it('returns "over gate" when negative delta exceeds threshold (regressing)', () => {
      // -0.06: not improving AND |delta| > threshold → over gate
      expect(getVerdict(-0.06, "code", DEFAULT_GATES)).toBe("over gate");
    });

    it('returns "within gate" when negative delta is within threshold', () => {
      // -0.03: |delta| <= 0.05 → within gate
      expect(getVerdict(-0.03, "code", DEFAULT_GATES)).toBe("within gate");
    });

    it('returns "within gate" for delta of exactly 0', () => {
      expect(getVerdict(0, "code", DEFAULT_GATES)).toBe("within gate");
    });
  });

  describe("lower-is-better suites (latency)", () => {
    it('returns "beats base" when negative delta exceeds threshold (improving)', () => {
      // latency gate is 0.02; -0.03: improving (lower is better) AND |delta| > threshold
      expect(getVerdict(-0.03, "latency", DEFAULT_GATES)).toBe("beats base");
    });

    it('returns "within gate" when negative delta is within threshold', () => {
      expect(getVerdict(-0.01, "latency", DEFAULT_GATES)).toBe("within gate");
    });

    it('returns "over gate" when positive delta exceeds threshold (regressing)', () => {
      // +0.03: not improving for latency AND |delta| > threshold
      expect(getVerdict(0.03, "latency", DEFAULT_GATES)).toBe("over gate");
    });

    it('returns "within gate" when positive delta is within threshold', () => {
      expect(getVerdict(0.01, "latency", DEFAULT_GATES)).toBe("within gate");
    });
  });

  describe("lower-is-better suites (ttft/tpot)", () => {
    it('returns "beats base" for negative delta exceeding threshold on ttft suite', () => {
      expect(getVerdict(-0.06, "ttft-p50", DEFAULT_GATES)).toBe("beats base");
    });

    it('returns "over gate" for positive delta exceeding threshold on tpot suite', () => {
      expect(getVerdict(0.04, "tpot-p90", DEFAULT_GATES)).toBe("over gate");
    });
  });

  describe("gate threshold resolution", () => {
    it("uses exact suite slug match for gate lookup", () => {
      // claw-eval gate is 0.03
      expect(getVerdict(0.05, "claw-eval", DEFAULT_GATES)).toBe("beats base");
    });

    it("uses partial match when suite slug contains gate key", () => {
      // code gate is 0.05; "code-completion-contains" contains "code"
      expect(getVerdict(0.06, "code-completion", DEFAULT_GATES)).toBe("beats base");
    });

    it("falls back to DEFAULT_GATE (0.03) for unknown suite", () => {
      // unknown suite → threshold 0.03; +0.04 > 0.03 → beats base
      expect(getVerdict(0.04, "unknown-suite", DEFAULT_GATES)).toBe("beats base");
    });

    it("uses DEFAULT_GATE for unknown suite — within gate at threshold", () => {
      expect(getVerdict(0.03, "unknown-suite", DEFAULT_GATES)).toBe("within gate");
    });

    it("uses DEFAULT_GATE for unknown suite — over gate when regressing", () => {
      expect(getVerdict(-0.05, "unknown-suite", DEFAULT_GATES)).toBe("over gate");
    });
  });

  describe("edge cases", () => {
    it('returns "within gate" for delta just under threshold', () => {
      expect(getVerdict(0.049, "code", DEFAULT_GATES)).toBe("within gate");
    });

    it('returns "beats base" for delta just over threshold', () => {
      expect(getVerdict(0.051, "code", DEFAULT_GATES)).toBe("beats base");
    });

    it("handles large deltas", () => {
      expect(getVerdict(0.5, "code", DEFAULT_GATES)).toBe("beats base");
      expect(getVerdict(-0.5, "code", DEFAULT_GATES)).toBe("over gate");
    });

    it("handles empty gates object (falls back to DEFAULT_GATE)", () => {
      expect(getVerdict(0.04, "code", {})).toBe("beats base"); // 0.04 > 0.03
      expect(getVerdict(0.02, "code", {})).toBe("within gate");
    });
  });
});
