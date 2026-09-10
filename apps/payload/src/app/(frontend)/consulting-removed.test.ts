import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// This file lives at src/app/(frontend)/; three levels up is the payload app root.
const PAYLOAD_APP = resolve(import.meta.dirname, "..", "..", "..");
const SRC = resolve(PAYLOAD_APP, "src");
const FRONTEND = resolve(SRC, "app", "(frontend)");

// The retired surface's sentinels, assembled from fragments so the literal
// strings never appear in this file — the removal is also enforced by a plain
// `grep` over the whole src tree (tests included), and a test that spells the
// strings out would trip that same grep.
const SLUG = "consulting";
const RETIRED_ROUTE = "/" + SLUG; //                       the retired route path
const APEX_HOST = ["protolabs", SLUG].join("."); //        the apex host
const SUB_HOST = [SLUG, "protolabs", "studio"].join("."); // the studio subdomain host

function read(rel: string): string {
  return readFileSync(resolve(PAYLOAD_APP, rel), "utf-8");
}

/**
 * Every .ts/.tsx file under src, excluding test files (which legitimately
 * reference the removed surface) and build output. Used to assert the
 * consulting surface leaves no trace in production source.
 */
function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...sourceFiles(full));
    } else if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// The consulting surface (route + dedicated hostnames) is fully removed.
// ---------------------------------------------------------------------------

describe("consulting surface removed from the Payload app", () => {
  it("has no route directory for the retired surface", () => {
    expect(existsSync(resolve(FRONTEND, SLUG))).toBe(false);
  });

  it("has no middleware.ts (its only job was the host rewrite)", () => {
    expect(existsSync(resolve(SRC, "middleware.ts"))).toBe(false);
  });

  it("no production source references the retired hostnames", () => {
    const offenders = sourceFiles(SRC).filter((f) => {
      const s = readFileSync(f, "utf-8");
      return s.includes(APEX_HOST) || s.includes(SUB_HOST);
    });
    expect(offenders).toEqual([]);
  });

  it("no production source links to the retired route", () => {
    const offenders = sourceFiles(SRC).filter((f) =>
      readFileSync(f, "utf-8").includes(RETIRED_ROUTE),
    );
    expect(offenders).toEqual([]);
  });

  it("sitemap no longer emits the retired URL", () => {
    expect(read("src/app/(frontend)/sitemap.ts")).not.toContain(RETIRED_ROUTE);
  });

  it("structured-data drops the ProfessionalService builder", () => {
    expect(read("src/app/(frontend)/_lib/structured-data.ts")).not.toContain(
      SLUG + "ServiceSchema",
    );
  });
});

// ---------------------------------------------------------------------------
// The homepage keeps force-dynamic, but its comment no longer claims a
// middleware host rewrite that has been deleted.
// ---------------------------------------------------------------------------

describe("homepage force-dynamic rationale", () => {
  const source = read("src/app/(frontend)/page.tsx");

  it("still opts out of static prerender", () => {
    expect(source).toContain('export const dynamic = "force-dynamic"');
  });

  it("no longer cites the deleted middleware rewrite", () => {
    expect(source).not.toContain("middleware");
  });
});
