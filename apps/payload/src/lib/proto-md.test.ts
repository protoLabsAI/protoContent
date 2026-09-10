import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..", "..", "..", "..");

function readRoot(filename: string): string {
  return readFileSync(resolve(ROOT, filename), "utf-8");
}

describe("PROTO.md — canonical grounding doc", () => {
  it("exists at repo root", () => {
    const content = readRoot("PROTO.md");
    expect(content.length).toBeGreaterThan(0);
  });

  it("contains a stack table", () => {
    const content = readRoot("PROTO.md");
    expect(content).toContain("## Stack");
    expect(content).toContain("| Path | Runtime | Role |");
    expect(content).toContain("apps/payload/");
    expect(content).toContain("apps/mcp-server/");
    expect(content).toContain("legacy/packages/");
    expect(content).toContain("schemas/");
  });

  it("documents build / run / test commands", () => {
    const content = readRoot("PROTO.md");
    expect(content).toContain("## Build / run / test");
    expect(content).toContain("pnpm install");
    expect(content).toContain("pnpm typecheck");
    expect(content).toContain("pnpm -r --if-present test");
  });

  it("identifies `pnpm ci` as the local CI-equivalent and enumerates its four steps", () => {
    const content = readRoot("PROTO.md");
    expect(content).toContain("pnpm ci");
    expect(content).toContain("local CI-equivalent");
    // The four behaviors of the `ci` script, in order.
    expect(content).toContain("pnpm -r typecheck");
    expect(content).toContain("pnpm sync:assets:check");
    expect(content).toContain("pnpm plugin-kit:check");
    expect(content).toContain("pnpm -r --if-present test");
  });

  it("states runtime + package-manager requirements matching package.json", () => {
    const content = readRoot("PROTO.md");
    expect(content).toContain("Node.js 22+");
    // pnpm 10+, pinned at 10.12.1 (engines: pnpm >=10.0.0). Must NOT claim pnpm 9+.
    expect(content).toContain("pnpm 10+");
    expect(content).toContain("pnpm@10.12.1");
    expect(content).not.toContain("pnpm 9+");
  });

  it("architecture inventory includes the active lab schema/spec domain", () => {
    const content = readRoot("PROTO.md");
    expect(content).toMatch(/`lab\/`/);
    expect(content).toContain("benchmark-result");
    expect(content).toContain("experiment");
  });

  it("git flow lists the CI drift checks, not just typecheck + test", () => {
    const content = readRoot("PROTO.md");
    expect(content).toContain("## Git flow");
    expect(content).toContain("ci.yml");
    expect(content).toContain("sync:assets:check");
    expect(content).toContain("plugin-kit:check");
  });

  it("documents conventions", () => {
    const content = readRoot("PROTO.md");
    expect(content).toContain("## Conventions");
    expect(content).toContain("JSON Schema draft-07");
    expect(content).toContain("Snake_case");
    expect(content).toContain("additionalProperties: false");
    expect(content).toContain("One README per significant directory");
  });

  it("contains brand voice rules summary", () => {
    const content = readRoot("PROTO.md");
    expect(content).toContain("## Brand voice (summary)");
    expect(content).toContain("We build systems that build themselves");
    expect(content).toContain("V1. Specific over abstract");
    expect(content).toContain("V2. Verbs over adjectives");
    expect(content).toContain("V7. Mechanics over feelings");
    expect(content).toContain("V9. Assume competence");
  });

  it("contains the 'use real source' rule", () => {
    const content = readRoot("PROTO.md");
    expect(content).toContain("## Use real source — never fabricate");
    expect(content).toContain("Never fabricate a lookalike");
    expect(content).toContain("mcp__studio_brand__voice_context");
  });

  it("documents git flow and CI", () => {
    const content = readRoot("PROTO.md");
    expect(content).toContain("## Git flow");
    expect(content).toContain("branch → push → open PR → CI");
    expect(content).toContain("pnpm typecheck");
  });
});

describe("CLAUDE.md — thin pointer", () => {
  it("is a thin pointer to PROTO.md", () => {
    const content = readRoot("CLAUDE.md");
    expect(content).toContain("[PROTO.md](PROTO.md)");
    expect(content).toContain("Read");
    expect(content).toContain("full agent-instructions file");
  });

  it("does not contain the old full content", () => {
    const content = readRoot("CLAUDE.md");
    // These were all in the original CLAUDE.md — none should remain
    expect(content).not.toContain("## Architecture in one sentence");
    expect(content).not.toContain("## When you generate or edit content");
    expect(content).not.toContain("## Audience");
    expect(content).not.toContain("## Voice — the load-bearing rules");
    expect(content).not.toContain("## Quick commands");
  });
});

describe("AGENTS.md — thin pointer", () => {
  it("exists and is identical to CLAUDE.md pointer", () => {
    const agents = readRoot("AGENTS.md");
    const claude = readRoot("CLAUDE.md");
    expect(agents).toBe(claude);
  });

  it("points to PROTO.md", () => {
    const content = readRoot("AGENTS.md");
    expect(content).toContain("[PROTO.md](PROTO.md)");
    expect(content).toContain("full agent-instructions file");
  });
});
