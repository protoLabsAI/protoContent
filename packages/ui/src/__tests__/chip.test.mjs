// Behavioural tests for the Chip primitive (packages/ui/src/primitives.tsx) — the
// inline REFERENCE chip. Same harness as count.test.mjs: node --test can't parse
// TSX, so esbuild bundles src/primitives.tsx (packages external → the suite shares
// one React instance) and renderToStaticMarkup renders it to a static string. Chip
// is pure, so no happy-dom is needed.
//
// What these pin (acceptance r2 + the design contract):
//  - element follows behaviour: onClick → button[type=button], href → a[href],
//    neither → an inert span
//  - the icon is aria-hidden; there is NO aria-label override
//  - title is absent unless passed, present (once) when passed
//  - a tone renders its status word VISIBLY as the first part of .pl-chip-meta,
//    with the meta following after a decorative separator
//  - mono label class, block + note, and the --no-icon modifier

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/chip.bundle.mjs");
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
const { Chip } = await import(outfile);

const h = React.createElement;
const html = (props) => renderToStaticMarkup(h(Chip, props));
// The opening tag of the outermost element — where the element choice + root class land.
const rootTag = (markup) => markup.slice(0, markup.indexOf(">") + 1);

describe("Chip — element follows behaviour", () => {
  it("onClick → button[type=button]", () => {
    const out = html({ label: "Open", onClick: () => {} });
    assert.match(rootTag(out), /^<button type="button" class="pl-chip pl-chip--no-icon"/);
  });

  it("href → a[href]", () => {
    const out = html({ label: "Docs", href: "/docs" });
    assert.match(rootTag(out), /^<a class="pl-chip pl-chip--no-icon" href="\/docs"/);
    assert.ok(!out.includes("<button"), "href must not render a button");
  });

  it("neither → an inert span", () => {
    const out = html({ label: "artifact-42" });
    assert.match(rootTag(out), /^<span class="pl-chip pl-chip--no-icon"/);
    assert.ok(!out.includes("<button") && !out.includes("<a "), "no interactive element without onClick/href");
  });

  it("the label always renders inside .pl-chip-label", () => {
    assert.match(html({ label: "spec.md" }), /<span class="pl-chip-label">spec\.md<\/span>/);
  });
});

describe("Chip — accessibility contract", () => {
  it("wraps the icon in an aria-hidden span and adds no --no-icon modifier", () => {
    const out = html({ label: "code", icon: h("svg", null) });
    assert.match(out, /<span class="pl-chip-icon" aria-hidden="true"><svg><\/svg><\/span>/);
    assert.ok(!out.includes("pl-chip--no-icon"), "icon present → no --no-icon modifier");
  });

  it("adds pl-chip--no-icon when there is no icon", () => {
    assert.match(rootTag(html({ label: "x" })), /\bpl-chip--no-icon\b/);
  });

  it("never sets an aria-label override", () => {
    const out = html({ label: "Open thing", onClick: () => {}, meta: "v3" });
    assert.ok(!out.includes("aria-label"), "the visible label+meta is the accessible name — no aria-label");
  });

  it("omits title unless one is passed", () => {
    assert.ok(!html({ label: "no-title" }).includes("title="), "no title attribute by default");
  });

  it("renders a title only when explicitly given, and does not default it to the label", () => {
    const out = html({ label: "short", title: "the full thing" });
    assert.match(out, /title="the full thing"/);
    assert.equal((out.match(/title=/g) || []).length, 1, "exactly one title attribute");
  });
});

describe("Chip — tone + status render visibly in meta", () => {
  it("renders the status word first inside .pl-chip-meta, then the separator + meta", () => {
    const out = html({ label: "backup", tone: "error", status: "failed", meta: "09:00" });
    assert.match(rootTag(out), /\bpl-chip--error\b/);
    // status is visible (not aria-hidden) and leads; the separator between it and meta is decorative.
    assert.match(out, /<span class="pl-chip-meta">failed<span aria-hidden="true"> · <\/span>09:00<\/span>/);
    assert.ok(!out.includes('aria-hidden="true">failed'), "the status word must be visible, not hidden");
  });

  it("renders status alone (no separator) when there is no meta", () => {
    const out = html({ label: "job", tone: "warning", status: "queued" });
    assert.match(out, /<span class="pl-chip-meta">queued<\/span>/);
    assert.ok(!out.includes("·"), "no separator when meta is absent");
  });

  it("renders meta alone when there is no tone/status", () => {
    const out = html({ label: "artifact", meta: "v3 · react" });
    assert.match(out, /<span class="pl-chip-meta">v3 · react<\/span>/);
    for (const t of ["success", "warning", "error", "info"]) {
      assert.ok(!out.includes(`pl-chip--${t}`), `no tone modifier without a tone (saw pl-chip--${t})`);
    }
  });
});

describe("Chip — mono + block", () => {
  it("mono adds pl-chip-label--mono to the label", () => {
    assert.match(html({ label: "handler.ts", mono: true }), /<span class="pl-chip-label pl-chip-label--mono">handler\.ts<\/span>/);
  });

  it("block adds pl-chip--block and renders the note as .pl-chip-note", () => {
    const out = html({ label: "handler.ts", mono: true, block: true, note: "throws on empty input", icon: h("svg", null) });
    assert.match(rootTag(out), /\bpl-chip--block\b/);
    assert.match(out, /<span class="pl-chip-note">throws on empty input<\/span>/);
  });
});

describe("Chip — dev warning", () => {
  it("warns when a tone is passed without a status word (untyped caller)", () => {
    const orig = console.warn;
    let warned = "";
    console.warn = (msg) => {
      warned = String(msg);
    };
    try {
      // Bypasses the discriminated union on purpose — this is the untyped-JS path.
      html({ label: "x", tone: "error" });
    } finally {
      console.warn = orig;
    }
    assert.match(warned, /tone/, "expected a console.warn mentioning the missing status");
  });
});
