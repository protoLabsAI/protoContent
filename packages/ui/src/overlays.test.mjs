// Behavioral tests for the modal overlays (Dialog / Drawer / Lightbox) — specifically
// that they portal to <body> rather than rendering in place (#463). Same harness shape
// as markdown-image.test.mjs: compile src/overlays.tsx with esbuild (packages external
// — same react instance as the test), drive it with react-dom/client inside happy-dom,
// under the existing node --test runner.
//
// The regression this pins: a dialog opened from inside a scoped surface used to be a
// DOM descendant of it, so the surface's scope-local `.pl-dialog__*` rules applied to
// *every* nested dialog too (protoAgent#2019 — Add Delegate rendered at 0 padding,
// overflow hidden, forced 80vh). Portalling puts overlays out of reach of scoped CSS.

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
const outfile = resolve(__dirname, "../node_modules/.cache/pl-ui-tests/overlays.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "overlays.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Dialog, Drawer, Lightbox } = await import(outfile);

const h = React.createElement;

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

/** Render `ui` inside a scoped surface — the shape that triggered protoAgent#2019. */
async function render(ui) {
  const container = document.createElement("div");
  container.className = "settings-overlay";
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));
  mounts.push({ root, container });
  return container;
}

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("modal overlays portal to <body>", () => {
  for (const [name, ui] of [
    ["Dialog", h(Dialog, { open: true, title: "Add Delegate" }, "body")],
    ["Drawer", h(Drawer, { open: true, title: "Panel" }, "body")],
    ["Lightbox", h(Lightbox, { open: true, src: "https://ds.test/pic.png", alt: "A chart" })],
  ]) {
    it(`${name} renders outside the scoped surface it was opened from`, async () => {
      const surface = await render(ui);
      const overlay = document.querySelector(".pl-overlay");

      // Assert on primitives, never on DOM nodes: a failed assert.equal(node, node)
      // sends node:assert's diff printer into a happy-dom tree and hangs the runner.
      assert.ok(overlay, `${name} should render an overlay`);
      assert.equal(overlay.parentElement === document.body, true, "overlay should be a direct child of <body>");
      assert.equal(surface.contains(overlay), false, "overlay must not be a descendant of the scoped surface");
    });
  }

  it("Dialog closed renders nothing into <body>", async () => {
    await render(h(Dialog, { open: false, title: "Add Delegate" }, "body"));
    assert.ok(document.querySelector(".pl-overlay") === null, "a closed Dialog should render no overlay");
  });

  it("Dialog unmounts its portal, leaving no orphan in <body>", async () => {
    await render(h(Dialog, { open: true, title: "Add Delegate" }, "body"));
    assert.ok(document.querySelector(".pl-overlay"), "Dialog should render an overlay while open");

    const mount = mounts.pop(); // popped: this test unmounts it itself, afterEach must not repeat
    await act(async () => mount.root.unmount());
    assert.ok(document.querySelector(".pl-overlay") === null, "portal should be cleaned up on unmount");
  });
});

describe("scoped surface styles no longer reach nested overlays (protoAgent#2019)", () => {
  it("a surface styling .pl-dialog__body does not restyle a dialog opened from within it", async () => {
    // The exact consumer rule that caused the bug: a descendant selector, intended for
    // the surface's own dialog body, at (0,2,0) — it beat the app default at (0,1,0).
    const style = document.createElement("style");
    style.textContent = `
      .pl-dialog__body { padding: 24px; overflow: auto; }
      .settings-overlay .pl-dialog__body { padding: 0px; overflow: hidden; height: 80vh; }
    `;
    document.head.appendChild(style);

    await render(h(Dialog, { open: true, title: "Add Delegate" }, "body"));
    const body = document.querySelector(".pl-dialog__body");
    const css = getComputedStyle(body);

    assert.equal(css.padding, "24px", "should keep the app default padding, not the surface's 0");
    assert.equal(css.overflow, "auto", "should still scroll, not inherit overflow:hidden");
    assert.notEqual(css.height, "80vh", "should be content-sized, not forced to the surface's 80vh");

    style.remove();
  });
});
