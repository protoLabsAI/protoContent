// Width-bounding for AppShell's right column (protoAgent#4686). The panel renders
// at the stored `rightWidth` only while the row can hold it; a ResizeObserver
// measures the row's available span and the right column renders at
// `min(rightWidth, span − minLeftWidth)` so its edge + the right rail never run
// off-screen and the main column never drops to 0px. Crucially the STORE is never
// re-clamped by a resize — AppShell is controlled and keeps stored widths verbatim.
//
// Same harness shape as theming.test.tsx: node --test can't parse TSX, so the
// sibling app-shell-width.test.mjs shim esbuild-compiles this file and imports the
// bundle; the test() blocks register against that runner. react/react-dom stay
// external so the suite and the component share one React instance. happy-dom does
// no layout (clientWidth/offsetWidth are 0), so the span is driven through a MOCKED
// ResizeObserver whose callback we fire with a chosen row width; with zero-width
// chrome the measured span equals the width we feed it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { act } from "react";
import { Window } from "happy-dom";

import type { AppShellProps } from "../app-shell";

// ── DOM globals (must exist before react-dom/client loads, hence dynamic imports
// below — static imports would hoist above this setup) ─────────────────────────
const win = new Window({ url: "https://ds.test/" });
const g = globalThis as any;
g.window = win;
g.document = win.document;
Object.defineProperty(globalThis, "navigator", { value: win.navigator, configurable: true });
for (const key of ["HTMLElement", "Node", "Event", "KeyboardEvent", "PointerEvent", "MouseEvent"]) {
  g[key] = (win as any)[key];
}
g.IS_REACT_ACT_ENVIRONMENT = true;

// ── Mock ResizeObserver — record instances, let a test fire the callback ────────
class MockResizeObserver {
  static instances: MockResizeObserver[] = [];
  cb: ResizeObserverCallback;
  el: Element | null = null;
  disconnected = false;
  constructor(cb: ResizeObserverCallback) {
    this.cb = cb;
    MockResizeObserver.instances.push(this);
  }
  observe(el: Element) {
    this.el = el;
  }
  unobserve() {}
  disconnect() {
    this.disconnected = true;
  }
}
g.ResizeObserver = MockResizeObserver;

const { createRoot } = await import("react-dom/client");
const { AppShell } = await import("../app-shell");

type Calls = { width: number[]; collapse: boolean[]; leftCollapse: boolean[] };

// minLeftWidth = minRightWidth = 280 so the arithmetic reads cleanly; a stored
// right of 600 is wider than the span in every "bounded"/"collapse" case below.
async function mount(t: any, props: Partial<AppShellProps> = {}) {
  MockResizeObserver.instances = [];
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const calls: Calls = { width: [], collapse: [], leftCollapse: [] };
  const full: AppShellProps = {
    leftItems: [{ id: "chat", label: "Chat", icon: <svg /> }],
    rightItems: [{ id: "insp", label: "Inspector", icon: <svg /> }],
    // A stable ref (built once per mount). The shell re-syncs rail order from the item
    // lists each render; the component now defaults `bottomItems` to a shared constant,
    // but the harness pins its own list so a mount never risks the re-render loop.
    bottomItems: [],
    activeLeft: "chat",
    activeRight: "insp",
    onSelect: () => {},
    leftContent: <div data-testid="left">left</div>,
    rightContent: <div data-testid="right">right</div>,
    rightWidth: 600,
    onRightWidthChange: (w) => calls.width.push(w),
    onCollapse: (c) => calls.collapse.push(c),
    onLeftCollapse: (c) => calls.leftCollapse.push(c),
    minRightWidth: 280,
    maxRightWidth: 720,
    minLeftWidth: 280,
    ...props,
  };
  await act(async () => root.render(<AppShell {...full} />));
  t.after(async () => {
    await act(async () => root.unmount());
    container.remove();
  });
  const latest = () => MockResizeObserver.instances[MockResizeObserver.instances.length - 1];
  const handle = () => container.querySelector(".pl-appshell__handle");
  return {
    container,
    calls,
    // Fire the observed row at `width`; zero-width chrome ⇒ measured span == width.
    resize: async (width: number) =>
      act(async () =>
        latest().cb(
          [{ contentRect: { width } as DOMRectReadOnly, borderBoxSize: [{ inlineSize: width, blockSize: 0 }] } as any],
          latest() as any,
        ),
      ),
    handle,
    rightCol: () => container.querySelector(".pl-appshell__col--right") as HTMLElement | null,
    reopenRight: () => container.querySelector(".pl-appshell__reopen--right"),
    // The width the panel actually renders at (and what the handle reports).
    rendered: () => {
      const h = handle();
      return h ? Number(h.getAttribute("aria-valuenow")) : null;
    },
  };
}

