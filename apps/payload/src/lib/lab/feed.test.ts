import { describe, expect, it } from "vitest";

import { deriveSlug, deriveName, parseValue, deriveUnit } from "./feed";

// ---------------------------------------------------------------------------
// deriveSlug
// ---------------------------------------------------------------------------

describe("deriveSlug", () => {
  it("extracts the last path segment and lowercases it", () => {
    expect(deriveSlug("deepreinforce-ai/Ornith-1.0-9B")).toBe("ornith-1-0-9b");
  });

  it("handles a bare identifier with no slash", () => {
    expect(deriveSlug("Ornith-1.0-9B")).toBe("ornith-1-0-9b");
  });

  it("replaces non-alphanumeric characters with hyphens", () => {
    expect(deriveSlug("foo.bar_baz")).toBe("foo-bar-baz");
  });

  it("collapses consecutive hyphens", () => {
    expect(deriveSlug("foo--bar")).toBe("foo-bar");
  });

  it("strips leading and trailing hyphens", () => {
    expect(deriveSlug("-foo-")).toBe("foo");
  });

  it("appends quant suffix when quant is provided", () => {
    expect(deriveSlug("InternScience/Agents-A1", "nvfp4-w4a4-calibrated")).toBe(
      "agents-a1-nvfp4",
    );
  });

  it("uses the first hyphen-separated segment of the quant as suffix", () => {
    expect(deriveSlug("InternScience/Agents-A1", "gguf-mixed")).toBe(
      "agents-a1-gguf",
    );
  });

  it("strips non-alphanumeric characters from the quant suffix", () => {
    expect(deriveSlug("foo/bar", "GGUF.MIXED")).toBe("bar-gguf");
  });

  it("returns base slug when quant is empty string", () => {
    expect(deriveSlug("foo/bar", "")).toBe("bar");
  });

  it("returns base slug when quant is undefined", () => {
    expect(deriveSlug("foo/bar")).toBe("bar");
  });
});

// ---------------------------------------------------------------------------
// deriveName
// ---------------------------------------------------------------------------

describe("deriveName", () => {
  it("capitalises each word from the last path segment", () => {
    expect(deriveName("deepreinforce-ai/Ornith-1.0-9B")).toBe("Ornith 9B");
  });

  it("drops version-like segments (digits.digits)", () => {
    expect(deriveName("deepreinforce-ai/Ornith-1.0-9B")).toBe("Ornith 9B");
  });

  it("handles a bare identifier with no slash", () => {
    expect(deriveName("Ornith-1.0-9B")).toBe("Ornith 9B");
  });

  it("appends the quant short-label when provided", () => {
    expect(
      deriveName("deepreinforce-ai/Ornith-1.0-9B", "nvfp4-w4a4-calibrated"),
    ).toBe("Ornith 9B NVFP4");
  });

  it("uses the first hyphen-separated segment of the quant", () => {
    expect(deriveName("foo/bar", "gguf-mixed")).toBe("Bar GGUF");
  });

  it("uppercases the quant label", () => {
    expect(deriveName("foo/bar", "fp8")).toBe("Bar FP8");
  });

  it("returns empty string when all segments are version-like", () => {
    expect(deriveName("model/1.0")).toBe("");
  });

  it("returns no quant label when quant is undefined", () => {
    expect(deriveName("foo/bar")).toBe("Bar");
  });
});

// ---------------------------------------------------------------------------
// parseValue
// ---------------------------------------------------------------------------

describe("parseValue", () => {
  it("returns a finite number unchanged", () => {
    expect(parseValue(42)).toBe(42);
    expect(parseValue(3.14)).toBe(3.14);
    expect(parseValue(0)).toBe(0);
    expect(parseValue(-1.5)).toBe(-1.5);
  });

  it("returns null for non-finite numbers (Infinity, NaN)", () => {
    expect(parseValue(Number.POSITIVE_INFINITY)).toBeNull();
    expect(parseValue(Number.NaN)).toBeNull();
  });

  it("parses a numeric string", () => {
    expect(parseValue("42")).toBe(42);
    expect(parseValue("3.14")).toBe(3.14);
    expect(parseValue("-1.5")).toBe(-1.5);
  });

  it("parses a percent string as a plain number", () => {
    expect(parseValue("12.5%")).toBe(12.5);
  });

  it("returns null for non-numeric strings", () => {
    expect(parseValue("hello")).toBeNull();
    expect(parseValue("")).toBeNull();
    expect(parseValue("   ")).toBeNull();
  });

  it("returns null for a string that parses to NaN", () => {
    expect(parseValue("not-a-number")).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// deriveUnit
// ---------------------------------------------------------------------------

describe("deriveUnit", () => {
  it('returns "percent" for pass_rate metric', () => {
    expect(deriveUnit("pass_rate", 0.85)).toBe("percent");
  });

  it('returns "percent" for score metrics with values in [0, 1]', () => {
    expect(deriveUnit("model_score", 0.5)).toBe("percent");
    expect(deriveUnit("eval_score", 1)).toBe("percent");
    expect(deriveUnit("eval_score", 0)).toBe("percent");
  });

  it("returns null for score metrics with values outside [0, 1]", () => {
    expect(deriveUnit("model_score", 1.5)).toBeNull();
    expect(deriveUnit("model_score", -0.1)).toBeNull();
  });

  it("returns null for non-score, non-pass_rate metrics", () => {
    expect(deriveUnit("throughput", 100)).toBeNull();
    expect(deriveUnit("latency_ms", 50)).toBeNull();
  });

  it("is case-insensitive for the score check", () => {
    expect(deriveUnit("MODEL_SCORE", 0.5)).toBe("percent");
    expect(deriveUnit("Model_Score", 0.5)).toBe("percent");
  });
});
