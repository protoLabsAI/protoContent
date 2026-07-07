import { describe, expect, it } from "vitest";

import { deriveSlug, deriveName, parseValue, deriveUnit } from "./feed";

// ---------------------------------------------------------------------------
// deriveSlug
// ---------------------------------------------------------------------------

describe("deriveSlug", () => {
  describe("last path segment extraction", () => {
    it("uses the last / segment when a namespace is present", () => {
      expect(deriveSlug("deepreinforce-ai/Ornith-1.0-9B")).toBe("ornith-1-0-9b");
    });

    it("uses the full string when no / is present", () => {
      expect(deriveSlug("Ornith-1.0-9B")).toBe("ornith-1-0-9b");
    });

    it("handles multiple slashes", () => {
      expect(deriveSlug("a/b/c/MyModel-v2")).toBe("mymodel-v2");
    });

    it("returns empty string for a bare namespace", () => {
      expect(deriveSlug("org/")).toBe("");
    });
  });

  describe("lowercasing", () => {
    it("lowercases uppercase letters", () => {
      expect(deriveSlug("Org/MYMODEL")).toBe("mymodel");
    });

    it("preserves already-lowercase input", () => {
      expect(deriveSlug("org/already-lower")).toBe("already-lower");
    });
  });

  describe("hyphenation of spaces and special characters", () => {
    it("replaces spaces with hyphens", () => {
      expect(deriveSlug("My Model")).toBe("my-model");
    });

    it("replaces underscores with hyphens", () => {
      expect(deriveSlug("my_model")).toBe("my-model");
    });

    it("collapses consecutive non-alphanumeric characters into a single hyphen", () => {
      expect(deriveSlug("My  Model")).toBe("my-model");
    });

    it("strips leading and trailing hyphens", () => {
      expect(deriveSlug("-My-Model-")).toBe("my-model");
    });

    it("strips dots that are not version-like", () => {
      expect(deriveSlug("org/v1.0.0")).toBe("v1-0-0");
    });
  });

  describe("quant suffix appending", () => {
    it("appends quant short-label when quant is provided", () => {
      expect(deriveSlug("InternScience/Agents-A1", "nvfp4-w4a4-calibrated")).toBe(
        "agents-a1-nvfp4",
      );
    });

    it("appends quant short-label for gguf", () => {
      expect(deriveSlug("InternScience/Agents-A1", "gguf-mixed")).toBe(
        "agents-a1-gguf",
      );
    });

    it("does not append quant suffix when quant is omitted", () => {
      expect(deriveSlug("InternScience/Agents-A1")).toBe("agents-a1");
    });

    it("strips non-alphanumeric from quant short-label", () => {
      expect(deriveSlug("Org/Model", "w4a4-calibrated!")).toBe("model-w4a4");
    });

    it("does not append quant suffix when quant short-label is empty after stripping", () => {
      expect(deriveSlug("Org/Model", "!@#$")).toBe("model");
    });
  });

  describe("edge cases", () => {
    it("handles empty string", () => {
      expect(deriveSlug("")).toBe("");
    });

    it("handles quant with no base model slug", () => {
      expect(deriveSlug("", "nvfp4")).toBe("nvfp4");
    });
  });
});

// ---------------------------------------------------------------------------
// deriveName
// ---------------------------------------------------------------------------