test("a stored width wider than the span renders bounded, and the store is NOT re-clamped", async (t) => {
  const ui = await mount(t);
  // Span 760 with minLeftWidth 280 ⇒ effective = min(600, 480) = 480. Left keeps 280.
  await ui.resize(760);
  assert.equal(ui.rendered(), 480, "handle reports the effective (bounded) width");
  assert.equal(ui.rightCol()!.style.width, "480px", "right column renders at the bounded width");
  assert.equal(ui.rightCol()!.style.flexBasis, "480px");
  // A resize NEVER writes the store (stored rightWidth stays verbatim).
  assert.deepEqual(ui.calls.width, [], "no width callback fired by a resize");
  assert.deepEqual(ui.calls.collapse, [], "not collapsed — effective (480) ≥ minRightWidth");
});

test("widening the span back restores the stored width, still without touching the store", async (t) => {
  const ui = await mount(t);
  await ui.resize(760);
  assert.equal(ui.rendered(), 480);
  // Span 1200 ⇒ min(600, 920) = 600 = the stored width, rendered verbatim.
  await ui.resize(1200);
  assert.equal(ui.rendered(), 600, "stored width is rendered once the window is wide enough");
  assert.equal(ui.rightCol()!.style.width, "600px");
  assert.deepEqual(ui.calls.width, [], "no width callback across either resize");
  assert.deepEqual(ui.calls.collapse, []);
});

test("a span below minLeft+minRight hides the right panel without a strip or a store write", async (t) => {
  const ui = await mount(t);
  // Span 500 ⇒ min(600, 220) = 220 < minRightWidth (280) ⇒ render collapsed.
  await ui.resize(500);
  assert.equal(ui.rightCol(), null, "right panel is not rendered (collapse fallback)");
  assert.equal(ui.handle(), null, "no resize handle while collapsed");
  // The store is still OPEN (rightCollapsed is false) — this is a width-forced hide, not a
  // user collapse. A reopen strip here could not reopen (no room for both mins) and its
  // gesture would corrupt the stored width, so none is shown; the panel returns on its own.
  assert.equal(ui.reopenRight(), null, "no reopen strip for a width-forced hide (store still open)");
  assert.deepEqual(ui.calls.collapse, [], "store collapse flag is NOT written");
  assert.deepEqual(ui.calls.width, [], "store width is NOT written");
});

test("a width-forced hide never writes the store, and widening restores the stored width", async (t) => {
  const ui = await mount(t);
  // Narrow enough that even the bounded width is below minRightWidth ⇒ the panel hides,
  // but the store stays open at its stored 600 (the exact state protoAgent#4686 broke).
  await ui.resize(500);
  assert.equal(ui.rightCol(), null, "panel hidden while there is no room");
  assert.equal(ui.reopenRight(), null, "no store-mutating reopen strip in this state");
  // Widen past minLeft+minRight ⇒ the stored 600 renders again, bounded only by the span.
  await ui.resize(1200);
  assert.equal(ui.rendered(), 600, "stored width restored verbatim once the window fits it");
  assert.deepEqual(ui.calls.width, [], "the whole narrow→wide cycle never wrote the store");
  assert.deepEqual(ui.calls.collapse, [], "and never toggled collapse");
});

