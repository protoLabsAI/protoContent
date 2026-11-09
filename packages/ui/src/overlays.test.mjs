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

describe("Drawer side variants", () => {
  for (const side of ["left", "right", "top", "bottom"]) {
    it(`side="${side}" renders a portaled sheet tagged pl-drawer--${side}`, async () => {
      await render(h(Drawer, { open: true, side, title: "Panel" }, "body"));
      const sheet = document.querySelector(".pl-drawer");
      assert.ok(sheet, `side="${side}" should render a drawer`);
      assert.equal(sheet.classList.contains(`pl-drawer--${side}`), true, `should carry pl-drawer--${side}`);
      // Still portaled to <body> and modal — the top/bottom sheets reuse Dialog's plumbing.
      const overlay = document.querySelector(".pl-overlay--drawer");
      assert.equal(overlay.parentElement === document.body, true, "overlay should be a direct child of <body>");
      assert.equal(sheet.getAttribute("aria-modal"), "true", "sheet should be aria-modal");
    });
  }

  it("a bottom sheet's `size` sets its height (the slide-axis extent), not width", async () => {
    await render(h(Drawer, { open: true, side: "bottom", size: 300, title: "Sheet" }, "body"));
    const sheet = document.querySelector(".pl-drawer");
    assert.equal(sheet.style.height, "300px", "vertical drawer's size maps to height");
    assert.equal(sheet.style.width, "", "vertical drawer should not pin width from size");
  });

  it("a right drawer's `size` sets its width", async () => {
    await render(h(Drawer, { open: true, side: "right", size: 360, title: "Panel" }, "body"));
    const sheet = document.querySelector(".pl-drawer");
    assert.equal(sheet.style.width, "360px", "horizontal drawer's size maps to width");
  });
});

// Work view B4 (protoAgent#4955): an opt-in `fullScreen` prop for a full-screen top/bottom
// sheet. The class mapping is the contract — `fullScreen` adds `pl-drawer--full` alongside
// the side modifier AND drops the inline extent (so the CSS 100dvh / env-inset rule, pinned
// in ui-css/styles/overlays.test.mjs, is what sizes it). Omitted, markup is byte-for-byte
// unchanged.
describe("Drawer fullScreen prop (protoAgent#4955)", () => {
  it("fullScreen adds pl-drawer--full alongside pl-drawer--bottom", async () => {
    await render(h(Drawer, { open: true, side: "bottom", fullScreen: true, title: "Sheet" }, "body"));
    const sheet = document.querySelector(".pl-drawer");
    assert.ok(sheet, "fullScreen should render a drawer");
    assert.equal(sheet.classList.contains("pl-drawer--full"), true, "fullScreen should add the --full modifier");
    assert.equal(sheet.classList.contains("pl-drawer--bottom"), true, "the side modifier still rides the sheet");
  });

  it("fullScreen ignores `size` — the sheet has no inline height or width", async () => {
    await render(h(Drawer, { open: true, side: "bottom", fullScreen: true, size: 300, title: "Sheet" }, "body"));
    const sheet = document.querySelector(".pl-drawer");
    assert.equal(sheet.style.height, "", "fullScreen must not pin an inline height from size");
    assert.equal(sheet.style.width, "", "fullScreen must not pin an inline width");
  });

  it("omitting fullScreen adds no modifier (markup unchanged)", async () => {
    await render(h(Drawer, { open: true, side: "bottom", title: "Sheet" }, "body"));
    const sheet = document.querySelector(".pl-drawer");
    assert.equal(sheet.classList.contains("pl-drawer--full"), false, "omitting fullScreen must not add --full");
  });
});

// #523 part 2: an opt-in body-padding variant. The class mapping is the contract —
// `roomy` adds `pl-dialog__body--roomy`, `none` adds `pl-dialog__body--flush`, and
// `default`/omitted add neither so existing consumers are byte-for-byte unchanged.
describe("Dialog padding prop maps to body modifier classes", () => {
  it('padding="roomy" adds pl-dialog__body--roomy', async () => {
    await render(h(Dialog, { open: true, title: "Roomy", padding: "roomy" }, "body"));
    const body = document.querySelector(".pl-dialog__body");
    assert.ok(body, "dialog body should render");
    assert.equal(body.classList.contains("pl-dialog__body--roomy"), true, "roomy should add the --roomy modifier");
    assert.equal(body.classList.contains("pl-dialog__body--flush"), false, "roomy must not add --flush");
  });

  it('padding="none" adds pl-dialog__body--flush', async () => {
    await render(h(Dialog, { open: true, title: "Flush", padding: "none" }, "body"));
    const body = document.querySelector(".pl-dialog__body");
    assert.equal(body.classList.contains("pl-dialog__body--flush"), true, "none should add the --flush modifier");
    assert.equal(body.classList.contains("pl-dialog__body--roomy"), false, "none must not add --roomy");
  });

  it('padding="default" adds no modifier (markup unchanged)', async () => {
    await render(h(Dialog, { open: true, title: "Default", padding: "default" }, "body"));
    const body = document.querySelector(".pl-dialog__body");
    assert.equal(body.className, "pl-dialog__body", "default should carry only the base class");
  });

  it("omitting padding adds no modifier (markup unchanged)", async () => {
    await render(h(Dialog, { open: true, title: "Omitted" }, "body"));
    const body = document.querySelector(".pl-dialog__body");
    assert.equal(body.className, "pl-dialog__body", "omitting padding should carry only the base class");
  });
});

