// DOM behavior tests for Input's `onClear` clear affordance (protoContent#506, card 2).
// Same harness as forms.test.mjs / theming.test.mjs: esbuild-compile src/forms.tsx
// (packages external → the suite and the component share one React instance), then
// drive it with react-dom/client inside happy-dom under the node --test runner.
//
// What these pin:
//  - icon + onClear apply BOTH .pl-input--with-icon and .pl-input--with-trailing
//  - the clear button is type="button" with an accessible name (default "Clear",
//    overridable via clearLabel)
//  - a click calls onClear exactly once and never submits an enclosing <form>
//  - the clear button is disabled when the input is disabled
//  - regression: bare and icon-only Input markup is unchanged (no clear button)

import { describe, it, beforeEach, afterEach } from "node:test";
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
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the component (bundle only our own src; packages stay external) ────
// Distinct outfile name so a parallel forms.test.mjs run never races this write.
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/input-clear.forms.bundle.mjs");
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
const { Input } = await import(outfile);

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

async function click(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
}

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("Input onClear — affix modifiers", () => {
  it("applies BOTH the icon and trailing modifiers when icon + onClear are combined", async () => {
    const c = await render(h(Input, { icon: h("span", null, "S"), onClear: () => {} }));
    const input = c.querySelector("input");
    assert.equal(input.classList.contains("pl-input--with-icon"), true, "leading-icon modifier applies");
    assert.equal(input.classList.contains("pl-input--with-trailing"), true, "trailing modifier applies");
    assert.ok(c.querySelector(".pl-input-affix"), "the affix wrapper renders");
    assert.equal(
      c.querySelector(".pl-input-affix").classList.contains("pl-input-affix--trailing"),
      true,
      "the wrapper carries the trailing modifier",
    );
    assert.ok(c.querySelector(".pl-input-affix__icon"), "the leading icon still renders");
    assert.ok(c.querySelector(".pl-input-affix__btn"), "the clear button still renders");
  });

  it("applies the trailing modifier (and not the icon one) for a clear-only Input", async () => {
    const c = await render(h(Input, { onClear: () => {} }));
    const input = c.querySelector("input");
    assert.equal(input.classList.contains("pl-input--with-trailing"), true, "trailing modifier applies");
    assert.equal(input.classList.contains("pl-input--with-icon"), false, "no leading modifier without an icon");
    assert.equal(c.querySelector(".pl-input-affix__icon"), null, "no leading icon without the icon prop");
  });
});

describe("Input onClear — clear button contract", () => {
  it("renders a type=button clear control with the default accessible name", async () => {
    const c = await render(h(Input, { onClear: () => {} }));
    const btn = c.querySelector(".pl-input-affix__btn");
    assert.ok(btn, "a clear button should render");
    assert.equal(btn.getAttribute("type"), "button", "must be type=button so it never submits a form");
    assert.equal(btn.getAttribute("aria-label"), "Clear", "default accessible name is Clear");
  });

  it("lets clearLabel override the accessible name", async () => {
    const c = await render(h(Input, { onClear: () => {}, clearLabel: "Reset search" }));
    const btn = c.querySelector(".pl-input-affix__btn");
    assert.equal(btn.getAttribute("aria-label"), "Reset search");
  });

  it("calls onClear exactly once per click and never submits an enclosing form", async () => {
    let calls = 0;
    let submits = 0;
    const c = await render(
      h(
        "form",
        { onSubmit: (e) => (e.preventDefault(), (submits += 1)) },
        h(Input, { onClear: () => (calls += 1) }),
      ),
    );
    await click(c.querySelector(".pl-input-affix__btn"));
    assert.equal(calls, 1, "one click → one onClear");
    assert.equal(submits, 0, "a type=button clear control must not submit the form");
  });

  it("disables the clear button when the input is disabled", async () => {
    const c = await render(h(Input, { onClear: () => {}, disabled: true }));
    const btn = c.querySelector(".pl-input-affix__btn");
    const input = c.querySelector("input");
    assert.equal(input.disabled, true, "the input is disabled");
    assert.equal(btn.disabled, true, "the clear button follows the input's disabled state");
  });
});

describe("Input output without onClear is unchanged (regression)", () => {
  it("bare Input is a single .pl-input with no affix wrapper or button", async () => {
    const c = await render(h(Input, { placeholder: "Name" }));
    const input = c.querySelector("input.pl-input");
    assert.ok(input, "renders a bare .pl-input");
    assert.equal(input.classList.contains("pl-input--with-icon"), false, "no leading modifier");
    assert.equal(input.classList.contains("pl-input--with-trailing"), false, "no trailing modifier");
    assert.equal(c.querySelector(".pl-input-affix"), null, "no affix wrapper");
    assert.equal(c.querySelector(".pl-input-affix__btn"), null, "no clear button");
    assert.equal(input.getAttribute("placeholder"), "Name", "native attributes still spread through");
  });

  it("icon-only Input keeps the leading affix and no trailing button", async () => {
    const c = await render(h(Input, { icon: h("span", null, "S") }));
    const input = c.querySelector("input");
    assert.ok(c.querySelector(".pl-input-affix"), "affix wrapper renders");
    assert.ok(c.querySelector(".pl-input-affix__icon"), "leading icon renders");
    assert.equal(input.classList.contains("pl-input--with-icon"), true, "leading modifier applies");
    assert.equal(input.classList.contains("pl-input--with-trailing"), false, "no trailing modifier without onClear");
    assert.equal(c.querySelector(".pl-input-affix__btn"), null, "no clear button without onClear");
  });
});