test("a genuine store collapse still shows a working reopen strip", async (t) => {
  // A user collapse (rightCollapsed) with plenty of room is NOT a width-forced hide — the
  // reopen strip must still render and still reopen, so the fix above didn't over-remove it.
  const ui = await mount(t, { rightCollapsed: true });
  await ui.resize(1200);
  const strip = ui.reopenRight();
  assert.ok(strip, "the reopen strip renders for a real (store) collapse");
  await act(async () => strip!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
  assert.deepEqual(ui.calls.collapse, [false], "Enter on the strip reopens the collapsed panel");
});

test("a grow keypress at the bound does not overwrite the stored width; a shrink does", async (t) => {
  const ui = await mount(t);
  await ui.resize(760); // bounded: rendered 480, stored 600
  // happy-dom does no layout, so pin the left column's width to its 280 min — then the
  // shared span (480 + 280 = 760) matches the measured span and the bound is real.
  const leftCol = ui.container.querySelector(".pl-appshell__col--left")!;
  Object.defineProperty(leftCol, "clientWidth", { configurable: true, get: () => 280 });
  const handle = ui.handle()!;
  // ArrowLeft grows the right column, but it is already at the span's limit (480) — the
  // keypress moves nothing, so the stored width must stay untouched.
  await act(async () => handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })));
  assert.deepEqual(ui.calls.width, [], "a grow keypress at the bound writes nothing");
  // ArrowRight shrinks the right column — a real move, so it commits the new width.
  await act(async () => handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
  assert.deepEqual(ui.calls.width, [464], "a shrink keypress writes the new (smaller) width");
});

test("omitting bottomItems uses the stable default and does not loop the re-sync effect", async (t) => {
  // A fresh `[]` default per render would change propOrder every render and spin the
  // rail-order re-sync effect until React throws "Maximum update depth exceeded". The
  // shared NO_RAIL_ITEMS default keeps it stable — mounting without the prop must not throw.
  const ui = await mount(t, { bottomItems: undefined });
  await ui.resize(760);
  assert.equal(ui.rendered(), 480, "shell renders normally with the default bottomItems");
});

test("drag-to-collapse still fires, starting from the effective width", async (t) => {
  const ui = await mount(t);
  await ui.resize(760); // right shown at the bounded 480; handle present
  const handle = ui.handle()!;
  assert.ok(handle, "handle present while the right panel is shown");
  // Pointer down at the panel's effective edge (480), then release far to the right
  // so the right column is dragged below its collapse threshold.
  await act(async () =>
    handle.dispatchEvent(new PointerEvent("pointerdown", { clientX: 480, bubbles: true })),
  );
  await act(async () =>
    window.dispatchEvent(new PointerEvent("pointerup", { clientX: 960, bubbles: true })),
  );
  assert.deepEqual(ui.calls.collapse, [true], "drag past the threshold collapses the right side");
});

test("overdragging the divider the other way still collapses the LEFT side (bound lifts mid-drag)", async (t) => {
  const ui = await mount(t);
  await ui.resize(760); // right bounded to 480, left at its 280 min
  const handle = ui.handle()!;
  // Grow the right past the span by dragging the handle left — with the bound still
  // clamped this would freeze at minLeftWidth; the drag exemption lets the left shrink
  // into its overdrag-collapse zone.
  await act(async () =>
    handle.dispatchEvent(new PointerEvent("pointerdown", { clientX: 480, bubbles: true })),
  );
  await act(async () =>
    window.dispatchEvent(new PointerEvent("pointermove", { clientX: 280, bubbles: true })),
  );
  await act(async () =>
    window.dispatchEvent(new PointerEvent("pointerup", { clientX: 280, bubbles: true })),
  );
  assert.deepEqual(ui.calls.leftCollapse, [true], "left overdrag-collapse still fires");
});

test("a no-op press on a bounded handle never overwrites the stored width", async (t) => {
  const ui = await mount(t);
  await ui.resize(760); // bounded: rendered 480, stored 600
  const handle = ui.handle()!;
  // Grab and release without moving — the bounded width (480) must not be committed
  // over the stored 600, or widening the window would no longer restore the user's size.
  await act(async () =>
    handle.dispatchEvent(new PointerEvent("pointerdown", { clientX: 480, bubbles: true })),
  );
  await act(async () =>
    window.dispatchEvent(new PointerEvent("pointerup", { clientX: 480, bubbles: true })),
  );
  assert.deepEqual(ui.calls.width, [], "no width written by a bare press");
  assert.deepEqual(ui.calls.collapse, [], "no collapse written by a bare press");
  assert.equal(ui.rendered(), 480, "panel still renders at the bounded width");
});
