// Behavioural test for MobileNav's `moreTab` prop (packages/ui/src/app-shell.tsx).
// Same harness as chip.test.mjs: node --test can't parse TSX, so esbuild bundles
// src/app-shell.tsx (packages external → the suite shares one React instance) and
// renderToStaticMarkup renders it to a static string. Drawer portals to <body> only
// when `document` exists; under a plain node render it is absent, so the overflow
// sheet resolves to null and the assertions focus on the bottom bar's tabs.
//
// What this pins (acceptance r1):
//  - default (prop omitted) renders the built-in "All surfaces" (More) tab
//  - `moreTab={false}` renders NO "All surfaces" tab, and drops nothing else
//  - the default output is IDENTICAL to `moreTab={true}` (default is true / today)

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/app-shell.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../app-shell.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const { MobileNav } = await import(outfile);

const h = React.createElement;
const svg = () => h("svg", null);
const ITEMS = [
  { id: "chat", label: "Chat", icon: svg() },
  { id: "activity", label: "Activity", icon: svg() },
  { id: "flows", label: "Flows", icon: svg() },
];
const html = (props) =>
  renderToStaticMarkup(
    h(MobileNav, {
      items: ITEMS,
      activeId: "chat",
      onSelect: () => {},
      quickBarIds: ["chat", "activity", "flows"],
      ...props,
    }),
  );
const count = (hay, needle) => hay.split(needle).length - 1;

describe("MobileNav — default (moreTab omitted)", () => {
  const out = html({});
  it("renders the built-in 'All surfaces' (More) tab", () => {
    assert.equal(count(out, 'aria-label="All surfaces"'), 1, "exactly one More tab");
    assert.match(out, /<span>More<\/span>/);
  });
  it("still renders the pinned quick-bar tabs", () => {
    for (const label of ["Chat", "Activity", "Flows"]) {
      assert.match(out, new RegExp(`<span>${label}</span>`));
    }
  });
  it("is identical to moreTab={true} — the default is true (output unchanged from today)", () => {
    assert.equal(out, html({ moreTab: true }));
  });
});

describe("MobileNav — moreTab={false}", () => {
  const off = html({ moreTab: false });
  it("renders NO 'All surfaces' tab and no 'More' label", () => {
    assert.equal(count(off, 'aria-label="All surfaces"'), 0, "the More tab must be gone");
    assert.ok(!off.includes("<span>More</span>"), "no More label");
  });
  it("drops ONLY the More tab — the quick-bar tabs are untouched", () => {
    for (const label of ["Chat", "Activity", "Flows"]) {
      assert.match(off, new RegExp(`<span>${label}</span>`));
    }
    // The bottom bar keeps every pinned tab; only the extra More button is removed.
    assert.equal(count(html({}), "<button"), count(off, "<button") + 1);
  });
});
