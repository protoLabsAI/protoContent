// AppShell.onRailDoubleClick(side, e, id) — an additive public double-click hook on the
// rail icons, mirroring onRailContextMenu. Fires once per native dblclick with the icon's
// id, on both the plain (SurfaceRail) and drag-to-reorder (SortableRail) paths; a single
// click still selects, and no new key handlers are added. happy-dom has no layout, so the
// ResizeObserver/width stubs from app-shell-right-width.test.mjs are reused verbatim.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const window = new Window({ url: "https://ds.test/" });
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
for (const key of ["HTMLElement", "Element", "Node", "Event", "MouseEvent", "MutationObserver"]) globalThis[key] = window[key];
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const srcDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outfile = resolve(srcDir, "../node_modules/.cache/pl-ui-tests/app-shell-rail-doubleclick.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  stdin: {
    contents: 'export { AppShell } from "./app-shell";',
    resolveDir: srcDir,
    loader: "ts",
  },
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const { createElement: h, act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { AppShell } = await import(outfile);

// ── happy-dom layout stub (mirrors app-shell-right-width.test.mjs) ───────────────
const RAIL = 64;
const observers = new Set();
class FakeResizeObserver {
  constructor(callback) {
    this.callback = callback;
  }
  observe() {
    observers.add(this);
  }
  disconnect() {
    observers.delete(this);
  }
}
globalThis.ResizeObserver = FakeResizeObserver;
const has = (el, name) => el.classList.contains(name);
Object.defineProperty(window.HTMLElement.prototype, "clientWidth", {
  configurable: true,
  get() {
    return has(this, "pl-appshell") ? 1200 : 0;
  },
});
Object.defineProperty(window.HTMLElement.prototype, "offsetWidth", {
  configurable: true,
  get() {
    return has(this, "pl-rail") ? RAIL : 0;
  },
});

// Two surfaces per rail so there is always an INACTIVE icon ("<side>2") to target while
// "<side>1" is the active one.
const items = (prefix) => [
  { id: `${prefix}1`, label: `${prefix}1`, icon: null },
  { id: `${prefix}2`, label: `${prefix}2`, icon: null },
];

async function mount({ dnd = false, withDouble = true } = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const selects = [];
  const doubles = [];
  let lastEvent = null;
  const props = {
    leftItems: items("L"),
    rightItems: items("R"),
    bottomItems: items("B"),
    activeLeft: "L1",
    activeRight: "R1",
    activeBottom: "B1",
    onSelect: (side, id) => selects.push([side, id]),
    rightWidth: 360,
    onRightWidthChange: () => {},
    leftContent: "left",
    rightContent: "right",
  };
  if (withDouble) {
    props.onRailDoubleClick = (side, e, id) => {
      lastEvent = e;
      doubles.push([side, id]);
    };
  }
  if (dnd) props.onRailReorder = () => {};
  await act(async () => root.render(h(AppShell, props)));
  return {
    selects,
    doubles,
    event: () => lastEvent,
    btn: (side, label) => {
      const sel =
        side === "left"
          ? ".pl-rail:not(.pl-rail--right):not(.pl-rail--bottom)"
          : side === "right"
          ? ".pl-rail--right"
          : ".pl-rail--bottom";
      const rail = container.querySelector(sel);
      return [...rail.querySelectorAll(".pl-rail__btn")].find((b) => b.getAttribute("aria-label") === label);
    },
    unmount: async () => {
      await act(async () => root.unmount());
      container.remove();
    },
  };
}

const fire = async (el, type) =>
  act(async () => el.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true })));
const keydown = async (el, keyName) =>
  act(async () => el.dispatchEvent(new window.KeyboardEvent("keydown", { key: keyName, bubbles: true, cancelable: true })));

const SIDES = [
  ["left", "L2"],
  ["right", "R2"],
  ["bottom", "B2"],
];

describe("AppShell onRailDoubleClick — non-DnD (SurfaceRail)", () => {
  for (const [side, id] of SIDES) {
    it(`fires once with (${side}, event, id) on a dblclick on the inactive ${side} icon`, async () => {
      const shell = await mount();
      await fire(shell.btn(side, id), "dblclick");
      assert.deepEqual(shell.doubles, [[side, id]]);
      assert.equal(shell.event().type, "dblclick");
      assert.equal(typeof shell.event().preventDefault, "function");
      assert.deepEqual(shell.selects, [], "a dblclick must not select");
      await shell.unmount();
    });
  }

  it("a single click still selects exactly once and never double-fires", async () => {
    const shell = await mount();
    await fire(shell.btn("left", "L2"), "click");
    assert.deepEqual(shell.selects, [["left", "L2"]]);
    assert.deepEqual(shell.doubles, []);
    await shell.unmount();
  });

  it("rail buttons stay native type=button with no key handler", async () => {
    const shell = await mount();
    const btn = shell.btn("left", "L2");
    assert.equal(btn.tagName, "BUTTON");
    assert.equal(btn.getAttribute("type"), "button");
    await keydown(btn, "Enter");
    assert.deepEqual(shell.selects, [], "Enter must not reach onSelect");
    assert.deepEqual(shell.doubles, [], "Enter must not reach onRailDoubleClick");
    await shell.unmount();
  });

  it("is a no-op that throws nothing when onRailDoubleClick is omitted", async () => {
    const shell = await mount({ withDouble: false });
    await fire(shell.btn("right", "R2"), "dblclick");
    assert.deepEqual(shell.doubles, []);
    assert.deepEqual(shell.selects, [], "no stray selects from a dblclick");
    await shell.unmount();
  });
});

describe("AppShell onRailDoubleClick — DnD (SortableRail)", () => {
  for (const [side, id] of SIDES) {
    it(`fires once with the correct side and id on the ${side} rail`, async () => {
      const shell = await mount({ dnd: true });
      await fire(shell.btn(side, id), "dblclick");
      assert.deepEqual(shell.doubles, [[side, id]]);
      assert.equal(shell.event().type, "dblclick");
      await shell.unmount();
    });
  }

  it("keeps the dnd-kit attributes on the button and still single-selects", async () => {
    const shell = await mount({ dnd: true });
    const btn = shell.btn("left", "L2");
    assert.equal(btn.tagName, "BUTTON");
    assert.equal(btn.getAttribute("type"), "button");
    assert.ok(btn.getAttribute("aria-roledescription"), "dnd-kit sortable attributes remain on the button");
    await fire(btn, "click");
    assert.deepEqual(shell.selects, [["left", "L2"]]);
    assert.deepEqual(shell.doubles, []);
    await shell.unmount();
  });
});
