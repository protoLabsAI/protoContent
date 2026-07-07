import { describe, expect, it } from "vitest";
import { deriveSlug, deriveName, parseValue, deriveUnit } from "./feed";

// ---------------------------------------------------------------------------
// deriveSlug
// ---------------------------------------------------------------------------

describe("deriveSlug", () => {
  it("derives slug from a full model identifier (no quant)", () => {
    expect(deriveSlug("deepreinforce-ai/Ornith-1.0-9B")).toBe("ornith-1-0-9b");
  });

  it("appends quant short-label when quant is provided", () => {
    expect(deriveSlug("InternScience/Agents-A1", "nvfp4-w4a4-calibrated")).toBe(
      "agents-a1-nvfp4",
    );
    expect(deriveSlug("InternScience/Agents-A1", "gguf-mixed")).toBe(
      "agents-a1-gguf",
    );
  });

  it("handles model strings without a slash", () => {
    expect(deriveSlug("simple-model")).toBe("simple-model");
  });

  it("replaces non-alphanumeric chars with hyphens and lowercases", () => {
    expect(deriveSlug("org/Model_Name.V2")).toBe("model-name-v2");
  });

  it("collapses consecutive hyphens", () => {
    expect(deriveSlug("org/Model--Name")).toBe("model-name");
  });

  it("trims leading and trailing hyphens from replacement", () => {
    expect(deriveSlug("org/--Model--")).toBe("model");
  });

  it("strips non-alphanumeric chars from the quant short-label", () => {
    // First segment (split by "-") is "nvfp4_w4a4"; non-alnum stripped → "nvfp4w4a4"
    expect(deriveSlug("org/Model", "nvfp4_w4a4-calibrated")).toBe(
      "model-nvfp4w4a4",
    );
  });

  it("returns base when quant first segment yields empty suffix", () => {
    // "-abc".split("-")[0] === "" → quantSuffix === "" → returns base
    expect(deriveSlug("a/b", "-abc")).toBe("b");
  });

  it("returns base when quant is an empty string", () => {
    expect(deriveSlug("a/b", "")).toBe("b");
  });
});

// ---------------------------------------------------------------------------
// deriveName
// ---------------------------------------------------------------------------

describe("deriveName", () => {
  it("derives a display-friendly name with quant", () => {
    expect(
      deriveName("deepreinforce-ai/Ornith-1.0-9B", "nvfp4-w4a4-calibrated"),
    ).toBe("Ornith 9B NVFP4");
  });

  it("derives a display-friendly name without quant", () => {
    expect(deriveName("org/Model-Name")).toBe("Model Name");
  });

  it("drops version-like segments (e.g. 1.0, 2.5)", () => {
    expect(deriveName("org/Model-1.0-2.5-XL")).toBe("Model XL");
  });

  it("handles model strings without a slash", () => {
    expect(deriveName("mymodel")).toBe("Mymodel");
  });

  it("returns empty string when every segment is a version", () => {
    expect(deriveName("org/1.0-2.5")).toBe("");
  });

  it("uppercases the quant first segment", () => {
    expect(deriveName("org/Model", "gguf-mixed")).toBe("Model GGUF");
  });

  it("handles quant with special chars in first segment", () => {
    expect(deriveName("org/Model", "nvfp4-w4a4")).toBe("Model NVFP4");
  });
});

// ---------------------------------------------------------------------------
// parseValue
// ---------------------------------------------------------------------------

describe("parseValue", () => {
  it("returns the number when given a finite number", () => {
    expect(parseValue(42)).toBe(42);
    expect(parseValue(0)).toBe(0);
    expect(parseValue(-5)).toBe(-5);
    expect(parseValue(3.14)).toBe(3.14);
  });

  it("returns null for Infinity", () => {
    expect(parseValue(Infinity)).toBeNull();
  });

  it("returns null for NaN", () => {
    expect(parseValue(NaN)).toBeNull();
  });

  it("parses numeric strings", () => {
    expect(parseValue("42")).toBe(42);
    expect(parseValue("3.14")).toBe(3.14);
    expect(parseValue("0")).toBe(0);
    expect(parseValue("-10")).toBe(-10);
  });

  it("returns null for non-numeric strings", () => {
    expect(parseValue("abc")).toBeNull();
    expect(parseValue("n/a")).toBeNull();
  });

  it("returns 0 for an empty string (Number('') === 0)", () => {
    expect(parseValue("")).toBe(0);
  });

  it("returns null for string 'Infinity'", () => {
    expect(parseValue("Infinity")).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// deriveUnit
// ---------------------------------------------------------------------------

describe("deriveUnit", () => {
  it("returns percent for pass_rate at any value", () => {
    expect(deriveUnit("pass_rate", 0.95)).toBe("percent");
    expect(deriveUnit("pass_rate", 1.0)).toBe("percent");
    expect(deriveUnit("pass_rate", 0)).toBe("percent");
    expect(deriveUnit("pass_rate", 100)).toBe("percent");
  });

  it("returns percent for score metrics when value is in [0, 1]", () => {
    expect(deriveUnit("some_score", 0.5)).toBe("percent");
    expect(deriveUnit("some_score", 1)).toBe("percent");
    expect(deriveUnit("some_score", 0)).toBe("percent");
  });

  it("matches score case-insensitively", () => {
    expect(deriveUnit("SCORE", 0.7)).toBe("percent");
    expect(deriveUnit("F1_Score", 0.88)).toBe("percent");
  });

  it("returns null for score metrics when value is outside [0, 1]", () => {
    expect(deriveUnit("some_score", 1.5)).toBeNull();
    expect(deriveUnit("some_score", -0.5)).toBeNull();
  });

  it("returns null for metrics without score or pass_rate", () => {
    expect(deriveUnit("throughput", 100)).toBeNull();
    expect(deriveUnit("accuracy", 0.95)).toBeNull();
    expect(deriveUnit("latency_ms", 50)).toBeNull();
  });
});
