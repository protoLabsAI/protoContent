import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("Nav.tsx", () => {
  const navPath = join(__dirname, "Nav.tsx");
  const source = readFileSync(navPath, "utf-8");

  it("does not include /lab in the LINKS array", () => {
    const linkEntries = source.matchAll(/\{\s*href:\s*"([^"]*)"\s*,/g);
    const hrefs = [...linkEntries].map((m) => m[1]);
    expect(hrefs).not.toContain("/lab");
  });

  it("includes the expected navigation links", () => {
    const linkEntries = source.matchAll(/\{\s*href:\s*"([^"]*)"\s*,/g);
    const hrefs = new Set([...linkEntries].map((m) => m[1]));
    expect(hrefs).toContain("/work");
    expect(hrefs).toContain("/blog");
    expect(hrefs).toContain("/learn");
    expect(hrefs).toContain("/consulting");
  });

  it("includes the GitHub link (external)", () => {
    expect(source).toContain("github.com/protoLabsAI");
  });
});
