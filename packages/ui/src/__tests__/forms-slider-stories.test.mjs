// Story-render tests for the Slider stories added to Forms.stories.tsx (#643 2/2).
// These pin that the four showcase stories render on the REAL Slider with the
// contract each one demonstrates:
//   - SliderDefault renders a role="slider" thumb with a visible "Volume" label
//     over the default 0–100 range.
//   - SliderWithValue renders a live "<n>px" readout (showValue + formatValue)
//     over the 512–1536 / step-64 range, with aria-valuetext formatted to match.
//   - SliderSmallInToolbar renders a size="sm" slider named by ariaLabel, flanked
//     by two ghost xs icon Buttons (the image-toolbar layout).
//   - SliderDisabled renders a disabled (locked) slider that still shows its readout.
//
// Same harness shape as stories-523.test.mjs: compile Forms.stories.tsx with
// esbuild (packages external — same React/Radix instance as the test), drive it
// with react-dom/client inside happy-dom, under the node --test runner. The extra
// globals (ResizeObserver, HTMLFormElement/HTMLInputElement) are what Radix Slider
// needs to mount deterministically — see slider.test.mjs.

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── DOM globals (must exist before react-dom/client + the stories load) ────────
const window = new Window({ url: "https://ds.test/" });
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
globalThis.HTMLElement = window.HTMLElement;
// Radix Slider feature-detects a form via `instanceof HTMLFormElement` and mirrors
// `name` through a hidden HTMLInputElement — both must be globals.
globalThis.HTMLFormElement = window.HTMLFormElement;
globalThis.HTMLInputElement = window.HTMLInputElement;
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
// Radix Slider measures the thumb via ResizeObserver; a no-op observer keeps the
// mount deterministic without layout.
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the stories (bundle only our own src; packages stay external) ──────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/forms-slider-stories.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../Forms.stories.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { SliderDefault, SliderWithValue, SliderSmallInToolbar, SliderDisabled } = await import(outfile);

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

/** Render a story's render() output into a fresh container appended to <body>. */
async function renderStory(story) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(story.render()));
  mounts.push({ root, container });
  return container;
}

const thumbOf = (c) => c.querySelector('[role="slider"]');

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("Forms.stories > SliderDefault — labelled 0–100 slider", () => {
  it("renders a role=slider thumb with a visible label over the default range", async () => {
    const c = await renderStory(SliderDefault);
    const thumb = thumbOf(c);
    assert.ok(thumb, "a role=slider thumb renders");
    assert.equal(thumb.getAttribute("aria-valuemin"), "0", "default min is 0");
    assert.equal(thumb.getAttribute("aria-valuemax"), "100", "default max is 100");
    const label = c.querySelector(".pl-slider__label");
    assert.ok(label, "a visible label renders");
    assert.equal(label.textContent, "Volume");
    // No readout — this story does not opt into showValue.
    assert.equal(c.querySelector(".pl-slider__value"), null, "no readout without showValue");
  });
});

describe("Forms.stories > SliderWithValue — formatted readout over a custom range", () => {
  it("renders a '<n>px' readout and reflects the 512–1536 range", async () => {
    const c = await renderStory(SliderWithValue);
    const thumb = thumbOf(c);
    assert.ok(thumb, "a role=slider thumb renders");
    assert.equal(thumb.getAttribute("aria-valuemin"), "512", "custom min is 512");
    assert.equal(thumb.getAttribute("aria-valuemax"), "1536", "custom max is 1536");
    const readout = c.querySelector(".pl-slider__value");
    assert.ok(readout, "showValue renders a readout");
    assert.match(readout.textContent, /px$/, "formatValue appends 'px' to the readout");
    assert.match(
      thumb.getAttribute("aria-valuetext") ?? "",
      /px$/,
      "aria-valuetext is formatted to match the readout",
    );
  });
});

describe("Forms.stories > SliderSmallInToolbar — sm slider between ghost xs Buttons", () => {
  it("renders a size=sm slider named by ariaLabel, flanked by two ghost xs buttons", async () => {
    const c = await renderStory(SliderSmallInToolbar);
    assert.ok(c.querySelector(".pl-slider--sm"), "the slider carries the sm modifier");
    const thumb = thumbOf(c);
    assert.equal(thumb.getAttribute("aria-label"), "Zoom", "ariaLabel is the accessible name");
    assert.equal(c.querySelector(".pl-slider__label"), null, "no visible label in the compact toolbar");
    const ghostXs = [...c.querySelectorAll(".pl-btn")].filter(
      (b) => b.classList.contains("pl-btn--ghost") && b.classList.contains("pl-btn--xs"),
    );
    assert.equal(ghostXs.length, 2, "two ghost xs Buttons flank the slider");
    assert.deepEqual(
      ghostXs.map((b) => b.getAttribute("aria-label")),
      ["Zoom out", "Zoom in"],
      "the flanking buttons are the zoom controls",
    );
  });
});

describe("Forms.stories > SliderDisabled — locked slider keeps its readout", () => {
  it("renders the disabled modifier and still shows the formatted readout", async () => {
    const c = await renderStory(SliderDisabled);
    assert.ok(c.querySelector(".pl-slider--disabled"), "the slider carries the disabled modifier");
    const readout = c.querySelector(".pl-slider__value");
    assert.ok(readout, "the readout renders even while disabled");
    assert.match(readout.textContent, /%$/, "formatValue appends '%' to the readout");
  });
});
