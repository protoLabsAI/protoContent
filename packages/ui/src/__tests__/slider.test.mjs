// Behavioral tests for the Slider (range) primitive (@protolabsai/ui/forms, #643).
// Same harness shape as forms.test.mjs: compile src/forms.tsx with esbuild
// (packages external — Radix + React resolve to the test's own node_modules),
// drive it with react-dom/client inside happy-dom, under node --test.
//
// What these pin:
//  - the thumb is a real role="slider" with aria-valuenow/min/max, an accessible
//    name from `label` (via aria-labelledby) or `ariaLabel`, and aria-valuetext
//    only when formatValue is given
//  - keyboard: Arrow = ±step, PageUp/PageDown = ±a larger step, Home/End = min/max,
//    each calling onValueChange with a number
//  - showValue renders a visible readout (formatted by formatValue when present)
//  - the .pl-slider* CSS uses only var(--pl-*) tokens (no colour literals), a 24×24
//    thumb hit target, and a focus-visible ring

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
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
// Radix Slider feature-detects a form via `instanceof HTMLFormElement` and mirrors
// `name` through a hidden HTMLInputElement — both must be globals.
globalThis.HTMLFormElement = window.HTMLFormElement;
globalThis.HTMLInputElement = window.HTMLInputElement;
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
// Radix Slider measures the thumb via ResizeObserver (@radix-ui/react-use-size);
// a no-op observer keeps keyboard behaviour deterministic without layout.
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/forms.slider.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../forms.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Slider } = await import(outfile);

const h = React.createElement;

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

async function render(ui) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));
  mounts.push({ root, container });
  return container;
}

// Fire a keydown through React's root delegation (the handler sits on the slider
// container; the event bubbles up from the focused thumb).
async function keydown(el, key, { shiftKey = false } = {}) {
  await act(async () => {
    el.dispatchEvent(new window.KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }));
  });
}

// A controlled host that mirrors Slider's value and records every onValueChange.
function Controlled({ initialValue = 50, calls, ...rest }) {
  const [v, setV] = React.useState(initialValue);
  return h(Slider, {
    ...rest,
    value: v,
    onValueChange: (n) => {
      calls.push(n);
      setV(n);
    },
  });
}

const thumbOf = (c) => c.querySelector('[role="slider"]');

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("Slider — role and ARIA", () => {
  it("renders a role=slider thumb with aria-valuenow/min/max", async () => {
    const c = await render(h(Slider, { value: 30, min: 0, max: 100, ariaLabel: "Volume" }));
    const thumb = thumbOf(c);
    assert.ok(thumb, "a role=slider element renders");
    assert.equal(thumb.getAttribute("aria-valuenow"), "30");
    assert.equal(thumb.getAttribute("aria-valuemin"), "0");
    assert.equal(thumb.getAttribute("aria-valuemax"), "100");
  });

  it("derives the accessible name from a visible label (aria-labelledby)", async () => {
    const c = await render(h(Slider, { value: 30, label: "Volume" }));
    const thumb = thumbOf(c);
    const labelledby = thumb.getAttribute("aria-labelledby");
    assert.ok(labelledby, "the thumb is labelled by the visible label");
    assert.equal(document.getElementById(labelledby)?.textContent, "Volume");
    assert.equal(thumb.getAttribute("aria-label"), null, "a visible label is used instead of aria-label");
    assert.ok(c.querySelector(".pl-slider__label"), "the visible label renders");
  });

  it("falls back to ariaLabel as the accessible name when there is no visible label", async () => {
    const c = await render(h(Slider, { value: 30, ariaLabel: "Opacity" }));
    const thumb = thumbOf(c);
    assert.equal(thumb.getAttribute("aria-label"), "Opacity");
    assert.equal(thumb.getAttribute("aria-labelledby"), null, "no label span to point at");
    assert.equal(c.querySelector(".pl-slider__label"), null, "no visible label rendered");
  });

  it("sets aria-valuetext from formatValue, and omits it otherwise", async () => {
    const withFmt = await render(
      h(Slider, { value: 70, ariaLabel: "Volume", formatValue: (v) => `${v}%` }),
    );
    assert.equal(thumbOf(withFmt).getAttribute("aria-valuetext"), "70%");

    const noFmt = await render(h(Slider, { value: 70, ariaLabel: "Volume" }));
    assert.equal(thumbOf(noFmt).getAttribute("aria-valuetext"), null, "no aria-valuetext without formatValue");
  });
});

