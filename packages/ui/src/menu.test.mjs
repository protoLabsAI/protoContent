// Behavioral tests for Menu (#502, card 1/2): the top-level DropdownMenu.Content
// merges an optional `className` alongside `pl-menu`, and the base `.pl-menu` rule
// carries the height cap that stops a long menu running off the viewport. Same harness
// shape as overlays.test.mjs — compile src/menu.tsx with esbuild (packages external so
// Radix shares the test's react instance), drive it with react-dom/client in happy-dom.

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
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
// Radix (dismissable-layer / focus-scope) dispatches events and Floating UI walks the
// tree with `instanceof Node` — these must be happy-dom's classes, not Node's built-ins,
// or dispatchEvent rejects the event and isNode() throws a ReferenceError.
globalThis.Node = window.Node;
globalThis.Event = window.Event;
globalThis.CustomEvent = window.CustomEvent;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Radix DropdownMenu.Content positions via Floating UI, which needs ResizeObserver;
// its menu items call scrollIntoView / pointer-capture. happy-dom omits these, so
// stub them (no layout in a headless DOM — we only assert on the emitted class list).
globalThis.ResizeObserver ||= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
window.ResizeObserver ||= globalThis.ResizeObserver;
for (const m of ["scrollIntoView", "hasPointerCapture", "setPointerCapture", "releasePointerCapture"]) {
  window.HTMLElement.prototype[m] ||= function () {};
}

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../node_modules/.cache/pl-ui-tests/menu.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "menu.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Menu, MenuItem } = await import(outfile);

const h = React.createElement;

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

/** Mount a Menu (no trigger) and open it imperatively so Content renders. */
async function openMenu(props) {
  const ref = React.createRef();
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(h(Menu, { ...props, ref }, h(MenuItem, {}, "Only item"))));
  await act(async () => ref.current.open());
  mounts.push({ root, container });
  return document.querySelector(".pl-menu");
}

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("Menu content className (#502)", () => {
  it("merges a className onto pl-menu on the top-level content", async () => {
    const content = await openMenu({ className: "x" });
    assert.ok(content, "an open Menu should render its content");
    assert.equal(content.classList.contains("pl-menu"), true, "keeps the base pl-menu class");
    assert.equal(content.classList.contains("x"), true, "adds the supplied className");
  });

  it("omitting className leaves the class list unchanged (exactly pl-menu)", async () => {
    const content = await openMenu({});
    assert.ok(content, "an open Menu should render its content");
    assert.equal(content.getAttribute("class"), "pl-menu", "class list is unchanged when className is omitted");
  });
});

describe("base .pl-menu height cap (#502)", () => {
  const css = readFileSync(resolve(__dirname, "../../ui-css/styles/menu.css"), "utf8");
  // Isolate the base `.pl-menu { … }` block (not .pl-menu__* or the DropSelect rule).
  const block = css.match(/\n\.pl-menu \{([^}]*)\}/)?.[1] ?? "";

  it("caps max-height to the Radix available-height (falling back to 60vh)", () => {
    assert.match(block, /max-height:\s*var\(--radix-dropdown-menu-content-available-height,\s*60vh\)/);
  });

  it("scrolls the overflow and contains overscroll", () => {
    assert.match(block, /overflow-y:\s*auto/);
    assert.match(block, /overscroll-behavior:\s*contain/);
  });
});
