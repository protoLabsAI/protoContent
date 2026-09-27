// Unit tests for the Count primitive (packages/ui/src/primitives.tsx) — the typed
// round mono count pill (.pl-count). node --test can't parse TSX, so this compiles
// src/primitives.tsx with esbuild (packages external — same React instance as the
// test) and renders it to a static string via react-dom/server. Count is pure and
// stateless, so renderToStaticMarkup is enough — no happy-dom harness needed.
// Covers: default class, the rail variant (and that omitting it adds no modifier),
// className composition, standard-attribute forwarding, and children passthrough.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/count.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../primitives.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const { Count } = await import(outfile);

const h = React.createElement;
const html = (ui) => renderToStaticMarkup(ui);

describe("Count", () => {
  it("renders a span.pl-count with its children unchanged", () => {
    assert.equal(html(h(Count, null, 3)), '<span class="pl-count">3</span>');
  });

  it('variant="rail" adds pl-count--rail', () => {
    assert.equal(
      html(h(Count, { variant: "rail" }, 9)),
      '<span class="pl-count pl-count--rail">9</span>',
    );
  });

  it("omitting variant adds no modifier", () => {
    const out = html(h(Count, null, 1));
    assert.equal(out, '<span class="pl-count">1</span>');
    assert.ok(!out.includes("pl-count--"), "no --modifier when variant is omitted");
  });

  it("composes a caller className after the base class", () => {
    assert.equal(html(h(Count, { className: "mine" }, 2)), '<span class="pl-count mine">2</span>');
  });

  it("forwards standard span attributes to the DOM", () => {
    const out = html(h(Count, { id: "n", title: "count", "aria-label": "items", "data-x": "y" }, 5));
    assert.match(out, /id="n"/);
    assert.match(out, /title="count"/);
    assert.match(out, /aria-label="items"/);
    assert.match(out, /data-x="y"/);
  });

  it("does not leak the variant prop onto the DOM element", () => {
    const out = html(h(Count, { variant: "rail" }, 7));
    assert.ok(!out.includes("variant"), "variant must not render as a DOM attribute");
  });

  it("passes rich children through unchanged", () => {
    assert.equal(html(h(Count, null, h("b", null, "12"))), '<span class="pl-count"><b>12</b></span>');
  });
});
