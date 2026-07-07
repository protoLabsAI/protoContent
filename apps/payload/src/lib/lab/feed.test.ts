import { describe, expect, it } from "vitest";

import {
  deriveName,
  deriveSlug,
  deriveUnit,
  parseValue,
} from "./feed";

// ---------------------------------------------------------------------------
// deriveSlug
// ---------------------------------------------------------------------------

describe("deriveSlug", () => {
  it("extracts the last path segment", () => {
    expect(deriveSlug("deepreinforce-ai/Ornith-1.0-9B")).toBe(
      "ornith-1-0-9b",
    );
    expect(deriveSlug("InternScience/Agents-A1")).toBe("agents-a1");
  });

  it("lowercases the slug", () => {
    expect(deriveSlug("Foo/Bar-Baz")).toBe("bar-baz");
    expect(deriveSlug("UPPERCASE/Model")).toBe("uppercase-model");
  });

  it("hyphenates non-alphanumeric characters", () => {
    expect(deriveSlug("Model Name")).toBe("model-name");
    expect(deriveSlug("Model Name With Spaces")).toBe(
      "model-name-with-spaces",
    );
    expect(deriveSlug("Foo.Bar_Baz")).toBe("foo-bar-baz");
  });

  it("collapses consecutive hyphens", () => {
    expect(deriveSlug("Foo--Bar")).toBe("foo-bar");
    expect(deriveSlug("Foo---Bar")).toBe("foo-bar");
  });

  it("strips leading and trailing hyphens", () => {
    expect(deriveSlug("-Foo-")).toBe("foo");
    expect(deriveSlug("Foo-")).toBe("foo");
    expect(deriveSlug("-Foo")).toBe("foo");
  });

  it("appends quant suffix when quant is present", () => {
    expect(
      deriveSlug("InternScience/Agents-A1", "nvfp4-w4a4-calibrated"),
    ).toBe("agents-a1-nvfp4");
    expect(deriveSlug("InternScience/Agents-A1", "gguf-mixed")).toBe(
      "agents-a1-gguf",
    );
  });

  it("uses only the first hyphen-separated segment of the quant", () => {
    expect(
      deriveSlug("Foo/Bar", "abc-def-ghi"),
    ).toBe("bar-abc");
  });

  it("returns base slug when quant is empty string", () => {
    expect(deriveSlug("Foo/Bar", "")).toBe("bar");
  });

  it("handles model with no slash", () => {
    expect(deriveSlug("StandaloneModel")).toBe("standalonemodel");
  });
});

// ---------------------------------------------------------------------------
// deriveName
// ---------------------------------------------------------------------------

describe("deriveName", () => {
  it("capitalises each word in the last path segment", () => {
    expect(deriveName("deepreinforce-ai/Ornith-1.0-9B")).toBe(
      "Ornith 9B",
    );
  });

  it("drops version-like segments (e.g. '1.0')", () => {
    expect(deriveName("deepreinforce-ai/Ornith-1.0-9B")).toBe(
      "Ornith 9B",
    );
    expect(deriveName("Foo/Model-2.5-Extra")).toBe("Model Extra");
  });

  it("appends quant short-label when quant is present", () => {
    expect(
      deriveName("InternScience/Agents-A1", "nvfp4-w4a4-calibrated"),
    ).toBe("Agents-A1 NVFP4");
    expect(
      deriveName("InternScience/Agents-A1", "gguf-mixed"),
    ).toBe("Agents-A1 GGUF");
  });

  it("handles model with no slash", () => {
    expect(deriveName("StandaloneModel")).toBe("Standalonemodel");
  });

  it("handles model with no quant", () => {
    expect(deriveName("Foo/Bar-Baz")).toBe("Bar Baz");
  });
});

// ---------------------------------------------------------------------------
// parseValue
// ---------------------------------------------------------------------------

describe("parseValue", () => {
  it("returns finite numbers as-is", () => {
    expect(parseValue(42)).toBe(42);
    expect(parseValue(3.14)).toBe(3.14);
    expect(parseValue(0)).toBe(0);
    expect(parseValue(-1.5)).toBe(-1.5);
  });

  it("returns null for Infinity", () => {
    expect(parseValue(Infinity)).toBeNull();
    expect(parseValue(-Infinity)).toBeNull();
  });

  it("returns null for NaN", () => {
    expect(parseValue(NaN)).toBeNull();
  });

  it("parses numeric strings", () => {
    expect(parseValue("42")).toBe(42);
    expect(parseValue("3.14")).toBe(3.14);
    expect(parseValue("-1.5")).toBe(-1.5);
    expect(parseValue("0")).toBe(0);
  });

  it("parses percent strings as numbers", () => {
    expect(parseValue("12.5%")).toBe(12.5);
    expect(parseValue("100%")).toBe(100);
  });

  it("returns null for non-numeric strings", () => {
    expect(parseValue("hello")).toBeNull();
    expect(parseValue("")).toBeNull();
    expect(parseValue("abc123")).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// deriveUnit
// ---------------------------------------------------------------------------

describe("deriveUnit", () => {
  it("returns 'percent' for pass_rate metric", () => {
    expect(deriveUnit("pass_rate", 0.85)).toBe("percent");
    expect(deriveUnit("pass_rate", 100)).toBe("percent");
  });

  it("returns 'percent' for score metrics with value in [0, 1]", () => {
    expect(deriveUnit("accuracy_score", 0.92)).toBe("percent");
    expect(deriveUnit("f1_score", 0.75)).toBe("percent");
    expect(deriveUnit("score", 0)).toBe("percent");
    expect(deriveUnit("score", 1)).toBe("percent");
  });

  it("returns null for score metrics with value outside [0, 1]", () => {
    expect(deriveUnit("accuracy_score", 1.5)).toBeNull();
    expect(deriveUnit("accuracy_score", -0.1)).toBeNull();
  });

  it("returns null for non-score, non-pass_rate metrics", () => {
    expect(deriveUnit("throughput", 42)).toBeNull();
    expect(deriveUnit("latency_ms", 100)).toBeNull();
    expect(deriveUnit("cost", 0.5)).toBeNull();
  });

  it("is case-insensitive for metric name matching", () => {
    expect(deriveUnit("PASS_RATE", 0.5)).toBe("percent");
    expect(deriveUnit("ACCURACY_SCORE", 0.5)).toBe("percent");
  });
});