// DS-503: an opt-in Dialog `height` prop. The class mapping is the contract — `tall`
// tags the dialog `pl-dialog--tall`, `fill` tags it `pl-dialog--fill`, and BOTH also tag
// the body `pl-dialog__body--fill` (the flex-column, min-height:0, scrolling body). The
// default `content`/omitted adds nothing on either node, so today's dialog is byte-for-byte
// unchanged. The actual height values (min(90dvh,1000px), the viewport cap) live in the CSS
// partial + plugin-kit.css and are pinned by ui-css/styles/overlays.test.mjs.
describe("Dialog height prop maps to root + body modifier classes (DS-503)", () => {
  it('height="tall" tags the dialog pl-dialog--tall and its body pl-dialog__body--fill', async () => {
    await render(h(Dialog, { open: true, title: "Tall", height: "tall" }, "body"));
    const dialog = document.querySelector(".pl-dialog");
    const body = document.querySelector(".pl-dialog__body");
    assert.ok(dialog, "dialog should render");
    assert.equal(dialog.classList.contains("pl-dialog--tall"), true, "tall should add the --tall modifier");
    assert.equal(dialog.classList.contains("pl-dialog--fill"), false, "tall must not add --fill");
    assert.equal(body.classList.contains("pl-dialog__body--fill"), true, "tall should give the body the --fill modifier");
  });

  it('height="fill" tags the dialog pl-dialog--fill and its body pl-dialog__body--fill', async () => {
    await render(h(Dialog, { open: true, title: "Fill", height: "fill" }, "body"));
    const dialog = document.querySelector(".pl-dialog");
    const body = document.querySelector(".pl-dialog__body");
    assert.equal(dialog.classList.contains("pl-dialog--fill"), true, "fill should add the --fill modifier");
    assert.equal(dialog.classList.contains("pl-dialog--tall"), false, "fill must not add --tall");
    assert.equal(body.classList.contains("pl-dialog__body--fill"), true, "fill should give the body the --fill modifier");
  });

  it('height="content" adds no height modifier on the dialog or its body (markup unchanged)', async () => {
    await render(h(Dialog, { open: true, title: "Content", height: "content" }, "body"));
    const dialog = document.querySelector(".pl-dialog");
    const body = document.querySelector(".pl-dialog__body");
    assert.equal(dialog.classList.contains("pl-dialog--tall"), false, "content must not add --tall");
    assert.equal(dialog.classList.contains("pl-dialog--fill"), false, "content must not add --fill");
    assert.equal(body.className, "pl-dialog__body", "content should leave the body with only the base class");
  });

  it("omitting height adds no height modifier (default is pixel-identical to today)", async () => {
    await render(h(Dialog, { open: true, title: "Omitted" }, "body"));
    const dialog = document.querySelector(".pl-dialog");
    const body = document.querySelector(".pl-dialog__body");
    assert.equal(dialog.className, "pl-dialog", "omitting height should leave the dialog with only the base class");
    assert.equal(body.className, "pl-dialog__body", "omitting height should leave the body with only the base class");
  });
});

// protoAgent#4955: an opt-in Dialog `size` prop for near-full-screen app views. The class
// mapping is the contract — `wide` tags the dialog `pl-dialog--wide`; the default `default`/
// omitted adds nothing, so today's dialog is byte-for-byte unchanged. It composes with
// `height="fill"` (both classes ride the root), and an explicit `width` prop still wins as the
// inline width. The actual width value (100dvw less the --pl-space-4 gutter) lives in the CSS
// partial + plugin-kit.css and is pinned by ui-css/styles/overlays.test.mjs.
describe("Dialog size prop maps to a root modifier class (protoAgent#4955)", () => {
  it('size="wide" tags the dialog pl-dialog--wide', async () => {
    await render(h(Dialog, { open: true, title: "Wide", size: "wide" }, "body"));
    const dialog = document.querySelector(".pl-dialog");
    assert.ok(dialog, "dialog should render");
    assert.equal(dialog.classList.contains("pl-dialog--wide"), true, "wide should add the --wide modifier");
  });

  it('size="default" adds no size modifier (markup unchanged)', async () => {
    await render(h(Dialog, { open: true, title: "Default", size: "default" }, "body"));
    const dialog = document.querySelector(".pl-dialog");
    assert.equal(dialog.className, "pl-dialog", "default should leave the dialog with only the base class");
  });

  it("omitting size adds no size modifier (markup unchanged)", async () => {
    await render(h(Dialog, { open: true, title: "Omitted" }, "body"));
    const dialog = document.querySelector(".pl-dialog");
    assert.equal(dialog.classList.contains("pl-dialog--wide"), false, "omitting size must not add --wide");
  });

  it('size="wide" and height="fill" carry both modifiers together', async () => {
    await render(h(Dialog, { open: true, title: "Wide fill", size: "wide", height: "fill" }, "body"));
    const dialog = document.querySelector(".pl-dialog");
    assert.equal(dialog.classList.contains("pl-dialog--wide"), true, "should carry --wide");
    assert.equal(dialog.classList.contains("pl-dialog--fill"), true, "should carry --fill");
  });

  it("an explicit width prop is still applied as the inline width", async () => {
    await render(h(Dialog, { open: true, title: "Fixed", size: "wide", width: 640 }, "body"));
    const dialog = document.querySelector(".pl-dialog");
    assert.equal(dialog.style.width, "640px", "an explicit width wins as the inline width");
    assert.equal(dialog.classList.contains("pl-dialog--wide"), true, "the --wide class still rides the root");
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
