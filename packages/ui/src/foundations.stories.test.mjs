// Behavioral test for the Foundations > Typography story's "Type scale" section.
// It must render one sample line per --pl-font-size-<step> (3xs..xl), each labeled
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
const { Typography } = await import(outfile);

// The seven type-scale steps, in ladder order, with their px values.
const STEPS = [
  ["3xs", "10px"],
  ["2xs", "11px"],
  ["xs", "12px"],
  ["sm", "13px"],
  ["base", "14px"],
  ["lg", "16px"],
  ["xl", "18px"],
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
