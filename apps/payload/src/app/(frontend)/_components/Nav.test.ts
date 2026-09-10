import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const PAYLOAD_APP = resolve(import.meta.dirname, "..", "..", "..", "..");

function readPayload(filename: string): string {
  return readFileSync(resolve(PAYLOAD_APP, filename), "utf-8");
}

// ---------------------------------------------------------------------------
// Nav.tsx — /lab and the retired consulting route removed from LINKS
// ---------------------------------------------------------------------------

// Assembled from a fragment so the literal route string never appears here — a
// plain `grep` over src (tests included) enforces the same removal.
const CONSULTING_ROUTE = "/" + "consulting";

describe("Nav.tsx — retired routes absent from primary nav", () => {
  const source = readPayload(
    "src/app/(frontend)/_components/Nav.tsx",
  );

  it("does not list /lab in the LINKS array", () => {
    // The LINKS array should never contain a /lab entry.
    // If someone re-adds it, this test fails — catching the regression.
    const linkEntries = source.matchAll(
      /\{\s*href:\s*"(\/[^"]*)"\s*,/g,
    );
    const hrefs = [...linkEntries].map((m) => m[1]);
    expect(hrefs).not.toContain("/lab");
  });

  it("does not list the consulting route in the LINKS array", () => {
    // The consulting surface was removed; the primary nav must not link to it.
    // If someone re-adds it, this test fails — catching the regression.
    const linkEntries = source.matchAll(
      /\{\s*href:\s*"(\/[^"]*)"\s*,/g,
    );
    const hrefs = [...linkEntries].map((m) => m[1]);
    expect(hrefs).not.toContain(CONSULTING_ROUTE);
  });

  it("still lists the expected nav destinations", () => {
    const linkEntries = source.matchAll(
      /\{\s*href:\s*"(\/[^"]*)"\s*,/g,
    );
    const hrefs = new Set([...linkEntries].map((m) => m[1]));
    expect(hrefs).toContain("/work");
    expect(hrefs).toContain("/blog");
    expect(hrefs).toContain("/learn");
  });

  it("still renders the GitHub link (external)", () => {
    expect(source).toContain("github.com/protoLabsAI");
  });
});

// ---------------------------------------------------------------------------
// next.config.ts — /lab → / 302 redirect
// ---------------------------------------------------------------------------

describe("next.config.ts — /lab redirect to home", () => {
  const source = readPayload("next.config.ts");

  it("defines an async redirects() function", () => {
    expect(source).toMatch(/async\s+redirects\s*\(\s*\)/);
  });

  it("redirects /lab to /", () => {
    expect(source).toMatch(/source:\s*"\s*\/lab\s*"/);
    expect(source).toMatch(/destination:\s*"\s*\/\s*"/);
  });

  it("sets permanent: false (302, not 301)", () => {
    // The redirect must be temporary so it can be reverted without
    // browser-cache surprises once the Lab page is rebuilt.
    expect(source).toMatch(/permanent:\s*false/);
  });
});
