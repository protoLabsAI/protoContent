// Behavioural tests for the Table caption/source provenance (packages/ui/src/data.tsx),
// ADR 0118. Same harness as chip.test.mjs: node --test can't parse TSX, so esbuild
// bundles src/data.tsx (packages external → one shared React instance) and
// renderToStaticMarkup renders it to a static string. Table is pure, so no happy-dom.
//
// What these pin (acceptance r1–r4):
//  - caption/source render ONE native <caption class="pl-table__caption"> as the
//    table's FIRST child, with no wrapper element around the <table>
//  - the title lands in .pl-table__caption-title, the source in .pl-table__source
//    with a visible "Source:" prefix that sourceLabel overrides
//  - with NEITHER prop the markup is byte-identical to a plain Table
//  - the shipped data.css caption rules set caption-side:bottom and are token-only

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/table-caption.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../data.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const { Table } = await import(outfile);

const h = React.createElement;
// A minimal body so the markup around the caption is stable + easy to assert on.
const body = () => h("tbody", null, h("tr", null, h("td", null, "x")));
const html = (props) => renderToStaticMarkup(h(Table, props, body()));

describe("Table — caption is the table's first child, no wrapper", () => {
  it("renders one native <caption class=\"pl-table__caption\"> as the FIRST child of the table", () => {
    const out = html({ caption: "Q3 metrics" });
    // No wrapper: the root element IS the <table>, and the caption is its first child.
    assert.match(out, /^<table class="pl-table"><caption class="pl-table__caption">/);
    assert.equal((out.match(/<caption/g) || []).length, 1, "exactly one caption element");
    // The body still follows the caption, in order.
    assert.ok(out.indexOf("<caption") < out.indexOf("<tbody"), "caption precedes the body");
    assert.ok(out.endsWith("</table>"), "the table is still the outermost element");
  });

  it("puts the caption text in .pl-table__caption-title", () => {
    assert.match(html({ caption: "Q3 metrics" }), /<span class="pl-table__caption-title">Q3 metrics<\/span>/);
  });

  it("renders a caption when only source is set (source alone is enough)", () => {
    const out = html({ source: "warehouse" });
    assert.match(out, /^<table class="pl-table"><caption class="pl-table__caption">/);
    assert.ok(!out.includes("pl-table__caption-title"), "no title span without a caption prop");
  });
});

describe("Table — source renders with an overridable \"Source:\" prefix", () => {
  it("renders the source in .pl-table__source with a visible \"Source:\" prefix", () => {
    const out = html({ source: "gateway.metrics" });
    assert.match(out, /<span class="pl-table__source">Source: gateway\.metrics<\/span>/);
  });

  it("lets sourceLabel override the prefix", () => {
    const out = html({ source: "gateway.metrics", sourceLabel: "Provenance:" });
    assert.match(out, /<span class="pl-table__source">Provenance: gateway\.metrics<\/span>/);
    assert.ok(!out.includes("Source:"), "the default prefix is gone once overridden");
  });

  it("renders both title and source when both props are set", () => {
    const out = html({ caption: "Q3 metrics", source: "gateway.metrics" });
    assert.match(out, /<span class="pl-table__caption-title">Q3 metrics<\/span>/);
    assert.match(out, /<span class="pl-table__source">Source: gateway\.metrics<\/span>/);
  });
});

describe("Table — unchanged when neither prop is set", () => {
  it("is byte-identical to a plain <table class=\"pl-table\"> with the same children", () => {
    const withTable = html({});
    const plain = renderToStaticMarkup(h("table", { className: "pl-table" }, body()));
    assert.equal(withTable, plain);
    assert.ok(!withTable.includes("<caption"), "no caption element without caption/source");
    assert.ok(!withTable.includes("pl-table__"), "no caption classes without caption/source");
  });

  it("still forwards className and passes other table attributes through", () => {
    const out = renderToStaticMarkup(h(Table, { className: "extra", id: "t1" }, body()));
    assert.match(out, /^<table class="pl-table extra" id="t1">/);
  });
});

// ── The shipped CSS: caption-side:bottom + token-only ──────────────────────────
describe("Table — data.css caption rules are token-only and caption-side:bottom", () => {
  const css = readFileSync(resolve(__dirname, "../../../ui-css/styles/data.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, ""); // drop comments so prose doesn't trip the scans

  // Pull every `.pl-table__caption`/`.pl-table__source` rule body out of the file.
  const blocks = [...css.matchAll(/\.pl-table__[\w-]*\s*\{([^}]*)\}/g)].map((m) => m[1]);

  it("ships the caption + title + source rules", () => {
    assert.ok(blocks.length >= 3, `expected the caption/title/source rules, found ${blocks.length}`);
  });

  it("sets caption-side: bottom", () => {
    assert.match(css, /\.pl-table__caption\s*\{[^}]*caption-side:\s*bottom/);
  });

  it("styles the source with the --pl-font-size-xs / --pl-color-fg-muted tokens and wraps it", () => {
    const source = css.match(/\.pl-table__source\s*\{([^}]*)\}/)[1];
    assert.match(source, /font-size:\s*var\(--pl-font-size-xs\)/);
    assert.match(source, /color:\s*var\(--pl-color-fg-muted\)/);
    assert.match(source, /overflow-wrap:\s*anywhere/);
  });

  it("styles the title with the --pl-color-fg token", () => {
    const title = css.match(/\.pl-table__caption-title\s*\{([^}]*)\}/)[1];
    assert.match(title, /color:\s*var\(--pl-color-fg\)/);
  });

  it("uses tokens only — no raw hex colours and no literal lengths", () => {
    for (const block of blocks) {
      for (const decl of block.split(";")) {
        const ci = decl.indexOf(":");
        if (ci < 0) continue;
        const value = decl.slice(ci + 1).trim();
        if (!value) continue;
        // Every non-keyword value must be a var(--pl-*) token: no #hex, no 12px/1rem/1em.
        assert.ok(!/#[0-9a-fA-F]{3,}/.test(value), `hex colour in caption CSS: "${decl.trim()}"`);
        assert.ok(!/\b\d*\.?\d+(px|rem|em|pt|%)\b/.test(value), `literal length in caption CSS: "${decl.trim()}"`);
      }
    }
  });
});
