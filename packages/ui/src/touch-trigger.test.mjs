// Behavioral tests for the touch-tap open fix on DropdownSelect + Menu
// (protoLabsAI/protoAgent#4534). Radix's trigger toggles open on `pointerdown` for every
// pointer type; on touch the same tap's trailing `click` — which the non-modal
// DismissableLayer uses to resolve its outside-interaction dismissal — re-closed the just
// opened menu. The fix (touch-trigger.internal) opens on `click` for touch pointers only.
//
// Same harness shape as menu.test.mjs: compile the component with esbuild (packages
// external so Radix shares the test's single React instance), drive it with
// react-dom/client in happy-dom. We simulate the real event order a browser emits — a
// touch tap is `pointerdown{pointerType:"touch"}` then `click`; a mouse press is
// `pointerdown{pointerType:"mouse"}` — and assert WHEN the Radix content mounts.
//
// What these pin:
//  - touch: pointerdown alone does NOT open; the tap's click opens; a second tap closes
//  - mouse: pointerdown opens (desktop path unchanged); the trailing click never closes it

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
globalThis.Element = window.Element;
// Radix (dismissable-layer / focus-scope) dispatches events and Floating UI walks the tree
// with `instanceof Node` — these must be happy-dom's classes (see menu.test.mjs).
globalThis.Node = window.Node;
globalThis.Event = window.Event;
globalThis.CustomEvent = window.CustomEvent;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
if (window.PointerEvent) globalThis.PointerEvent = window.PointerEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Radix content positions via Floating UI (needs ResizeObserver) and its items call
// scrollIntoView / pointer-capture; happy-dom omits these, so stub them (no layout here —
// we only assert whether the content is mounted).
globalThis.ResizeObserver ||= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
window.ResizeObserver ||= globalThis.ResizeObserver;
for (const m of ["scrollIntoView", "hasPointerCapture", "setPointerCapture", "releasePointerCapture"]) {
  window.HTMLElement.prototype[m] ||= function () {};
}

// ── Compile the components (bundle only our own src; packages stay external) ───
const cacheDir = resolve(__dirname, "../node_modules/.cache/pl-ui-tests");
mkdirSync(cacheDir, { recursive: true });
function bundle(entry, name) {
  const outfile = resolve(cacheDir, name);
  buildSync({
    entryPoints: [resolve(__dirname, entry)],
    bundle: true,
    packages: "external",
    format: "esm",
    jsx: "automatic",
    outfile,
  });
  return outfile;
}
const formsOut = bundle("forms.tsx", "forms.touch.bundle.mjs");
const menuOut = bundle("menu.tsx", "menu.touch.bundle.mjs");

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { DropdownSelect } = await import(formsOut);
const { Menu, MenuItem } = await import(menuOut);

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

// A browser-faithful pointerdown. happy-dom's PointerEvent (when present) carries
// pointerType; otherwise fall back to a MouseEvent with pointerType defined on it, which is
// all Radix and our handler read off the native event.
async function pointerDown(el, pointerType) {
  await act(async () => {
    let e;
    if (window.PointerEvent) {
      e = new window.PointerEvent("pointerdown", { pointerType, button: 0, bubbles: true, cancelable: true });
    } else {
      e = new window.MouseEvent("pointerdown", { button: 0, bubbles: true, cancelable: true });
    }
    if (e.pointerType !== pointerType) Object.defineProperty(e, "pointerType", { value: pointerType, configurable: true });
    el.dispatchEvent(e);
  });
}

async function click(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 })));
}

// A tap and a mouse press, as a browser sequences them.
const tap = async (el) => {
  await pointerDown(el, "touch");
  await click(el);
};

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

const options = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];
// Content is portaled to document.body (Radix Portal), so query the document, not the host.
const dropOpen = () => Boolean(document.querySelector(".pl-dropselect__menu"));
const menuOpen = () => Boolean(document.querySelector(".pl-menu"));

describe("DropdownSelect — touch tap opens and stays open (#4534)", () => {
  it("does not open on the touch pointerdown alone", async () => {
    const c = await render(h(DropdownSelect, { options, onValueChange() {}, "aria-label": "t" }));
    await pointerDown(c.querySelector(".pl-dropselect"), "touch");
    assert.equal(dropOpen(), false, "Radix's pointerdown-open is suppressed on touch");
  });

  it("opens on the tap's click and stays open", async () => {
    const c = await render(h(DropdownSelect, { options, onValueChange() {}, "aria-label": "t" }));
    await tap(c.querySelector(".pl-dropselect"));
    assert.equal(dropOpen(), true, "one tap opens the menu");
  });

  it("a second tap closes it (toggle still works)", async () => {
    const c = await render(h(DropdownSelect, { options, onValueChange() {}, "aria-label": "t" }));
    const trigger = c.querySelector(".pl-dropselect");
    await tap(trigger);
    assert.equal(dropOpen(), true, "first tap opens");
    await tap(trigger);
    assert.equal(dropOpen(), false, "second tap closes");
  });
});

describe("DropdownSelect — mouse/keyboard unchanged (#4534)", () => {
  it("opens on mouse pointerdown (desktop path), and the trailing click does not close it", async () => {
    const c = await render(h(DropdownSelect, { options, onValueChange() {}, "aria-label": "t" }));
    const trigger = c.querySelector(".pl-dropselect");
    await pointerDown(trigger, "mouse");
    assert.equal(dropOpen(), true, "mouse pointerdown opens, exactly as before");
    await click(trigger);
    assert.equal(dropOpen(), true, "the click that follows the mouse press must not close it");
  });
});

describe("Menu — touch tap opens and stays open (#4534)", () => {
  const trigger = h("button", { type: "button", "data-testid": "menu-trigger" }, "Open");
  const menu = (props) => h(Menu, { trigger, ...props }, h(MenuItem, {}, "Only item"));

  it("does not open on the touch pointerdown alone", async () => {
    const c = await render(menu());
    await pointerDown(c.querySelector('[data-testid="menu-trigger"]'), "touch");
    assert.equal(menuOpen(), false, "Radix's pointerdown-open is suppressed on touch");
  });

  it("opens on the tap's click and stays open", async () => {
    const c = await render(menu());
    await tap(c.querySelector('[data-testid="menu-trigger"]'));
    assert.equal(menuOpen(), true, "one tap opens the menu");
  });
});

describe("Menu — mouse unchanged (#4534)", () => {
  const trigger = h("button", { type: "button", "data-testid": "menu-trigger" }, "Open");
  it("opens on mouse pointerdown (desktop path)", async () => {
    const c = await render(h(Menu, { trigger }, h(MenuItem, {}, "Only item")));
    await pointerDown(c.querySelector('[data-testid="menu-trigger"]'), "mouse");
    assert.equal(menuOpen(), true, "mouse pointerdown opens, exactly as before");
  });
});
