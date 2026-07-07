import { describe, expect, it } from "vitest";
import { deriveName, deriveSlug, deriveUnit, parseValue } from "./feed";

describe("deriveSlug", () => {
  it("extracts last path segment and lowercases", () => {
    expect(deriveSlug("deepreinforce-ai/Ornith-1.0-9B")).toBe(
      "ornith-1-0-9b",
    );
  });

  it("handles model with no slash", () => {
    expect(deriveSlug("Ornith")).toBe("ornith");
  });

  it("replaces non-alphanumeric characters with hyphens", () => {
    expect(deriveSlug("foo/bar.baz_qux")).toBe("foo-bar-baz-qux");
  });

  it("collapses consecutive hyphens", () => {
    expect(deriveSlug("foo//bar")).toBe("foo-bar");
  });

  it("strips leading and trailing hyphens", () => {
    expect(deriveSlug("/foo/bar/")).toBe("foo-bar");
  });

  it("appends quant suffix from first hyphen-delimited segment", () => {
    expect(deriveSlug("InternScience/Agents-A1", "nvfp4-w4a4-calibrated")).toBe(
      "agents-a1-nvfp4",
    );
  });

  it("appends quant suffix when quant has no hyphens", () => {
    expect(deriveSlug("foo/Bar", "quant")).toBe("bar-quant");
  });

  it("strips non-alphanumeric from quant suffix", () => {
    expect(deriveSlug("foo/Bar", "quant!@#")).toBe("bar-quant");
  });

  it("returns base when quant is empty string", () => {
    expect(deriveSlug("foo/Bar", "")).toBe("bar");
  });

  it("returns base when quant is undefined", () => {
    expect(deriveSlug("foo/Bar")).toBe("bar");
  });

  it("handles quant suffix that is purely non-alphanumeric", () => {
    expect(deriveSlug("foo/Bar", "!@#")).toBe("bar");
  });

  it("handles version-like segments in model name", () => {
    expect(deriveSlug("Org/Model-2.0-release")).toBe("model-2-0-release");
  });
});

describe("deriveName", () => {
  it("capitalises each hyphen-separated word", () => {
    expect(deriveName("deepreinforce-ai/Ornith-1.0-9B")).toBe(
      "Ornith 1 0 9b",
    );
  });

  it("strips version-like segments (e.g. '1.0')", () => {
    expect(deriveName("deepreinforce-ai/Ornith-1.0-9B")).toBe(
      "Ornith 1 0 9b",
    );
  });

  it("appends quant label as uppercase first segment", () => {
    expect(deriveName("Org/Model", "nvfp4-w4a4-calibrated")).toBe(
      "Model NVFP4",
    );
  });

  it("handles model with no slash", () => {
    expect(deriveName("SimpleModel")).toBe("Simplemodel");
  });

  it("handles empty quant", () => {
    expect(deriveName("Org/Model", "")).toBe("Model");
  });

  it("handles undefined quant", () => {
    expect(deriveName("Org/Model")).toBe("Model");
  });

  it("capitalises quant label even when first segment is numeric", () => {
    expect(deriveName("Org/Model", "4bit")).toBe("Model 4BIT");
  });
});

describe("parseValue", () => {
  it("returns a number when given a number", () => {
    expect(parseValue(42)).toBe(42);
    expect(parseValue(3.14)).toBe(3.14);
  });

  it("returns null for non-finite numbers", () => {
    expect(parseValue(Number.POSITIVE_INFINITY)).toBeNull();
    expect(parseValue(Number.NaN)).toBeNull();
  });

  it("parses a numeric string", () => {
    expect(parseValue("42")).toBe(42);
    expect(parseValue("3.14")).toBe(3.14);
  });

  it("parses a percent string (e.g. '12.5%')", () => {
    expect(parseValue("12.5%")).toBeNull();
  });

  it("returns null for non-numeric strings", () => {
    expect(parseValue("hello")).toBeNull();
    expect(parseValue("")).toBeNull();
  });

  it("parses negative numbers", () => {
    expect(parseValue(-5)).toBe(-5);
    expect(parseValue("-3.14")).toBe(-3.14);
  });
});

describe("deriveUnit", () => {
  it("returns 'percent' for pass_rate metric", () => {
    expect(deriveUnit("pass_rate", 0.85)).toBe("percent");
  });

  it("returns 'percent' for score metrics with value in [0,1]", () => {
    expect(deriveUnit("accuracy_score", 0.92)).toBe("percent");
    expect(deriveUnit("eval_score", 0)).toBe("percent");
    expect(deriveUnit("eval_score", 1)).toBe("percent");
  });

  it("returns null when score value is out of [0,1] range", () => {
    expect(deriveUnit("accuracy_score", 1.5)).toBeNull();
    expect(deriveUnit("accuracy_score", -0.1)).toBeNull();
  });

  it("returns null for unknown metrics", () => {
    expect(deriveUnit("latency_ms", 100)).toBeNull();
    expect(deriveUnit("throughput", 50)).toBeNull();
  });

  it("is case-insensitive for 'score' substring", () => {
    expect(deriveUnit("ACCURACY_SCORE", 0.5)).toBe("percent");
  });

  it("ignores value range for non-score metrics", () => {
    expect(deriveUnit("latency_ms", 0.5)).toBeNull();
  });
});
