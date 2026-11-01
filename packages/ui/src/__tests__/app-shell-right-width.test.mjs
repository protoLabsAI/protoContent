// protoAgent#4686: AppShell bounds the right column at render time, so a saved width wider
// than the window stays inside it. The stored width is never rewritten by a resize. Pure
// cases run against the helper; the rest mount the real AppShell in happy-dom, which has
// no layout, so the widths it would report are stubbed and ResizeObserver is driven by hand.

import { after, describe, it } from "node:test";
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
for (const key of ["HTMLElement", "Element", "Node", "Event", "MutationObserver"]) globalThis[key] = window[key];
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const srcDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outfile = resolve(srcDir, "../node_modules/.cache/pl-ui-tests/app-shell-right-width.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  stdin: {
    contents: 'export { AppShell } from "./app-shell"; export { boundRightWidth, measureColumnSpan } from "./app-shell-width";',
    resolveDir: srcDir,
    loader: "ts",
  },
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const { createElement: h, act, useState } = await import("react");
const { createRoot } = await import("react-dom/client");
const { renderToString } = await import("react-dom/server");
const { AppShell, boundRightWidth, measureColumnSpan } = await import(outfile);

// ── happy-dom layout stub ───────────────────────────────────────────────────────
const RAIL = 64;
const HANDLE = 5;
const REOPEN = 6;
let viewport = 800;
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

const has = (el, name) => el.classList.contains(name);
const asideWidth = (row) => {
  const aside = row.querySelector(".pl-appshell__col--right");
  return aside ? parseFloat(aside.style.width) || 0 : 0;
};
Object.defineProperty(window.HTMLElement.prototype, "clientWidth", {
  configurable: true,
  get() {
    if (has(this, "pl-appshell")) return viewport;
    if (has(this, "pl-appshell__col--left")) {
      const row = this.parentElement;
      return Math.max(0, measureColumnSpan(row) - asideWidth(row));
    }
    return 0;
  },
});
Object.defineProperty(window.HTMLElement.prototype, "offsetWidth", {
  configurable: true,
  get() {
    if (has(this, "pl-rail")) return RAIL;
    if (has(this, "pl-appshell__handle")) return HANDLE;
    if (has(this, "pl-appshell__reopen")) return REOPEN;
    return 0;
  },
});

const items = (id) => [{ id, label: id, icon: null }];

async function mount({ rightWidth = 884, minLeftWidth = 200, rightCollapsed = false } = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const widths = [];
  const collapses = [];
  function Host() {
    const [width, setWidth] = useState(rightWidth);
    const [right, setRight] = useState(rightCollapsed);
    const [left, setLeft] = useState(false);
    return h(AppShell, {
      leftItems: items("chat"),
      rightItems: items("panel"),
      activeLeft: "chat",
      activeRight: "panel",
      onSelect: () => {},
      rightWidth: width,
      onRightWidthChange: (w) => {
        widths.push(w);
        setWidth(w);
      },
      rightCollapsed: right,
      onCollapse: (c) => {
        collapses.push(["right", c]);
        setRight(c);
      },
      leftCollapsed: left,
      onLeftCollapse: (c) => {
        collapses.push(["left", c]);
        setLeft(c);
      },
      minLeftWidth,
      leftContent: "left",
      rightContent: "right",
    });
  }
  await act(async () => root.render(h(Host)));
  return {
    widths,
    collapses,
    shown: () => parseFloat(container.querySelector(".pl-appshell__col--right").style.width),
    handle: () => container.querySelector(".pl-appshell__handle"),
    unmount: async () => {
      await act(async () => root.unmount());
      container.remove();
    },
  };
}

async function resizeWindow(width) {
  viewport = width;
  await act(async () => {
    for (const o of observers) o.callback([], o);
  });
}

const pointer = (type, clientX) => new window.PointerEvent(type, { bubbles: true, cancelable: true, clientX });

async function press(el, clientX) {
  await act(async () => el.dispatchEvent(pointer("pointerdown", clientX)));
}
async function moveTo(clientX) {
  await act(async () => window.dispatchEvent(pointer("pointermove", clientX)));
}
async function release(clientX) {
  await act(async () => window.dispatchEvent(pointer("pointerup", clientX)));
}
async function key(el, name) {
  await act(async () => el.dispatchEvent(new window.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true })));
}

after(() => {
  delete globalThis.ResizeObserver;
});

describe("boundRightWidth", () => {
  it("bounds a saved width larger than the span so the left keeps its min", () => {
    assert.equal(boundRightWidth(884, 667, 200), 467);
  });
  it("keeps a saved width that fits", () => {
    assert.equal(boundRightWidth(360, 667, 200), 360);
    assert.equal(boundRightWidth(467, 667, 200), 467);
  });
  it("renders the stored width while the span is unknown", () => {
    assert.equal(boundRightWidth(884, 0, 200), 884);
    assert.equal(boundRightWidth(884, Number.NaN, 200), 884);
  });
  it("goes below minRightWidth rather than past the window, stopping at 0", () => {
    assert.equal(boundRightWidth(884, 400, 280), 120);
    assert.equal(boundRightWidth(884, 200, 280), 0);
  });
  it("never floors a smaller width up, so a live collapse drag isn't held open", () => {
    assert.equal(boundRightWidth(40, 667, 200), 40);
    assert.equal(boundRightWidth(0, 667, 200), 0);
  });
});

