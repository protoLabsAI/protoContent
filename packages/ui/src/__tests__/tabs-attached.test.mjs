// Render tests for Tabs' `attached` prop (protoContent#523 part 1) — the fused
// tabbed-surface layout (AppShell tabbed column). Same harness as count.test.mjs:
// esbuild-compile src/navigation.tsx (packages external → the suite shares one React
// instance), then render to a static string. Tabs is pure, so renderToStaticMarkup
// is enough — no happy-dom needed.
//
// What these pin:
//  - `attached` adds .pl-tabs--attached to the strip root (non-responsive)
//  - omitting `attached` leaves the strip markup unchanged (no --attached modifier)
//  - responsive + attached puts .pl-tabs--attached on the .pl-tabs-wrap root — NOT
//    on the inner strip, so the `.pl-tabs--attached + *` sibling rule targets the
//    following panel, never the wrap's own <select>
//  - responsive without `attached` keeps the wrap markup unchanged

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/tabs-attached.navigation.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../navigation.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const { Tabs } = await import(outfile);

const h = React.createElement;
const items = [
  { id: "overview", label: "Overview" },
  { id: "activity", label: "Activity" },
];
const html = (props) =>
  renderToStaticMarkup(h(Tabs, { active: "overview", onSelect: () => {}, items, ...props }));

// The opening tag of the outermost element — where the root class lands.
const rootTag = (markup) => markup.slice(0, markup.indexOf(">") + 1);

describe("Tabs attached", () => {
  it("adds .pl-tabs--attached to the strip root when attached", () => {
    const out = html({ attached: true });
    assert.match(rootTag(out), /class="[^"]*\bpl-tabs\b[^"]*\bpl-tabs--attached\b[^"]*"/,
      "the .pl-tabs strip root should carry pl-tabs--attached");
  });

  it("omitting attached leaves the strip markup unchanged (no --attached modifier)", () => {
    const off = html({});
    assert.ok(!off.includes("pl-tabs--attached"), "no --attached modifier when the prop is omitted");
    // The bare strip is exactly the class-only root it has always been.
    assert.match(rootTag(off), /^<div class="pl-tabs" role="tablist"/);
  });

  it("responsive + attached puts .pl-tabs--attached on the wrap, not the inner strip", () => {
    const out = html({ attached: true, responsive: true });
    // Root is the .pl-tabs-wrap and it carries the fused-surface class...
    assert.match(rootTag(out), /class="[^"]*\bpl-tabs-wrap--responsive\b[^"]*\bpl-tabs--attached\b[^"]*"/,
      "the .pl-tabs-wrap root should carry pl-tabs--attached when responsive");
    // ...and the inner strip does NOT (else `.pl-tabs--attached + *` would target the
    // wrap's own <select> instead of the following panel).
    assert.match(out, /<div class="pl-tabs" role="tablist"/,
      "the inner strip must stay a plain .pl-tabs (no --attached) inside the wrap");
  });

  it("responsive without attached leaves the wrap markup unchanged", () => {
    const out = html({ responsive: true });
    assert.ok(!out.includes("pl-tabs--attached"), "no --attached modifier when the prop is omitted");
    assert.match(rootTag(out), /^<div class="pl-tabs-wrap pl-tabs-wrap--responsive">/);
  });
});
