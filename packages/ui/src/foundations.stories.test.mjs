// Behavioral test for the Foundations > Typography story's "Type scale" section.
// It must render one sample line per --pl-font-size-<step> (3xs..xl plus display), each labeled
// with its var name + px value, and every rendered font-size in that section must be
// a var(--pl-font-size-*) token — no literal px. Same harness shape as
// markdown-image.test.mjs / overlays.test.mjs: compile the .tsx with esbuild
// (packages external — same react instance as the test), drive it with
// react-dom/client inside happy-dom, under the existing node --test runner.

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── DOM globals (must exist before react-dom/client + the component load) ──────
const window = new Window({ url: "https://ds.test/" });
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
globalThis.HTMLElement = window.HTMLElement;
globalThis.Event = window.Event;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the story (bundle only our own src; packages stay external) ────────
// The `import type` from @storybook/react is erased, so nothing storybook-runtime
// is needed — only the story render() functions survive.
const outfile = resolve(__dirname, "../node_modules/.cache/pl-ui-tests/foundations.stories.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "Foundations.stories.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Typography, Geometry, Colors } = await import(outfile);

// The eight type-scale steps, in ladder order, with their px values.
const STEPS = [
  ["3xs", "10px"],
  ["2xs", "11px"],
  ["xs", "12px"],
  ["sm", "13px"],
  ["base", "14px"],
  ["lg", "16px"],
  ["xl", "18px"],
  ["display", "28px"],
];

let root;
let container;
let section;

before(async () => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => root.render(Typography.render()));
  section = container.querySelector("section");
});

