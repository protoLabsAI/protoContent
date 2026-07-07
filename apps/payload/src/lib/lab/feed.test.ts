import { describe, expect, it } from "vitest";

import { deriveName, deriveSlug, deriveUnit, parseValue } from "./feed";

// ---------------------------------------------------------------------------
// deriveSlug
// ---------------------------------------------------------------------------

describe("deriveSlug", () => {
  it("extracts the last path segment and lowercases", () => {
    expect(deriveSlug("deepreinforce-ai/Ornith-1.0-9B")).toBe("ornith-1-0-9b");
  });

  it("lowercases and replaces non-alphanumeric with hyphens", () => {
    expect(deriveSlug("Foo.Bar_Baz")).toBe("foo-bar-baz");
  });

  it("collapses consecutive hyphens", () => {
    expect(deriveSlug("a--b---c")).toBe("a-b-c");
  });

  it("strips leading/trailing hyphens", () => {
    expect(deriveSlug("-foo-")).toBe("foo");
  });

  it("appends quant suffix from the first segment", () => {
    expect(deriveSlug("InternScience/Agents-A1", "nvfp4-w4a4-calibrated")).toBe(
      "agents-a1-nvfp4",
    );
  });

  it("appends 'gguf' for a gguf quant", () => {
    expect(deriveSlug("InternScience/Agents-A1", "gguf-mixed")).toBe(
      "agents-a1-gguf",
    );
  });

  it("returns base slug when no quant is provided", () => {
    expect(deriveSlug("meta-llama/Llama-3.1-8B")).toBe("llama-3-1-8b");
  });

  it("handles quant with only non-alphanumeric characters (no suffix)", () => {
    expect(deriveSlug("Foo/Bar", "...")).toBe("bar");
  });

  it("handles model with no slash", () => {
    expect(deriveSlug("Ornith")).toBe("ornith");
  });
});

// ---------------------------------------------------------------------------
// deriveName
// ---------------------------------------------------------------------------

describe("deriveName", () => {
  it("capitalises each word from the last segment", () => {
    expect(deriveName("deepreinforce-ai/Ornith-1.0-9B")).toBe("Ornith 9B");
  });

  it("drops version-like segments (e.g. '1.0')", () => {
    expect(deriveName("Foo/Bar-1.0-Baz")).toBe("Bar Baz");
  });

  it("appends the quant short-label when provided", () => {
    expect(deriveName("Foo/Bar", "nvfp4-w4a4-calibrated")).toBe(
      "Bar NVFP4",
    );
  });

  it("returns just the name when no quant", () => {
    expect(deriveName("Foo/Bar-Baz")).toBe("Bar Baz");
  });
});

// ---------------------------------------------------------------------------
// parseValue
// ---------------------------------------------------------------------------

describe("parseValue", () => {
  it("returns a finite number unchanged", () => {
    expect(parseValue(42)).toBe(42);
  });

  it("parses a numeric string", () => {
    expect(parseValue("3.14")).toBe(3.14);
  });

  it("parses integer strings", () => {
    expect(parseValue("100")).toBe(100);
  });

  it("returns null for non-numeric strings", () => {
    expect(parseValue("abc")).toBeNull();
  });

  it("returns null for empty strings", () => {
    expect(parseValue("")).toBeNull();
  });

  it("returns null for Infinity", () => {
    expect(parseValue(Number.POSITIVE_INFINITY)).toBeNull();
  });

  it("returns null for NaN", () => {
    expect(parseValue(Number.NaN)).toBeNull();
  });

  it("returns the number for finite floats", () => {
    expect(parseValue(0.5)).toBe(0.5);
  });
});

// ---------------------------------------------------------------------------
// deriveUnit
// ---------------------------------------------------------------------------

describe("deriveUnit", () => {
  it("returns 'percent' for pass_rate", () => {
    expect(deriveUnit("pass_rate", 85)).toBe("percent");
  });

  it("returns 'percent' for score metrics in [0, 1]", () => {
    expect(deriveUnit("accuracy_score", 0.92)).toBe("percent");
  });

  it("returns null for non-percent metrics", () => {
    expect(deriveUnit("latency_ms", 12)).toBeNull();
  });

  it("returns null when value is out of [0, 1] range for score", () => {
    expect(deriveUnit("accuracy_score", 1.5)).toBeNull();
  });

  it("returns null when value is negative for score", () => {
    expect(deriveUnit("accuracy_score", -0.1)).toBeNull();
  });
});