describe("AppShell right column", () => {
  it("renders the stored width when ResizeObserver is missing, and on the server", async () => {
    delete globalThis.ResizeObserver;
    viewport = 800;
    const shell = await mount();
    assert.equal(shell.shown(), 884);
    await shell.unmount();
    const html = renderToString(
      h(AppShell, {
        leftItems: items("chat"),
        rightItems: items("panel"),
        activeLeft: "chat",
        activeRight: "panel",
        onSelect: () => {},
        rightWidth: 884,
        onRightWidthChange: () => {},
        leftContent: "left",
        rightContent: "right",
      }),
    );
    assert.match(html, /width:884px/);
  });

  it("fits the window on mount and restores the saved width on widening, without writing it", async () => {
    globalThis.ResizeObserver = FakeResizeObserver;
    viewport = 800;
    const shell = await mount();
    assert.equal(shell.shown(), 467); // 800 - 133 of chrome - 200 of left
    await resizeWindow(700);
    assert.equal(shell.shown(), 367);
    await resizeWindow(1400);
    assert.equal(shell.shown(), 884);
    assert.deepEqual(shell.widths, [], "a resize must never reach onRightWidthChange");
    await shell.unmount();
    assert.equal(observers.size, 0, "the observer is disconnected on unmount");
  });

  it("reports the bounded width on the separator", async () => {
    globalThis.ResizeObserver = FakeResizeObserver;
    viewport = 800;
    const shell = await mount();
    assert.equal(shell.handle().getAttribute("aria-valuenow"), "467");
    await shell.unmount();
  });

  it("re-measures when a collapsed panel opens, with no row resize to trigger it", async () => {
    globalThis.ResizeObserver = FakeResizeObserver;
    viewport = 800;
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    let open;
    function Host() {
      const [collapsed, setCollapsed] = useState(true);
      open = () => setCollapsed(false);
      return h(AppShell, {
        leftItems: items("chat"),
        rightItems: items("panel"),
        activeLeft: "chat",
        activeRight: "panel",
        onSelect: () => {},
        rightWidth: 884,
        onRightWidthChange: () => {},
        rightCollapsed: collapsed,
        minLeftWidth: 200,
        leftContent: "left",
        rightContent: "right",
      });
    }
    await act(async () => root.render(h(Host)));
    await act(async () => open());
    assert.equal(parseFloat(container.querySelector(".pl-appshell__col--right").style.width), 467);
    await act(async () => root.unmount());
    container.remove();
  });

  it("starts a drag from the width on screen, not the stored one", async () => {
    globalThis.ResizeObserver = FakeResizeObserver;
    viewport = 800;
    const shell = await mount();
    await press(shell.handle(), 500);
    assert.equal(shell.shown(), 467, "a press alone must not lift the bound");
    await moveTo(510);
    assert.deepEqual(shell.widths, [457]);
    assert.equal(shell.shown(), 457);
    await release(510);
    assert.equal(shell.widths.at(-1), 457);
    await shell.unmount();
  });

  it("keeps the saved width through a press and release with no drag", async () => {
    globalThis.ResizeObserver = FakeResizeObserver;
    viewport = 800;
    const shell = await mount();
    await press(shell.handle(), 500);
    await release(500);
    assert.deepEqual(shell.widths, []);
    assert.deepEqual(shell.collapses, []);
    await resizeWindow(1400);
    assert.equal(shell.shown(), 884);
    await shell.unmount();
  });

  it("resizes by keyboard from the width on screen", async () => {
    globalThis.ResizeObserver = FakeResizeObserver;
    viewport = 800;
    const shell = await mount();
    await key(shell.handle(), "ArrowLeft");
    assert.deepEqual(shell.widths, [], "growing at the bound moves nothing, so nothing is written");
    await key(shell.handle(), "ArrowRight");
    assert.deepEqual(shell.widths, [451]);
    assert.equal(shell.shown(), 451);
    await shell.unmount();
  });

  it("still collapses the right when dragged in, from a bounded width", async () => {
    globalThis.ResizeObserver = FakeResizeObserver;
    viewport = 800;
    const shell = await mount();
    await press(shell.handle(), 200);
    await moveTo(660);
    assert.equal(shell.shown(), 7, "a live drag goes below the min toward the edge");
    await release(660);
    assert.deepEqual(shell.collapses, [["right", true]]);
    await shell.unmount();
  });

  it("still collapses the left when overdragged, letting it pass its min during the drag", async () => {
    globalThis.ResizeObserver = FakeResizeObserver;
    viewport = 1400;
    const shell = await mount({ rightWidth: 400 });
    await press(shell.handle(), 900);
    await moveTo(100);
    assert.equal(shell.shown(), 1200, "a live drag isn't held at the left column's min");
    await release(100);
    assert.deepEqual(shell.collapses, [["left", true]]);
    await shell.unmount();
  });
});
