import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..", "..", "..", "..");

function readRoot(filename: string): string {
  return readFileSync(resolve(ROOT, filename), "utf-8");
}

describe("docs/proposals/chart-components.md — scoping proposal", () => {
  let content: string;

  beforeAll(() => {
    content = readRoot("docs/proposals/chart-components.md");
  });

  it("exists and is non-empty", () => {
    expect(content.length).toBeGreaterThan(0);
  });

  it("has the correct title", () => {
    expect(content).toContain("# Chart");
    expect(content).toContain("Scoping Proposal");
  });

  it("documents context and motivation", () => {
    expect(content).toContain("## Context");
    expect(content).toContain("design system");
    expect(content).toContain("chart");
  });

  it("recommends visx with comparison table", () => {
    expect(content).toContain("## Library recommendation: visx");
    expect(content).toContain("visx");
    expect(content).toContain("Recharts");
    expect(content).toContain("Nivo");
  });

  it("covers component inventory with tiers", () => {
    expect(content).toContain("## Component inventory");
    expect(content).toContain("Tier 1");
    expect(content).toContain("LineChart");
    expect(content).toContain("BarChart");
    expect(content).toContain("Tier 2");
    expect(content).toContain("Tier 3");
  });

  it("includes API sketches in JSX", () => {
    expect(content).toContain("## API sketches");
    expect(content).toContain("```tsx");
    expect(content).toContain("@protolabsai/ui/charts");
  });

  it("documents package structure", () => {
    expect(content).toContain("## Package structure");
    expect(content).toContain("charts.tsx");
    expect(content).toContain("charts/");
  });

  it("documents theming approach with design tokens", () => {
    expect(content).toContain("## Theming approach");
    expect(content).toContain("--pl-");
  });

  it("includes Storybook plan", () => {
    expect(content).toContain("## Storybook plan");
    expect(content).toContain("Storybook");
  });

  it("documents implementation order in phases", () => {
    expect(content).toContain("## Implementation order");
    expect(content).toContain("Phase 1");
    expect(content).toContain("Phase 2");
  });

  it("lists tradeoffs with rationale", () => {
    expect(content).toContain("## Tradeoffs");
  });

  it("includes open questions", () => {
    expect(content).toContain("## Open questions");
  });

  it("has status metadata", () => {
    expect(content).toContain("**Status:** Proposed");
  });
});