after(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("Foundations > Typography — Type scale section", () => {
  it("renders the section", () => {
    assert.ok(section, "a <section> wraps the type-scale rows");
  });

  it("renders one sample line per step at var(--pl-font-size-<step>)", () => {
    const fontSizes = new Set(
      [...section.querySelectorAll("*")].map((el) => el.style && el.style.fontSize).filter(Boolean),
    );
    for (const [step] of STEPS) {
      assert.ok(
        fontSizes.has(`var(--pl-font-size-${step})`),
        `an element is sized with var(--pl-font-size-${step})`,
      );
    }
  });

  it("labels each step with its var name and px value", () => {
    const text = section.textContent;
    for (const [step, px] of STEPS) {
      assert.match(text, new RegExp(`--pl-font-size-${step}`), `label names --pl-font-size-${step}`);
      assert.ok(text.includes(px), `label shows ${px}`);
    }
  });

  it("shows display as a monospace readout with its usage restriction", () => {
    const sample = [...section.querySelectorAll("span")].find((el) => el.style.fontSize === "var(--pl-font-size-display)");
    assert.ok(sample);
    assert.equal(sample.textContent, "482 913");
    assert.equal(sample.style.fontFamily, "var(--pl-font-mono)");
    assert.match(sample.parentElement.textContent, /Single-value readouts only \(pairing codes, big metrics\). Never body text or headings. Pair with --pl-font-mono for codes\./);
  });

  it("uses no literal px font-size anywhere in the section (tokens only)", () => {
    for (const el of section.querySelectorAll("*")) {
      const fs = el.style && el.style.fontSize;
      if (!fs) continue;
      assert.ok(
        fs.startsWith("var("),
        `font-size "${fs}" must be a var(--pl-*) token, not a literal`,
      );
      assert.doesNotMatch(fs, /\d+px/, `font-size "${fs}" must not be a literal px value`);
    }
  });
});

// ── Geometry story — spacing ladder + radius scale ─────────────────────────────
// All 11 --pl-space-* steps (half-steps included) rendered as sized swatches, and
// all 5 --pl-radius* tokens rendered as rounded swatches. Each is labeled with its
// px value; the xl swatch is flagged large-overlays-only. Every inline style value
// in the story must be a var(--pl-*) token — no literal px (ds_check clean).

// The 11 spacing steps in ladder order, with their px values.
const SPACE_STEPS = [
  ["0_5", "2px"],
  ["1", "4px"],
  ["1_5", "6px"],
  ["2", "8px"],
  ["2_5", "10px"],
  ["3", "12px"],
  ["4", "16px"],
  ["5", "20px"],
  ["6", "24px"],
  ["8", "32px"],
  ["12", "48px"],
];

// The 5 radius tokens, base → pill, with their px values.
const RADIUS_TOKENS = [
  ["--pl-radius", "4px"],
  ["--pl-radius-md", "6px"],
  ["--pl-radius-lg", "8px"],
  ["--pl-radius-xl", "12px"],
  ["--pl-radius-pill", "999px"],
];

let geoRoot;
let geoContainer;

before(async () => {
  geoContainer = document.createElement("div");
  document.body.appendChild(geoContainer);
  geoRoot = createRoot(geoContainer);
  await act(async () => geoRoot.render(Geometry.render()));
});

after(async () => {
  await act(async () => geoRoot.unmount());
});

describe("Foundations > Geometry — spacing ladder", () => {
  it("renders a swatch sized at var(--pl-space-<step>) for all 11 steps", () => {
    const widths = new Set(
      [...geoContainer.querySelectorAll("*")].map((el) => el.style && el.style.width).filter(Boolean),
    );
    for (const [step] of SPACE_STEPS) {
      assert.ok(widths.has(`var(--pl-space-${step})`), `a swatch is sized with var(--pl-space-${step})`);
    }
  });

  it("labels each step with its var name and px value", () => {
    const text = geoContainer.textContent;
    for (const [step, px] of SPACE_STEPS) {
      assert.ok(text.includes(`--pl-space-${step} · ${px}`), `label shows --pl-space-${step} · ${px}`);
    }
  });
});

describe("Foundations > Geometry — radius scale", () => {
  it("renders a swatch rounded at each of the 5 --pl-radius* tokens", () => {
    const radii = new Set(
      [...geoContainer.querySelectorAll("*")].map((el) => el.style && el.style.borderRadius).filter(Boolean),
    );
    for (const [tok] of RADIUS_TOKENS) {
      assert.ok(radii.has(`var(${tok})`), `a swatch is rounded with var(${tok})`);
    }
  });

  it("labels each radius token with its px value", () => {
    const text = geoContainer.textContent;
    for (const [tok, px] of RADIUS_TOKENS) {
      assert.ok(text.includes(`${tok} · ${px}`), `label shows ${tok} · ${px}`);
    }
  });

  it("flags the xl swatch as large-overlays-only", () => {
    assert.match(geoContainer.textContent, /--pl-radius-xl · 12px/);
    assert.match(geoContainer.textContent, /large overlays only/);
  });
});

describe("Foundations > Geometry — tokens only (ds_check)", () => {
  it("uses no literal px value in any inline style (spacing/radius/etc.)", () => {
    for (const el of geoContainer.querySelectorAll("*")) {
      const css = el.style && el.style.cssText;
      if (!css) continue;
      assert.doesNotMatch(css, /\d+px/, `inline style "${css}" must not contain a literal px value`);
    }
  });
});

// ── Colors story — status swatches ─────────────────────────────────────────────
// The warning text-tone token (--pl-color-status-warning-fg) gets its own swatch,
// directly after the Warning fill swatch, reading the var like its neighbours.

let colorsRoot;
let colorsContainer;

before(async () => {
  colorsContainer = document.createElement("div");
  document.body.appendChild(colorsContainer);
  colorsRoot = createRoot(colorsContainer);
  await act(async () => colorsRoot.render(Colors.render()));
});

after(async () => {
  await act(async () => colorsRoot.unmount());
});

describe("Foundations > Colors — status swatches", () => {
  const swatchLabels = () =>
    [...colorsContainer.firstElementChild.children]
      .map((cell) => cell.children[2] && cell.children[2].textContent)
      .filter(Boolean);

  it("renders a 'Warning text' swatch backed by var(--pl-color-status-warning-fg)", () => {
    const cell = [...colorsContainer.firstElementChild.children].find(
      (c) => c.children[2] && c.children[2].textContent === "--pl-color-status-warning-fg",
    );
    assert.ok(cell, "a swatch cell names --pl-color-status-warning-fg");
    assert.equal(cell.children[1].textContent, "Warning text");
    assert.equal(cell.children[0].style.background, "var(--pl-color-status-warning-fg)");
  });

  it("places Warning text directly after Warning, keeping the status order", () => {
    const labels = swatchLabels().filter((v) => v.startsWith("--pl-color-status-"));
    assert.deepEqual(labels, [
      "--pl-color-status-success",
      "--pl-color-status-warning",
      "--pl-color-status-warning-fg",
      "--pl-color-status-error",
      "--pl-color-status-info",
    ]);
  });
});