describe("Slider — keyboard", () => {
  // Each case starts a fresh controlled Slider at 50 (step 1 unless noted).
  async function pressFrom(key, opts = {}, props = {}) {
    const calls = [];
    const c = await render(h(Controlled, { initialValue: 50, calls, ariaLabel: "Volume", ...props }));
    await keydown(thumbOf(c), key, opts);
    return calls;
  }

  it("ArrowRight / ArrowUp increase by step and call onValueChange with a number", async () => {
    const right = await pressFrom("ArrowRight");
    assert.deepEqual(right, [51]);
    assert.equal(typeof right[0], "number");
    assert.deepEqual(await pressFrom("ArrowUp"), [51]);
  });

  it("ArrowLeft / ArrowDown decrease by step", async () => {
    assert.deepEqual(await pressFrom("ArrowLeft"), [49]);
    assert.deepEqual(await pressFrom("ArrowDown"), [49]);
  });

  it("honours a custom step", async () => {
    assert.deepEqual(await pressFrom("ArrowRight", {}, { step: 5 }), [55]);
  });

  it("PageUp / PageDown move by a larger step", async () => {
    const up = await pressFrom("PageUp");
    const down = await pressFrom("PageDown");
    assert.equal(up[0], 60, "PageUp jumps by more than one step");
    assert.equal(down[0], 40, "PageDown jumps by more than one step");
    assert.ok(up[0] - 50 > 1 && 50 - down[0] > 1, "larger than a single Arrow step");
  });

  it("Home jumps to min and End jumps to max", async () => {
    assert.deepEqual(await pressFrom("Home", {}, { min: 0, max: 100 }), [0]);
    assert.deepEqual(await pressFrom("End", {}, { min: 0, max: 100 }), [100]);
  });
});

describe("Slider — showValue readout", () => {
  it("renders a visible value readout", async () => {
    const c = await render(h(Slider, { value: 42, ariaLabel: "Volume", showValue: true }));
    const readout = c.querySelector(".pl-slider__value");
    assert.ok(readout, "a value readout renders");
    assert.equal(readout.textContent, "42");
  });

  it("formats the readout with formatValue", async () => {
    const c = await render(
      h(Slider, { value: 42, ariaLabel: "Volume", showValue: true, formatValue: (v) => `${v}%` }),
    );
    assert.equal(c.querySelector(".pl-slider__value").textContent, "42%");
  });

  it("omits the readout when showValue is not set", async () => {
    const c = await render(h(Slider, { value: 42, ariaLabel: "Volume" }));
    assert.equal(c.querySelector(".pl-slider__value"), null);
  });
});

// Static CSS checks — happy-dom does no layout, so the 24px hit target, the
// focus-visible ring, and the tokens-only colour rule are pinned by reading the
// stylesheet partial directly (the same forms.css the component ships with).
describe("Slider — .pl-slider CSS (tokens, hit target, focus ring)", () => {
  const cssPath = resolve(__dirname, "../../../ui-css/styles/forms.css");
  const css = readFileSync(cssPath, "utf8").replace(/\/\*[\s\S]*?\*\//g, ""); // strip comments
  // Flat stylesheet → match each `selector { body }` rule.
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selector: m[1].trim(),
    body: m[2],
  }));
  const sliderRules = rules.filter((r) => r.selector.includes(".pl-slider"));
  const ruleFor = (sel) => sliderRules.find((r) => r.selector === sel);

  it("defines .pl-slider rules", () => {
    assert.ok(sliderRules.length > 0, "the slider partial is present in forms.css");
  });

  it("uses only var(--pl-*) tokens — no colour literals", () => {
    for (const r of sliderRules) {
      assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(r.body), `no hex colour in ${r.selector}`);
      assert.ok(!/\b(rgb|rgba|hsl|hsla)\(/.test(r.body), `no rgb/hsl colour in ${r.selector}`);
    }
  });

  it("gives the thumb a ≥24×24 hit target in both sizes", () => {
    const thumb = ruleFor(".pl-slider__thumb");
    assert.ok(thumb, ".pl-slider__thumb rule exists");
    assert.match(thumb.body, /width:\s*24px/, "thumb is 24px wide (hit target)");
    assert.match(thumb.body, /height:\s*24px/, "thumb is 24px tall (hit target)");
    // The row keeps the 24px target in the sm size too (only the dot/track shrink).
    const root = ruleFor(".pl-slider__root");
    assert.ok(root && /height:\s*24px/.test(root.body), "the slider row stays 24px tall");
    assert.ok(!sliderRules.some((r) => /\.pl-slider--sm\b/.test(r.selector) && /\.pl-slider__root\b/.test(r.selector) && /height:\s*[012]?\dpx/.test(r.body) && !/height:\s*24px/.test(r.body)), "sm does not shrink the row below 24px");
  });

  it("shows a visible focus-visible ring on the thumb", () => {
    const focusRule = sliderRules.find((r) => r.selector.includes(".pl-slider__thumb") && r.selector.includes(":focus-visible"));
    assert.ok(focusRule, "a :focus-visible rule targets the thumb");
    assert.match(focusRule.body, /outline:\s*2px\s+solid\s+var\(--pl-/, "a 2px token-coloured outline ring");
    assert.match(focusRule.body, /outline-offset:\s*2px/, "offset by 2px (matching the switch)");
  });
});

// The bundle cache must live in the package's own node_modules (packages/ui/node_modules),
// like every sibling test — never in a stray src/node_modules, which pnpm install can't
// recreate and which blocks the board's environment preparation.
describe("Slider — test bundle cache location", () => {
  it("writes the bundle under packages/ui/node_modules/.cache/pl-ui-tests, not src/node_modules", () => {
    const packageRoot = resolve(__dirname, "../..");
    assert.equal(
      outfile,
      resolve(packageRoot, "node_modules/.cache/pl-ui-tests/forms.slider.bundle.mjs"),
    );
    assert.ok(
      !outfile.startsWith(resolve(packageRoot, "src") + sep),
      "the bundle is not written inside src/",
    );
    assert.ok(existsSync(outfile), "the bundle was built at that path");
  });
});