describe("deriveName", () => {
  describe("basic name derivation", () => {
    it("capitalizes each word from the last / segment", () => {
      expect(deriveName("deepreinforce-ai/Ornith-1.0-9B")).toBe("Ornith 9B");
    });

    it("handles no namespace", () => {
      expect(deriveName("MyModel-v2")).toBe("MyModel V2");
    });

    it("drops version-like segments (e.g. '1.0')", () => {
      expect(deriveName("Org/Model-1.0-v2")).toBe("Model V2");
    });

    it("preserves non-version numeric segments", () => {
      expect(deriveName("Org/Model-9B")).toBe("Model 9B");
    });
  });

  describe("quant label", () => {
    it("appends quant short-label uppercased when quant is provided", () => {
      expect(deriveName("Org/Model", "nvfp4-w4a4")).toBe("Model NVFP4");
    });

    it("does not append quant label when quant is omitted", () => {
      expect(deriveName("Org/Model")).toBe("Model");
    });

    it("uses only the first segment of the quant", () => {
      expect(deriveName("Org/Model", "w4a4-calibrated-extra")).toBe(
        "Model W4A4",
      );
    });
  });

  describe("edge cases", () => {
    it("handles empty string", () => {
      expect(deriveName("")).toBe("");
    });

    it("handles single word", () => {
      expect(deriveName("Model")).toBe("Model");
    });
  });
});

// ---------------------------------------------------------------------------
// parseValue
// ---------------------------------------------------------------------------

describe("parseValue", () => {
  describe("numeric parse", () => {
    it("returns the number as-is when given a finite number", () => {
      expect(parseValue(42)).toBe(42);
    });

    it("returns the number as-is when given a float", () => {
      expect(parseValue(3.14)).toBe(3.14);
    });

    it("returns 0 for zero", () => {
      expect(parseValue(0)).toBe(0);
    });

    it("returns negative numbers", () => {
      expect(parseValue(-5)).toBe(-5);
    });
  });

  describe("string parse", () => {
    it("parses a numeric string", () => {
      expect(parseValue("42")).toBe(42);
    });

    it("parses a float string", () => {
      expect(parseValue("3.14")).toBeCloseTo(3.14);
    });

    it("parses a percent string by stripping the %", () => {
      expect(parseValue("12.5%")).toBeCloseTo(12.5);
    });

    it("parses a string with whitespace", () => {
      expect(parseValue(" 42 ")).toBe(42);
    });
  });

  describe("invalid / empty returns null", () => {
    it("returns null for NaN", () => {
      expect(parseValue(NaN)).toBeNull();
    });

    it("returns null for Infinity", () => {
      expect(parseValue(Infinity)).toBeNull();
    });

    it("returns null for -Infinity", () => {
      expect(parseValue(-Infinity)).toBeNull();
    });

    it("returns null for an empty string", () => {
      expect(parseValue("")).toBeNull();
    });

    it("returns null for a non-numeric string", () => {
      expect(parseValue("hello")).toBeNull();
    });

    it("returns null for a percent string with non-numeric content", () => {
      expect(parseValue("abc%")).toBeNull();
    });
  });
});

// ---------------------------------------------------------------------------
// deriveUnit
// ---------------------------------------------------------------------------

describe("deriveUnit", () => {
  describe("pass_rate metric", () => {
    it('returns "percent" for pass_rate', () => {
      expect(deriveUnit("pass_rate", 0.85)).toBe("percent");
    });

    it("returns 'percent' regardless of value for pass_rate", () => {
      expect(deriveUnit("pass_rate", 100)).toBe("percent");
      expect(deriveUnit("pass_rate", -1)).toBe("percent");
    });
  });

  describe("score metric with 0-1 range", () => {
    it('returns "percent" when metric includes "score" and value is in [0,1]', () => {
      expect(deriveUnit("f1_score", 0.5)).toBe("percent");
    });

    it("returns null when value is outside [0,1] even if metric includes 'score'", () => {
      expect(deriveUnit("f1_score", 1.5)).toBeNull();
      expect(deriveUnit("f1_score", -0.1)).toBeNull();
    });

    it("returns null when metric does not include 'score'", () => {
      expect(deriveUnit("accuracy", 0.5)).toBeNull();
    });
  });

  describe("default case", () => {
    it("returns null for unknown metrics", () => {
      expect(deriveUnit("throughput", 42)).toBeNull();
    });

    it("returns null for empty string metric", () => {
      expect(deriveUnit("", 0.5)).toBeNull();
    });
  });
});
