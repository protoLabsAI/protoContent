// Behavioral tests for Menu (#502, card 1/2): the top-level DropdownMenu.Content
// merges an optional `className` alongside `pl-menu`, and the base `.pl-menu` rule
// carries the height cap that stops a long menu running off the viewport. Same harness
// shape as overlays.test.mjs — compile src/menu.tsx with esbuild (packages external so
// Radix shares the test's react instance), drive it with react-dom/client in happy-dom.

import { describe, it, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, buildSync } from "esbuild";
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
// Touch tap-to-open (protoAgent#4534) drives the trigger with real PointerEvents carrying a
// pointerType; React reads nativeEvent.pointerType from these.
globalThis.PointerEvent = window.PointerEvent;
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
const cacheDir = resolve(__dirname, "../node_modules/.cache/pl-ui-tests");
mkdirSync(cacheDir, { recursive: true });

// The scoped-theme portal boundary (and its React context, #609 D) is ONE shared module in
// the real package. The two bundles below (public ./menu and private
// ./navigation-menu.internal) are compiled separately to mirror how each is imported, but a
// React context only connects provider and consumer when both reference the SAME module
// instance. Build the boundary ONCE and externalize it from both bundles so they share that
// single instance — exactly as the single package build does — rather than each inlining its
// own copy (which would give NavigationMenu's provider and the public MenuSub's consumer two
// distinct contexts, silently falling back the shared-container wiring in the nav composition).
const scopedPortalBundle = resolve(cacheDir, "scoped-theme-portal.internal.bundle.mjs");
buildSync({
  entryPoints: [resolve(__dirname, "scoped-theme-portal.internal.ts")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile: scopedPortalBundle,
});
// Rewrite every `./scoped-theme-portal.internal` import to the shared bundle above so both
// bundles resolve to one module instance at runtime (both sit in the same cache dir).
const shareScopedPortal = {
  name: "share-scoped-theme-portal",
  setup(build) {
    build.onResolve({ filter: /scoped-theme-portal\.internal$/ }, () => ({
      path: "./scoped-theme-portal.internal.bundle.mjs",
      external: true,
    }));
  },
};

const outfile = resolve(cacheDir, "menu.bundle.mjs");
await build({
  entryPoints: [resolve(__dirname, "menu.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  plugins: [shareScopedPortal],
  outfile,
});

// Private radio composition (navigation-menu.internal, protoContent#609 foundation A).
// Bundled from its own entry — it is NOT a public export (no `exports` entry, not in any
// barrel), so the test imports it exactly as the package's own src would. MenuSub /
// MenuSeparator come from the public ./menu bundle: ordinary management rows reuse the
// existing components rather than a new private one. Radix stays external so it shares
// the test's single React instance (same reason as the Menu bundle above); the shared
// scoped-theme-portal plugin keeps its portal context identical to ./menu's.
const navOutfile = resolve(cacheDir, "navigation-menu.internal.bundle.mjs");
await build({
  entryPoints: [resolve(__dirname, "navigation-menu.internal.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  plugins: [shareScopedPortal],
  outfile: navOutfile,
});

// First navigation CONSUMER (protoContent#609, ds-z33): the public TabBar's responsive collapsed
// branch now opens the private radio NavigationMenu + management MenuSubs instead of a native
// <select>. Bundle the public ./navigation entry exactly as the package ships it — relative
// imports (./menu, ./navigation-menu.internal, ./forms, ./primitives) inline, packages external
// so Radix/React/dnd-kit share the test's single instances, and the shared scoped-theme-portal
// plugin keeps its portal context identical to the other bundles (so the switcher's submenus
// inherit the published in-scope container).
const tabbarOutfile = resolve(cacheDir, "navigation.bundle.mjs");
await build({
  entryPoints: [resolve(__dirname, "navigation.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  plugins: [shareScopedPortal],
  outfile: tabbarOutfile,
});

// TabBar's drag-end reorder, extracted to a module-private helper (tabbar-reorder.internal) so
// the pinned-first reordering contract is unit-testable without driving a full pointer drag
// through dnd-kit in a layout-less DOM. Bundled on its own; @dnd-kit/sortable stays external.
const reorderOutfile = resolve(cacheDir, "tabbar-reorder.internal.bundle.mjs");
await build({
  entryPoints: [resolve(__dirname, "tabbar-reorder.internal.ts")],
  bundle: true,
  packages: "external",
  format: "esm",
  outfile: reorderOutfile,
});

// DropdownSelect (./forms) shares the touch tap-to-open helper the public Menu uses
// (protoAgent#4534). Bundle it the same way — our own src inlined (the ./touch-trigger.internal
// helper included), packages external so Radix/React share the test's single instances.
const formsOutfile = resolve(cacheDir, "forms.touch.bundle.mjs");
await build({
  entryPoints: [resolve(__dirname, "forms.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile: formsOutfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Menu, MenuItem } = await import(outfile);
const { MenuSub, MenuSeparator, MenuLabel } = await import(outfile);
const { MenuGroup, MenuFilter } = await import(outfile);
const { NavigationMenu, RadioGroup, RadioItem, useEditorHandoff, RenameMenuItem } = await import(navOutfile);
// The public navigation consumers (TabBar ds-z33; Tabs + SideNav ds-o0k) + the server renderer
// for the byte-identity proof. All three are bundled from the same ./navigation entry above.
const { TabBar, Tabs, SideNav } = await import(tabbarOutfile);
const { DropdownSelect } = await import(formsOutfile);
const { reorderUnpinned } = await import(reorderOutfile);
const { renderToStaticMarkup } = await import("react-dom/server");
// The forwarding helper is exercised directly (below) against a fake real-browser computed
// style, because happy-dom exposes NO custom properties on getComputedStyle — see that block.
const { collectScopedTokenOverrides } = await import(scopedPortalBundle);
// Raw Radix (the SAME instance the bundles externalize — Node caches by resolved path, so the
// Sub context connects) to compose a BARE MenuSub with no scoped provider, for the clip test.
const RDropdown = await import("@radix-ui/react-dropdown-menu");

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

// ── Private radio composition behavior (navigation-menu.internal, #609 foundation A) ─
// These drive the real composition through Radix in happy-dom. Radix owns navigation,
// roving focus, typeahead and selection — the tests assert the resulting focus/selection
// contract, NOT a reimplementation. Notes on the environment:
//   • Selecting a row closes the menu (Radix's onClose); a test that needs to observe the
//     checked row afterwards re-opens via the imperative handle.
//   • Radix accumulates the typeahead buffer for ~1s, so each typeahead search runs on a
//     fresh menu (its own searchRef) rather than waiting out the real timer.
//   • Node equality is asserted on booleans (`a === b`), never by passing DOM nodes to
//     assert.equal — a failed node diff hangs node:assert's printer in the DOM tree.
//   • happy-dom does not compute the AT accessible name, so name exclusion is pinned via
//     the aria-hidden decorations + the label slot (the mechanism); the behavioral proof
//     that a badge never bleeds into matching is the label-only typeahead test.
async function keydown(el, key) {
  await act(async () => el.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
}
async function clickEl(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
}
// Pointer helpers for the touch tap-to-open fix (protoAgent#4534). cancelable:true so a
// preventDefault() in the trigger's onPointerDown registers (Radix's composeEventHandlers then
// skips its own toggle). pointerType selects the device: "touch"/"pen" defer the open to the
// click, "mouse" opens on pointerdown as before.
async function pointerdown(el, { pointerType = "touch", button = 0 } = {}) {
  await act(async () =>
    el.dispatchEvent(new window.PointerEvent("pointerdown", { pointerType, button, bubbles: true, cancelable: true })),
  );
}
async function pointerup(el, { pointerType = "touch", button = 0 } = {}) {
  await act(async () =>
    el.dispatchEvent(new window.PointerEvent("pointerup", { pointerType, button, bubbles: true, cancelable: true })),
  );
}
// A touch gesture aborted on the trigger (a scroll that starts on it) — fires pointercancel and
// NO click, the case that must disarm the deferred-open flag so a later open isn't toggled shut.
async function pointercancel(el, { pointerType = "touch" } = {}) {
  await act(async () =>
    el.dispatchEvent(new window.PointerEvent("pointercancel", { pointerType, bubbles: true })),
  );
}
/** A full touch tap: pointerdown → pointerup → the synthetic click the browser fires at the end. */
async function touchTap(el) {
  await pointerdown(el, { pointerType: "touch" });
  await pointerup(el, { pointerType: "touch" });
  await clickEl(el);
  await flush();
}
// Radix defers typeahead (and some focus) to a macrotask; flush real timers so it lands.
async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 5));
  });
}
const labelText = (el) => el?.querySelector?.(".pl-menu__label")?.textContent ?? el?.textContent ?? null;

// Minimal WCAG "accessible name" computation (accname 1.2) — enough of the algorithm to assert the
// ghost trigger's BROWSER-COMPUTED name, not merely its aria-label attribute. If aria-labelledby is
// present the name is each referenced element's text alternative joined by a space (a DIRECTLY
// referenced element contributes even when visually hidden — accname §2A); else aria-label; else the
// element's own subtree. In every branch an aria-hidden="true" subtree (icon/badge/caret) is
// excluded. happy-dom computes no AT name, so we derive it here from the rendered DOM — this is what
// a browser's name computation yields for the trigger, so an opaque/Fragment label that actually
// renders "Zebra"/"Fragment" must surface in the name even though no string was read from it.
function axSubtreeText(node) {
  if (node.nodeType === 3) return node.textContent; // text node
  if (node.nodeType !== 1) return ""; // comment / other
  if (node.getAttribute("aria-hidden") === "true") return ""; // decorative — excluded from the name
  let out = "";
  for (const child of node.childNodes) out += axSubtreeText(child);
  return out;
}
function accName(el) {
  const labelledby = el.getAttribute("aria-labelledby");
  if (labelledby) {
    return labelledby
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => {
        const ref = el.ownerDocument.getElementById(id);
        return ref ? axSubtreeText(ref) : "";
      })
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  }
  const label = el.getAttribute("aria-label");
  if (label != null && label.trim() !== "") return label.trim();
  return axSubtreeText(el).replace(/\s+/g, " ").trim();
}

/**
 * Mount a CONTROLLED radio NavigationMenu (opened imperatively so Content renders) with
 * default theme rows — Light (rich <strong> label + "New" badge), Dark (with an icon),
 * System (disabled), Contrast — plus an ordinary management MenuItem OUTSIDE the radio
 * group. `calls` records onValueChange values and management selects in order. The menu
 * carries a per-mount className so queries never collide when two menus coexist.
 */
async function mountRadio({ initialValue = "light", className = "pl-test-radio", management } = {}) {
  const calls = [];
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const ref = React.createRef();
  let setValueExternal;
  const manage = management ?? h(MenuItem, { onSelect: () => calls.push("manage") }, "Customize…");
  function Host() {
    const [value, setValue] = React.useState(initialValue);
    setValueExternal = setValue;
    return h(
      NavigationMenu,
      { ref, label: "Theme", className },
      h(
        RadioGroup,
        { label: "Theme mode", value, onValueChange: (v) => (calls.push(v), setValue(v)) },
        h(RadioItem, { value: "light", textValue: "Light", badge: "New" }, h("strong", null, "Light")),
        h(RadioItem, { value: "dark", textValue: "Dark", icon: h("svg", { viewBox: "0 0 16 16" }) }, "Dark"),
        h(RadioItem, { value: "system", textValue: "System", disabled: true }, "System"),
        h(RadioItem, { value: "contrast", textValue: "Contrast" }, "Contrast"),
      ),
      h(MenuSeparator, null),
      manage,
    );
  }
  await act(async () => root.render(h(Host)));
  await act(async () => ref.current.open());
  await flush();
  const record = { root, container };
  mounts.push(record);
  const content = () => document.querySelector(`.pl-menu.${className}`);
  return {
    calls,
    content,
    radios: () => [...content().querySelectorAll('[role="menuitemradio"]')],
    checked: () => [...content().querySelectorAll('[role="menuitemradio"][aria-checked="true"]')],
    group: () => content().querySelector('[role="group"]'),
    setValue: async (v) => act(async () => setValueExternal(v)),
    reopen: async () => {
      await act(async () => ref.current.open());
      await flush();
    },
    cleanup: async () => {
      await act(async () => root.unmount());
      container.remove();
      const i = mounts.indexOf(record);
      if (i >= 0) mounts.splice(i, 1);
    },
  };
}

describe("private radio composition — controlled checked state (#609)", () => {
  it("checks exactly the menuitemradio matching the controlled value and follows value changes", async () => {
    const m = await mountRadio({ initialValue: "light" });
    assert.equal(m.radios().length, 4, "four radio rows render");
    let checked = m.checked();
    assert.equal(checked.length, 1, "exactly one row is checked");
    assert.equal(labelText(checked[0]), "Light", "the checked row matches the controlled value");
    assert.equal(m.radios()[0].getAttribute("aria-checked"), "true");
    assert.equal(m.radios()[1].getAttribute("aria-checked"), "false");

    await m.setValue("dark");
    checked = m.checked();
    assert.equal(checked.length, 1, "still exactly one row checked after the value changes");
    assert.equal(labelText(checked[0]), "Dark", "the checked row follows the new controlled value");
    assert.equal(m.radios()[0].getAttribute("aria-checked"), "false", "the previously checked row is cleared");
  });
});

describe("private radio composition — meaningful names, rich label, management placement (#609)", () => {
  it("names the menu and group, accepts a rich label, and keeps management outside the radio set", async () => {
    const m = await mountRadio();
    const content = m.content();
    assert.equal(content.getAttribute("role"), "menu", "the surface is a menu");
    assert.equal(content.getAttribute("aria-label"), "Theme", "the menu surface is named");
    const group = m.group();
    assert.ok(group, "the radio group renders role=group");
    assert.equal(group.getAttribute("aria-label"), "Theme mode", "the selection group is named");
    assert.ok(m.radios()[0].querySelector(".pl-menu__label strong"), "the primary label accepts rich ReactNode");

    const menuitems = [...content.querySelectorAll('[role="menuitem"]')];
    assert.equal(menuitems.length, 1, "one ordinary management menuitem (not part of the radio set)");
    assert.equal(labelText(menuitems[0]), "Customize…");
    assert.equal(group.contains(menuitems[0]), false, "the management row sits outside the radio selection group");
  });

  it("marks badge, check indicator and icon aria-hidden so only the label names the row", async () => {
    const m = await mountRadio();
    const light = m.radios()[0];
    assert.equal(light.querySelector(".pl-menu__badge").getAttribute("aria-hidden"), "true", "badge is hidden from the name");
    assert.equal(light.querySelector(".pl-menu__radio-check").getAttribute("aria-hidden"), "true", "check slot is hidden from the name");
    assert.equal(labelText(light), "Light", "the visible label is the label slot alone");
    const dark = m.radios()[1];
    assert.equal(dark.querySelector(".pl-menu__icon").getAttribute("aria-hidden"), "true", "icon is hidden from the name");
  });

  it("keeps ordinary MenuItem and MenuSub management rows outside the group, with no nested buttons", async () => {
    const m = await mountRadio({
      className: "pl-test-mgmt",
      management: h(
        React.Fragment,
        null,
        h(MenuItem, { onSelect: () => {} }, "Customize…"),
        h(MenuSub, { label: "Import from…" }, h(MenuItem, { onSelect: () => {} }, "A file")),
      ),
    });
    const content = m.content();
    const group = m.group();
    assert.equal(group.querySelectorAll('[role="menuitemradio"]').length, 4, "every radio is inside the group");
    const menuitems = [...content.querySelectorAll('[role="menuitem"]')];
    assert.equal(menuitems.length, 2, "the MenuItem and the MenuSub trigger both render as plain menuitems");
    for (const row of menuitems) {
      assert.equal(row.getAttribute("role"), "menuitem", "management rows are never menuitemradio");
      assert.equal(group.contains(row), false, "management rows sit outside the radio selection group");
    }
    const sub = content.querySelector(".pl-menu__subtrigger");
    assert.ok(sub, "MenuSub renders a subtrigger");
    assert.equal(sub.getAttribute("aria-haspopup"), "menu", "the subtrigger opens a submenu rather than selecting");
    for (const r of m.radios()) {
      assert.equal(r.querySelector("button, [role=button]"), null, "a radio row has no nested button control");
    }
  });
});

describe("private radio composition — selection (#609)", () => {
  it("selects the focused row on Enter: fires onValueChange and the checked row follows", async () => {
    const m = await mountRadio({ initialValue: "light" });
    await act(async () => m.content().focus());
    await keydown(m.content(), "ArrowDown");
    await flush();
    await keydown(document.activeElement, "ArrowDown");
    await flush();
    assert.equal(labelText(document.activeElement), "Dark", "arrow navigation reached the Dark row");
    await keydown(document.activeElement, "Enter");
    await flush();
    assert.deepEqual(m.calls, ["dark"], "Enter fires onValueChange once with the focused row's value");
    await m.reopen();
    const checked = m.checked();
    assert.equal(checked.length, 1, "exactly one row is checked after the selection");
    assert.equal(labelText(checked[0]), "Dark", "the selected row is the checked one");
  });

  it("selects the focused row on Space", async () => {
    const m = await mountRadio({ initialValue: "light" });
    await act(async () => m.content().focus());
    await keydown(m.content(), "ArrowDown");
    await flush();
    await keydown(document.activeElement, "ArrowDown");
    await flush();
    await keydown(document.activeElement, " ");
    await flush();
    assert.deepEqual(m.calls, ["dark"], "Space fires onValueChange for the focused row");
  });

  it("selects a row on pointer click", async () => {
    const m = await mountRadio({ initialValue: "light" });
    await clickEl(m.radios()[1]);
    assert.deepEqual(m.calls, ["dark"], "clicking the Dark row selects it");
  });

  it("never selects a disabled row by pointer or Enter, and arrow navigation skips it", async () => {
    const m = await mountRadio({ initialValue: "light" });
    const system = m.radios()[2];
    assert.equal(system.getAttribute("aria-disabled"), "true", "the disabled row is aria-disabled");
    assert.equal(system.hasAttribute("data-disabled"), true, "and carries data-disabled");
    await clickEl(system);
    await keydown(system, "Enter");
    await flush();
    assert.deepEqual(m.calls, [], "neither pointer nor Enter selects a disabled row");

    await act(async () => m.content().focus());
    await keydown(m.content(), "ArrowDown");
    await flush(); // Light
    await keydown(document.activeElement, "ArrowDown");
    await flush(); // Dark
    await keydown(document.activeElement, "ArrowDown");
    await flush(); // skips the disabled System → Contrast
    assert.equal(labelText(document.activeElement), "Contrast", "navigation skips the disabled row");
    assert.equal(m.calls.length, 0, "moving focus never selects");
  });
});

describe("private radio composition — navigation, typeahead, dismiss (#609)", () => {
  it("moves roving focus with Home/End and loops with ArrowUp", async () => {
    const m = await mountRadio();
    await act(async () => m.content().focus());
    await keydown(m.content(), "End");
    await flush();
    assert.equal(labelText(document.activeElement), "Customize…", "End focuses the last row");
    await keydown(document.activeElement, "Home");
    await flush();
    assert.equal(labelText(document.activeElement), "Light", "Home focuses the first row");
    await keydown(document.activeElement, "ArrowUp");
    await flush();
    assert.equal(labelText(document.activeElement), "Customize…", "loop: ArrowUp from the first row wraps to the last");
  });

  it("drives typeahead from the label only — a badge's text never matches", async () => {
    const a = await mountRadio({ className: "pl-test-ta" });
    await act(async () => a.content().focus());
    await keydown(a.content(), "c");
    await flush();
    assert.equal(labelText(document.activeElement), "Contrast", "typing the label's first letter jumps to that row");
    await a.cleanup();

    // Fresh menu → fresh typeahead buffer. 'New' is only the Light row's badge; no label
    // starts with 'n', so a label-only typeahead must match nothing and not move focus.
    const b = await mountRadio({ className: "pl-test-tb" });
    await act(async () => b.content().focus());
    assert.equal(document.activeElement === b.content(), true, "focus starts on the menu surface");
    await keydown(b.content(), "n");
    await flush();
    assert.equal(document.activeElement === b.content(), true, "a letter only present in a badge matches no row — focus stays put");
    await b.cleanup();
  });

  it("dismisses on Escape", async () => {
    const m = await mountRadio();
    assert.ok(m.content(), "the menu is open");
    await keydown(document.activeElement ?? document.body, "Escape");
    await flush();
    assert.equal(m.content(), null, "Escape dismisses the menu");
  });
});

// ── Close-autofocus editor handoff (navigation-menu.internal, #609 foundation B) ─────
// Two layers of coverage, honestly separated:
//   • Controller-level tests drive the `useEditorHandoff` controller's RUNTIME logic
//     directly — arm / registerTarget / handleCloseAutoFocus / reset against a fake close
//     event (a preventDefault spy) and a fake focus target (a focus() counter). They do
//     NOT go through Radix, so they pin the arm → suppress → hand-off-once contract
//     deterministically, independent of the emulator.
//   • Integration tests mount the real composition (NavigationMenu + RenameMenuItem + an
//     external editor sharing the controller) and drive it through Radix in happy-dom.
// Emulator coverage + limits: happy-dom tracks document.activeElement for element.focus()
// and dispatches Radix's FocusScope close-autofocus, so BOTH the default return-to-trigger
// focus and the suppressed-then-handed-off focus are observable here (verified below). It
// is an emulated DOM, NOT a real browser or AT: focus-visible styling, native tab order,
// and screen-reader announcement are out of scope and are not asserted as behavioral.
const closeEvent = () => ({ defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } });

/** Mount a bare component that just runs `useEditorHandoff`, capturing the (stable)
 *  controller so a test can call its methods directly. */
async function mountHandoff() {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  let controller;
  function Probe() {
    controller = useEditorHandoff();
    return null;
  }
  await act(async () => root.render(h(Probe)));
  mounts.push({ root, container });
  return controller;
}

describe("editor handoff controller — close-autofocus suppression + hand-off (#609)", () => {
  it("arms, suppresses the trigger autofocus, and hands focus to a target that mounts afterward — exactly once", async () => {
    const ho = await mountHandoff();
    const target = { count: 0, focus() { this.count += 1; } };
    ho.arm();
    const ev = closeEvent();
    ho.handleCloseAutoFocus(ev);
    assert.equal(ev.defaultPrevented, true, "an armed close suppresses the return-to-trigger autofocus");
    assert.equal(target.count, 0, "focus() is never called while the target is absent");
    ho.registerTarget(target);
    assert.equal(target.count, 1, "the editor receives focus once it mounts");
    ho.registerTarget(target); // a re-registration must not re-focus
    const ev2 = closeEvent();
    ho.handleCloseAutoFocus(ev2);
    assert.equal(target.count, 1, "focus is handed off exactly once");
    assert.equal(ev2.defaultPrevented, false, "the handoff was consumed — a later close is not suppressed");
  });

  it("is a no-op when no handoff is armed: the default close autofocus stands", async () => {
    const ho = await mountHandoff();
    const target = { count: 0, focus() { this.count += 1; } };
    ho.registerTarget(target);
    const ev = closeEvent();
    ho.handleCloseAutoFocus(ev);
    assert.equal(ev.defaultPrevented, false, "an unarmed close is left to Radix's default (trigger refocus)");
    assert.equal(target.count, 0, "and the external editor is never focused");
  });

  it("hands off a target already mounted at close time — on close, not on arm/register, and once", async () => {
    const ho = await mountHandoff();
    const target = { count: 0, focus() { this.count += 1; } };
    ho.registerTarget(target);
    assert.equal(target.count, 0, "registering the target does not move focus");
    ho.arm();
    assert.equal(target.count, 0, "arming while the menu is open does not move focus (the handoff lands on close)");
    const ev = closeEvent();
    ho.handleCloseAutoFocus(ev);
    assert.equal(ev.defaultPrevented, true, "the close is suppressed");
    assert.equal(target.count, 1, "focus lands on close, exactly once");
  });

  it("drops an unconsumed handoff on the next open (reset): no stale suppression or focus", async () => {
    const ho = await mountHandoff();
    const target = { count: 0, focus() { this.count += 1; } };
    ho.arm(); // armed, but the editor never mounts
    ho.reset(); // simulate the menu opening again
    const ev = closeEvent();
    ho.handleCloseAutoFocus(ev);
    assert.equal(ev.defaultPrevented, false, "a stale handoff no longer suppresses the default");
    ho.registerTarget(target);
    assert.equal(target.count, 0, "and a stale handoff never focuses a later-mounted editor");
  });

  it("is safe when the target is absent at close and when it is removed: no throw, suppress, then focus once it appears", async () => {
    const ho = await mountHandoff();
    const target = { count: 0, focus() { this.count += 1; } };
    ho.arm();
    const ev = closeEvent();
    assert.doesNotThrow(() => ho.handleCloseAutoFocus(ev), "no throw when the target is absent at close");
    assert.equal(ev.defaultPrevented, true, "the trigger steal is still suppressed with no target present");
    ho.registerTarget(null); // an unmount while a handoff is owed must not focus or throw
    assert.equal(target.count, 0, "a removed/absent target is never focused");
    ho.registerTarget(target); // the target finally appears
    assert.equal(target.count, 1, "focus is handed off once the target appears, exactly once");
  });
});

/**
 * Mount the real composition: a NavigationMenu with a focusable <button> trigger, a small
 * radio group, a MenuSeparator, and a RenameMenuItem whose select arms the shared handoff
 * and mounts an external editor (an input registered as the handoff target). `calls`
 * records radio value changes, open/close transitions, and editor focus() invocations.
 */
async function mountRenameMenu({ className = "pl-test-handoff" } = {}) {
  const calls = { value: [], open: [], focus: 0 };
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const ref = React.createRef();
  let setEditingExternal;
  function Editor({ handoff }) {
    const inputRef = React.useRef(null);
    // Register a focus-spy target on mount, clear it on unmount. The controller focuses it
    // deterministically once the handoff is owed and the node is present — no autoFocus.
    React.useLayoutEffect(() => {
      handoff.registerTarget({ focus: () => { calls.focus += 1; inputRef.current?.focus(); } });
      return () => handoff.registerTarget(null);
    }, [handoff]);
    return h("input", { className: `${className}-editor`, "aria-label": "Session name", ref: inputRef });
  }
  function Host() {
    const handoff = useEditorHandoff();
    const [editing, setEditing] = React.useState(false);
    setEditingExternal = setEditing;
    return h(
      React.Fragment,
      null,
      h(
        NavigationMenu,
        {
          ref,
          label: "Session",
          className,
          handoff,
          onOpenChange: (o) => calls.open.push(o),
          trigger: h("button", { type: "button", className: `${className}-trigger` }, "Open"),
        },
        h(
          RadioGroup,
          { label: "Session mode", value: "a", onValueChange: (v) => calls.value.push(v) },
          h(RadioItem, { value: "a", textValue: "A" }, "A"),
          h(RadioItem, { value: "b", textValue: "B" }, "B"),
        ),
        h(MenuSeparator, null),
        h(RenameMenuItem, { handoff, onSelect: () => setEditingExternal(true) }, "Rename…"),
      ),
      editing ? h(Editor, { handoff }) : null,
    );
  }
  await act(async () => root.render(h(Host)));
  const record = { root, container };
  mounts.push(record);
  const content = () => document.querySelector(`.pl-menu.${className}`);
  return {
    calls,
    content,
    trigger: () => document.querySelector(`.${className}-trigger`),
    editor: () => document.querySelector(`.${className}-editor`),
    renameRow: () => [...document.querySelectorAll('[role="menuitem"]')].find((n) => /Rename/.test(n.textContent)),
    open: async () => {
      await act(async () => ref.current.open());
      await flush();
    },
    cleanup: async () => {
      await act(async () => root.unmount());
      container.remove();
      const i = mounts.indexOf(record);
      if (i >= 0) mounts.splice(i, 1);
    },
  };
}

describe("editor handoff integration through Radix (navigation-menu.internal, #609)", () => {
  it("rename hands focus to the mounted editor — closes once, suppresses the trigger steal, no radio change", async () => {
    const m = await mountRenameMenu({ className: "pl-test-handoff-active" });
    await m.open();
    assert.ok(m.content(), "the menu is open");
    assert.equal(m.editor(), null, "the editor is not mounted until rename is chosen");
    await clickEl(m.renameRow());
    await flush();
    assert.equal(m.content(), null, "selecting rename closes the menu");
    assert.ok(m.editor(), "the external editor is mounted outside the menu");
    assert.equal(document.activeElement === m.editor(), true, "focus is handed to the editor");
    assert.equal(document.activeElement === m.trigger(), false, "the trigger does not steal focus back");
    assert.equal(m.calls.focus, 1, "the editor is focused exactly once");
    assert.deepEqual(m.calls.value, [], "choosing rename never fires a radio value change");
    assert.deepEqual(m.calls.open, [true, false], "open fires once and close fires once — no duplicate callbacks");
  });

  it("default path: Escape with no handoff returns focus to the trigger and never mounts/focuses the editor", async () => {
    const m = await mountRenameMenu({ className: "pl-test-handoff-default" });
    await m.open();
    await keydown(document.activeElement ?? document.body, "Escape");
    await flush();
    assert.equal(m.content(), null, "Escape dismisses the menu");
    assert.equal(document.activeElement === m.trigger(), true, "focus returns to the trigger — Radix default preserved");
    assert.equal(m.editor(), null, "a plain dismissal mounts no editor");
    assert.equal(m.calls.focus, 0, "and hands off no focus");
  });

  it("no stale handoff: after a rename handoff, reopening and dismissing normally refocuses the trigger", async () => {
    const m = await mountRenameMenu({ className: "pl-test-handoff-stale" });
    await m.open();
    await clickEl(m.renameRow());
    await flush();
    assert.equal(m.calls.focus, 1, "the handoff fired on rename");
    assert.ok(m.editor(), "the editor is mounted");
    await m.open(); // reopen — a fresh open resets any unconsumed handoff
    assert.ok(m.content(), "the menu reopened");
    await keydown(document.activeElement ?? document.body, "Escape");
    await flush();
    assert.equal(m.content(), null, "the menu closed again");
    assert.equal(document.activeElement === m.trigger(), true, "the next close returns focus to the trigger — no stale handoff");
    assert.equal(m.calls.focus, 1, "no extra handoff focus occurred");
  });
});

// ── Main scoped-theme portal boundary (navigation-menu.internal + menu, #609 foundation C) ─
// A Radix menu portals to document.body by default, escaping any locally-scoped theme the
// trigger lived under; the shared boundary (useScopedThemePortal / scoped-theme-portal.internal)
// routes the MAIN content into an in-scope mount node instead, so the native cascade carries
// the originating --pl-* tokens to it. Two honest layers of proof:
//   • STRUCTURAL (deterministic): the opened content is a DOM descendant of the ORIGINATING
//     scope node, NOT a direct child of document.body. This is the mechanism — it is what makes
//     the cascade reach the content — and it does not depend on the emulator's CSS engine.
//   • CASCADE (corroborating): real DS CSS (tokens + the menu partial) is loaded so happy-dom
//     resolves the content's var()-driven color / radius / spacing / font and a custom --pl-*
//     property from the originating scope, and differently from an identical control at
//     document.body. happy-dom is a DOM EMULATOR, not a real browser or AT: its cascade
//     resolution corroborates the mechanism but is explicitly NOT treated as proof of
//     real-engine CSS inheritance (the PR records the live-browser-capture limit honestly).
// This block covers the MAIN portal boundary; the NESTED submenu boundary (#609 D) is
// proved in its own block at the end of this file, which reuses these same two layers.

/** Load the real design-system tokens + the ui-css menu partial into the document so
 *  getComputedStyle resolves --pl-* var() chains by DOM-tree position (no mock CSS). */
function loadDsCss() {
  for (const rel of ["../../design-system/dist/tokens.css", "../../ui-css/styles/menu.css"]) {
    const style = document.createElement("style");
    style.setAttribute("data-ds-css", rel);
    style.textContent = readFileSync(resolve(__dirname, rel), "utf8");
    document.head.appendChild(style);
  }
}

/** Mount a menu INSIDE a themed scope element carrying inline --pl-* overrides, opened
 *  imperatively. `which` picks the private NavigationMenu ("nav", the main menu this card
 *  targets) or the public Menu ("menu"). A probe child inside the content consumes a custom
 *  `--pl-demo-accent` via inline var() so a non-token consumer property is exercised too. */
async function openScoped({ which = "nav", rootTheme, vars = {}, className = "pl-scope-c" }) {
  if (rootTheme) document.documentElement.setAttribute("data-theme", rootTheme);
  const scopeDiv = document.createElement("div");
  for (const [k, v] of Object.entries(vars)) scopeDiv.style.setProperty(k, v);
  document.body.appendChild(scopeDiv);
  const root = createRoot(scopeDiv);
  const ref = React.createRef();
  const probe = h("span", { className: `${className}-probe`, style: { gap: "var(--pl-demo-accent)" } });
  const tree =
    which === "nav"
      ? h(
          NavigationMenu,
          { ref, label: "Theme", className },
          h(
            RadioGroup,
            { label: "Theme mode", value: "light", onValueChange: () => {} },
            h(RadioItem, { value: "light", textValue: "Light", badge: "New" }, "Light"),
            h(RadioItem, { value: "dark", textValue: "Dark" }, "Dark"),
          ),
          probe,
        )
      : h(Menu, { ref, className }, h(MenuItem, {}, "Only item"), probe);
  await act(async () => root.render(tree));
  await act(async () => ref.current.open());
  await flush();
  const record = { root, container: scopeDiv };
  mounts.push(record);
  const content = () => document.querySelector(`.pl-menu.${className}`);
  return {
    scopeDiv,
    content,
    item: () => content()?.querySelector(".pl-menu__item"),
    badge: () => content()?.querySelector(".pl-menu__badge"),
    probe: () => content()?.querySelector(`.${className}-probe`),
    anchor: () => scopeDiv.querySelector(".pl-menu__anchor"),
    reopen: async () => {
      await act(async () => ref.current.open());
      await flush();
    },
    closeEsc: async () => {
      await keydown(document.activeElement ?? document.body, "Escape");
      await flush();
    },
    setVar: (k, v) => scopeDiv.style.setProperty(k, v),
  };
}

/** An identical pl-menu/pl-menu__item/badge + probe appended at document.body level, so its
 *  computed values are the ROOT/body resolution to contrast the in-scope content against. */
function makeBodyControl() {
  const menu = document.createElement("div");
  menu.className = "pl-menu";
  menu.innerHTML = '<div class="pl-menu__item"><span class="pl-menu__badge">b</span></div><span class="ctl-probe"></span>';
  menu.querySelector(".ctl-probe").style.gap = "var(--pl-demo-accent)";
  document.body.appendChild(menu);
  return {
    item: menu.querySelector(".pl-menu__item"),
    badge: menu.querySelector(".pl-menu__badge"),
    menu,
    probe: menu.querySelector(".ctl-probe"),
  };
}

describe("main scoped-theme portal — structural boundary (navigation-menu.internal + menu, #609 C)", () => {
  afterEach(() => document.documentElement.removeAttribute("data-theme"));

  it("NavigationMenu portals the MAIN content INTO the originating scope, not document.body", async () => {
    const m = await openScoped({ which: "nav", className: "pl-struct-nav", vars: { "--pl-demo-accent": "5px" } });
    const content = m.content();
    assert.ok(content, "the menu is open");
    assert.equal(m.scopeDiv.contains(content), true, "content is a DOM descendant of the originating scope");
    assert.equal(content.parentElement === document.body, false, "content is NOT a direct child of document.body");
  });

  it("public Menu portals its content INTO the originating scope, not document.body", async () => {
    const m = await openScoped({ which: "menu", className: "pl-struct-menu", vars: { "--pl-demo-accent": "5px" } });
    const content = m.content();
    assert.ok(content, "the menu is open");
    assert.equal(m.scopeDiv.contains(content), true, "content is a DOM descendant of the originating scope");
    assert.equal(content.parentElement === document.body, false, "content is NOT a direct child of document.body");
  });
});

// ── Mount node must not break accessibility or pointer interaction (#609 C) ──────────
// The scoped-theme mount node is an ANCESTOR of the portaled content, so any attribute or
// style it carries that inherits/propagates reaches the open menu. Two properties would
// silently break the menu if set on the mount node:
//   • aria-hidden="true" excludes ALL descendants from the accessibility tree, hiding the
//     whole open menu + its items from assistive tech (WCAG 4.1.2) — even though the node
//     is display:contents.
//   • pointer-events is an inherited property; pointer-events:none on the mount node would
//     cascade onto the content (which does not reset it) and make every item uninteractive.
// These assert on the DOM structure / inline style directly — deterministic, no dependency
// on the emulator's CSS engine or on AT. They walk every ancestor from the opened content
// up to (and including) the originating scope, which covers the mount node and any Radix
// positioning wrappers between it and the content.

/** Ancestors of `el`, from its parent up to AND including `stop` (or the document root if
 *  `stop` is never reached). */
function ancestorsUpTo(el, stop) {
  const chain = [];
  for (let n = el?.parentElement; n; n = n.parentElement) {
    chain.push(n);
    if (n === stop) break;
  }
  return chain;
}

describe("main scoped-theme portal — mount node stays accessible + interactive (navigation-menu.internal + menu, #609 C)", () => {
  afterEach(() => document.documentElement.removeAttribute("data-theme"));

  for (const which of ["nav", "menu"]) {
    it(`${which}: no ancestor of the open content is aria-hidden — the menu stays in the a11y tree`, async () => {
      const m = await openScoped({ which, className: `pl-a11y-${which}`, vars: { "--pl-demo-accent": "5px" } });
      const content = m.content();
      assert.ok(content, "the menu is open");
      assert.notEqual(content.getAttribute("aria-hidden"), "true", "the content itself is not aria-hidden");
      for (const n of ancestorsUpTo(content, m.scopeDiv)) {
        assert.notEqual(
          n.getAttribute("aria-hidden"),
          "true",
          `ancestor <${n.tagName.toLowerCase()}> must not hide the open menu from assistive tech`,
        );
      }
    });

    it(`${which}: no ancestor of the open content sets pointer-events:none — items stay interactive`, async () => {
      const m = await openScoped({ which, className: `pl-ptr-${which}`, vars: { "--pl-demo-accent": "5px" } });
      const content = m.content();
      assert.ok(content, "the menu is open");
      // The mount node is a display:contents ancestor; pointer-events inherits, so none here
      // would make the whole menu uninteractive. It (and every wrapper up to the scope) must
      // not set it. Asserted on inline style directly — deterministic, no CSS-engine reliance.
      for (const n of ancestorsUpTo(content, m.scopeDiv)) {
        assert.notEqual(
          n.style.pointerEvents,
          "none",
          `ancestor <${n.tagName.toLowerCase()}> must not disable pointer events on the open menu`,
        );
      }
    });
  }
});

describe("main scoped-theme portal — token forwarding via the originating scope (navigation-menu.internal, #609 C)", () => {
  before(loadDsCss);
  afterEach(() => document.documentElement.removeAttribute("data-theme"));

  it("light scope inside a dark page: content resolves the scope's --pl color/radius/spacing/font + a custom property, not the dark root/body", async () => {
    const control = makeBodyControl(); // resolves the dark root (data-theme=dark), no demo var
    const m = await openScoped({
      which: "nav",
      rootTheme: "dark",
      className: "pl-fwd-lid",
      // Real DS values applied as a local LIGHT scope override (consumer scope / white-label):
      vars: {
        "--pl-color-fg": "#18181b", // light fg token
        "--pl-radius": "8px", // --pl-radius-lg magnitude
        "--pl-space-1_5": "10px", // reassigned to a real DS space value
        "--pl-space-2": "16px",
        "--pl-font-mono": '"ScopeMono", monospace', // a consumer font override
        "--pl-demo-accent": "7px", // a custom (non-token) consumer property
      },
    });
    const g = (el) => getComputedStyle(el);
    assert.equal(g(m.item()).color, "#18181b", "item color resolves the scope's light fg");
    assert.notEqual(g(m.item()).color, g(control.item).color, "and differs from the dark root/body fg");
    assert.equal(g(m.content()).borderRadius, "8px", "content radius resolves the scope override");
    assert.notEqual(g(m.content()).borderRadius, g(control.menu).borderRadius, "and differs from the root radius");
    assert.equal(g(m.item()).paddingTop, "10px", "item vertical padding resolves the scope spacing token");
    assert.equal(g(m.item()).paddingLeft, "16px", "item horizontal padding resolves the scope spacing token");
    assert.notEqual(g(m.item()).paddingLeft, g(control.item).paddingLeft, "and differs from the root spacing");
    assert.match(g(m.badge()).fontFamily, /ScopeMono/, "badge font resolves the scope's mono override");
    assert.notEqual(g(m.badge()).fontFamily, g(control.badge).fontFamily, "and differs from the root mono font");
    assert.equal(g(m.probe()).gap, "7px", "a custom --pl-demo-accent property reaches the content via the scope cascade");
  });

  it("dark scope inside a light page: content resolves the scope's dark --pl values, not the light root/body", async () => {
    const control = makeBodyControl(); // resolves the light root (data-theme=light)
    const m = await openScoped({
      which: "nav",
      rootTheme: "light",
      className: "pl-fwd-dil",
      vars: {
        "--pl-color-fg": "#ededed", // dark fg token
        "--pl-radius": "12px", // --pl-radius-xl magnitude
        "--pl-space-1_5": "4px", // --pl-space-1
        "--pl-space-2": "24px", // --pl-space-6
        "--pl-font-mono": '"WhiteLabelMono", monospace',
        "--pl-demo-accent": "9px",
      },
    });
    const g = (el) => getComputedStyle(el);
    assert.equal(g(m.item()).color, "#ededed", "item color resolves the scope's dark fg");
    assert.notEqual(g(m.item()).color, g(control.item).color, "and differs from the light root/body fg");
    assert.equal(g(m.content()).borderRadius, "12px", "content radius resolves the scope override");
    assert.equal(g(m.item()).paddingTop, "4px", "item vertical padding resolves the scope spacing token");
    assert.equal(g(m.item()).paddingLeft, "24px", "item horizontal padding resolves the scope spacing token");
    assert.match(g(m.badge()).fontFamily, /WhiteLabelMono/, "badge font resolves the scope's mono override");
    assert.equal(g(m.probe()).gap, "9px", "a custom --pl-demo-accent property reaches the content via the scope cascade");
  });

  it("reopening after the scope's overrides change uses the CURRENT scope, never stale root/body values", async () => {
    const m = await openScoped({
      which: "nav",
      rootTheme: "dark",
      className: "pl-fwd-live",
      vars: { "--pl-color-fg": "#18181b", "--pl-demo-accent": "7px" },
    });
    const g = (el) => getComputedStyle(el);
    assert.equal(g(m.item()).color, "#18181b", "first open resolves the original scope fg");
    assert.equal(g(m.probe()).gap, "7px", "first open resolves the original custom property");
    await m.closeEsc();
    assert.equal(m.content(), null, "menu dismissed");
    // The consumer re-skins the live scope while the menu is closed.
    m.setVar("--pl-color-fg", "#ededed");
    m.setVar("--pl-demo-accent", "21px");
    await m.reopen();
    assert.equal(g(m.item()).color, "#ededed", "reopen uses the CURRENT scope fg, not the stale value");
    assert.equal(g(m.probe()).gap, "21px", "reopen uses the CURRENT custom property, not the stale value");
  });
});

describe("main scoped-theme portal — existing contract preserved under scope (menu, #609 C)", () => {
  afterEach(() => document.documentElement.removeAttribute("data-theme"));

  it("public Menu: className still merges onto pl-menu and the content class list is unchanged", async () => {
    const m = await openScoped({ which: "menu", className: "pl-contract-cls", vars: { "--pl-demo-accent": "5px" } });
    const content = m.content();
    assert.equal(content.classList.contains("pl-menu"), true, "keeps the base pl-menu class");
    assert.equal(content.classList.contains("pl-contract-cls"), true, "keeps the supplied className");
  });

  it("public Menu: imperative open-at-coordinates still positions the anchor and renders content in scope", async () => {
    const ref = React.createRef();
    const scopeDiv = document.createElement("div");
    scopeDiv.style.setProperty("--pl-demo-accent", "5px");
    document.body.appendChild(scopeDiv);
    const root = createRoot(scopeDiv);
    await act(async () => root.render(h(Menu, { ref, className: "pl-contract-coords" }, h(MenuItem, {}, "Only item"))));
    await act(async () => ref.current.open({ x: 120, y: 48 }));
    await flush();
    mounts.push({ root, container: scopeDiv });
    const anchor = scopeDiv.querySelector(".pl-menu__anchor");
    assert.ok(anchor, "the imperative anchor still renders");
    assert.equal(anchor.style.position, "fixed", "the anchor is still fixed-positioned at the coordinates");
    assert.equal(anchor.style.left, "120px", "the x coordinate is applied");
    assert.equal(anchor.style.top, "48px", "the y coordinate is applied");
    const content = document.querySelector(".pl-menu.pl-contract-coords");
    assert.ok(content, "content renders for an imperative coordinate open");
    assert.equal(scopeDiv.contains(content), true, "and is portaled inside the originating scope");
  });

  it("NavigationMenu: Escape still dismisses when opened from a scope", async () => {
    const m = await openScoped({ which: "nav", className: "pl-contract-esc", vars: { "--pl-demo-accent": "5px" } });
    assert.ok(m.content(), "the menu is open");
    await m.closeEsc();
    assert.equal(m.content(), null, "Escape dismisses a scope-portaled menu");
  });
});

// ── Nested submenu scoped-theme portal + combined main/sub guarantee (menu + navigation-menu.internal, #609 D) ─
// Foundation C scoped the MAIN content portal; this block proves the SECOND portal boundary —
// a nested MenuSub's SubContent — joins the SAME scope by reusing the main menu's published
// in-scope mount node, so a submenu opened from a scoped menu resolves the applicable --pl-*
// scope from the same originating scope as the main content, NEVER document.body / the root
// theme. Crucially, that shared node lives OUTSIDE the scrolling main `.pl-menu` content
// (which is a scroll container — overflow-y:auto, which also forces horizontal overflow to
// auto), so the SubContent mounts as a SIBLING of the main content rather than a descendant
// of its scroll box: a side-opening submenu is therefore never clipped by the main menu's
// overflow. (A NEARER scope wrapped around a submenu's own trigger INSIDE the content — which
// the shared menu-root node would otherwise miss — is covered by the forwarding block that
// follows this one.) The public MenuSub is reused verbatim by
// the private NavigationMenu composition, so both surfaces are exercised. Two honest layers,
// identical in spirit to the C block:
//   • STRUCTURAL (deterministic): the opened SubContent is a DOM descendant of the originating
//     scope node but NOT of the scrolling main content — the mechanism that both carries the
//     cascade and keeps the submenu clear of the main menu's overflow clip, independent of the
//     emulator's CSS engine.
//   • CASCADE (corroborating): with real DS CSS loaded, happy-dom resolves the SubContent's
//     var()-driven color/radius/spacing/font and a custom --pl-* property from the originating
//     scope and differently from an identical control at document.body. happy-dom is a DOM
//     EMULATOR, not a real browser/AT: focus-visible styling, native tab order and AT
//     announcement are out of scope, and the live-browser computed-style capture is the same
//     honestly-recorded limit as the C block (a merge blocker to run in a real browser, not a
//     waiver of acceptance). Radix owns submenu positioning/collision/keyboard; the tests
//     assert the resulting contract, never a reimplementation.

/** Open a Radix submenu deterministically: focus its subtrigger and press ArrowRight — the
 *  SubTrigger's documented open key (SUB_OPEN_KEYS, ltr) — then flush Radix's open + autofocus. */
async function openSubMenu(subtrigger) {
  await act(async () => subtrigger.focus());
  await keydown(subtrigger, "ArrowRight");
  await flush();
}

/**
 * Mount a menu INSIDE a themed scope carrying inline --pl-* overrides, containing an ORDINARY
 * management MenuSub whose SubContent holds a MenuLabel (exercises the mono font rule), a
 * MenuItem, and a probe span consuming a custom --pl-demo-accent. `which` picks the private
 * NavigationMenu ("nav") — with a real radio group so the management-vs-selection acceptance is
 * covered — or the public Menu ("menu"), where the MenuSub lives with no radio group at all
 * (ordinary management usable outside a radio group). `onSubSelect` records a submenu MenuItem
 * select; `radioChange` records radio onValueChange.
 */
async function openScopedSub({ which = "nav", rootTheme, vars = {}, className = "pl-sub-c", onSubSelect, radioChange } = {}) {
  if (rootTheme) document.documentElement.setAttribute("data-theme", rootTheme);
  const scopeDiv = document.createElement("div");
  for (const [k, v] of Object.entries(vars)) scopeDiv.style.setProperty(k, v);
  document.body.appendChild(scopeDiv);
  const root = createRoot(scopeDiv);
  const ref = React.createRef();
  const subProbe = h("span", { className: `${className}-subprobe`, style: { gap: "var(--pl-demo-accent)" } });
  const sub = h(
    MenuSub,
    { label: "Import from…" },
    h(MenuLabel, null, "Imports"),
    h(MenuItem, { onSelect: () => onSubSelect?.() }, "A file"),
    subProbe,
  );
  const tree =
    which === "nav"
      ? h(
          NavigationMenu,
          { ref, label: "Theme", className },
          h(
            RadioGroup,
            { label: "Theme mode", value: "light", onValueChange: (v) => radioChange?.(v) },
            h(RadioItem, { value: "light", textValue: "Light" }, "Light"),
            h(RadioItem, { value: "dark", textValue: "Dark" }, "Dark"),
          ),
          h(MenuSeparator, null),
          sub,
        )
      : h(Menu, { ref, className }, h(MenuItem, {}, "Top item"), sub);
  await act(async () => root.render(tree));
  await act(async () => ref.current.open());
  await flush();
  const record = { root, container: scopeDiv };
  mounts.push(record);
  const content = () => document.querySelector(`.pl-menu.${className}`);
  const subProbeEl = () => document.querySelector(`.${className}-subprobe`);
  // The submenu content is the nearest .pl-menu ancestor of the probe — i.e. the SubContent
  // itself, NOT the main content (the SubContent mounts beside the main content, not inside it).
  const subContent = () => subProbeEl()?.closest(".pl-menu") ?? null;
  const subtrigger = () => content()?.querySelector(".pl-menu__subtrigger") ?? null;
  return {
    scopeDiv,
    ref,
    content,
    subtrigger,
    subContent,
    subItem: () => subContent()?.querySelector(".pl-menu__item") ?? null,
    subLabel: () => subContent()?.querySelector(".pl-menu__group-label") ?? null,
    subProbe: subProbeEl,
    openSub: async () => openSubMenu(subtrigger()),
    closeSubLeft: async () => {
      // ArrowLeft on the submenu content is Radix's documented SUB_CLOSE key (ltr): it closes
      // only the submenu and returns focus to the subtrigger, leaving the main menu open.
      await keydown(subContent() ?? document.activeElement ?? document.body, "ArrowLeft");
      await flush();
    },
    closeEsc: async () => {
      await keydown(document.activeElement ?? document.body, "Escape");
      await flush();
    },
    reopen: async () => {
      await act(async () => ref.current.open());
      await flush();
    },
    setVar: (k, v) => scopeDiv.style.setProperty(k, v),
    cleanup: async () => {
      await act(async () => root.unmount());
      scopeDiv.remove();
      const i = mounts.indexOf(record);
      if (i >= 0) mounts.splice(i, 1);
    },
  };
}

describe("nested submenu scoped-theme portal — structural boundary + Radix keyboard (menu + navigation-menu.internal, #609 D)", () => {
  afterEach(() => document.documentElement.removeAttribute("data-theme"));

  for (const which of ["menu", "nav"]) {
    it(`${which}: ArrowRight opens the submenu as a Radix menu, portaled INTO the originating scope but OUTSIDE the scrolling main content (not document.body)`, async () => {
      const m = await openScopedSub({ which, className: `pl-sub-struct-${which}`, vars: { "--pl-demo-accent": "5px" } });
      assert.ok(m.content(), "the main menu is open");
      assert.equal(m.subContent(), null, "the submenu is closed until its trigger opens it");
      await m.openSub();
      const sub = m.subContent();
      assert.ok(sub, "ArrowRight on the subtrigger opens the submenu (Radix keyboard ownership)");
      assert.equal(sub.getAttribute("role"), "menu", "the submenu is a Radix menu surface");
      assert.equal(sub.classList.contains("pl-menu"), true, "the submenu keeps the pl-menu class");
      assert.equal(m.scopeDiv.contains(sub), true, "the submenu content is a DOM descendant of the originating scope (inherits its --pl-* tokens)");
      // The clip fix: the SubContent must NOT mount inside the scrolling main `.pl-menu`
      // content (overflow-y:auto → horizontal overflow auto), or a side-opening submenu
      // would be clipped. It is published the main menu's OUT-OF-SCROLL scope node instead,
      // so it is a sibling of the main content, not its descendant.
      assert.equal(m.content().contains(sub), false, "the submenu content is NOT inside the scrolling main content (so the main menu's overflow cannot clip it)");
      assert.equal(sub.parentElement === document.body, false, "the submenu content is NOT a direct child of document.body");
      // The subtrigger itself still lives inside the main content — only the portaled
      // SubContent moves out; positioning is anchored to the subtrigger by Radix.
      assert.equal(m.content().contains(m.subtrigger()), true, "the subtrigger stays in the main content as the submenu's anchor");
    });

    it(`${which}: keyboard open focuses the submenu; ArrowLeft closes only the submenu and refocuses the subtrigger; Escape dismisses the whole menu`, async () => {
      const m = await openScopedSub({ which, className: `pl-sub-kbd-${which}`, vars: { "--pl-demo-accent": "5px" } });
      await m.openSub();
      assert.ok(m.subContent(), "the submenu is open");
      const active = document.activeElement;
      assert.equal(active != null && m.subContent().contains(active), true, "keyboard open moves focus into the submenu");
      await m.closeSubLeft();
      assert.equal(m.subContent(), null, "ArrowLeft closes the submenu");
      assert.ok(m.content(), "the main menu stays open after the submenu closes");
      assert.equal(document.activeElement === m.subtrigger(), true, "focus returns to the subtrigger (WCAG 2.4.3)");
      await m.openSub();
      assert.ok(m.subContent(), "the submenu reopens");
      await m.closeEsc();
      assert.equal(m.content(), null, "Escape dismisses the whole menu (WCAG 2.1.1)");
      assert.equal(m.subContent(), null, "and tears the submenu down with it");
    });

    it(`${which}: no ancestor of the open submenu is aria-hidden or sets pointer-events:none`, async () => {
      const m = await openScopedSub({ which, className: `pl-sub-inert-${which}`, vars: { "--pl-demo-accent": "5px" } });
      await m.openSub();
      const sub = m.subContent();
      assert.ok(sub, "the submenu is open");
      assert.notEqual(sub.getAttribute("aria-hidden"), "true", "the submenu content itself is not aria-hidden");
      // Walk from the submenu content up to the originating scope: this crosses the shared
      // in-scope mount node (and any Radix positioning wrappers). None may hide the open
      // submenu from AT (WCAG 4.1.2) or disable its pointer interaction.
      for (const n of ancestorsUpTo(sub, m.scopeDiv)) {
        assert.notEqual(n.getAttribute("aria-hidden"), "true", `ancestor <${n.tagName.toLowerCase()}> must not hide the open submenu from assistive tech`);
        assert.notEqual(n.style.pointerEvents, "none", `ancestor <${n.tagName.toLowerCase()}> must not disable pointer events on the open submenu`);
      }
    });
  }
});

describe("doubly-nested submenu escapes every scrolling menu's clip (menu, #609 D)", () => {
  afterEach(() => document.documentElement.removeAttribute("data-theme"));

  // The clip fix must generalize past one level: a submenu INSIDE a submenu is opened from a
  // subtrigger that lives in the (also scrolling) outer submenu content. Both the outer and
  // inner SubContent are published the main menu's single out-of-scroll scope node, so the
  // inner submenu is inside NEITHER scroll box yet still inherits the originating scope.
  it("a submenu nested inside a submenu portals into the shared scope node — inside neither scrolling .pl-menu", async () => {
    const ref = React.createRef();
    const scopeDiv = document.createElement("div");
    scopeDiv.style.setProperty("--pl-demo-accent", "5px");
    document.body.appendChild(scopeDiv);
    const root = createRoot(scopeDiv);
    await act(async () =>
      root.render(
        h(
          Menu,
          { ref, className: "pl-sub-depth2" },
          h(MenuItem, {}, "Top"),
          h(
            MenuSub,
            { label: "Outer" },
            h(MenuItem, {}, "Outer item"),
            h(MenuSub, { label: "Inner" }, h(MenuItem, {}, "Inner leaf")),
          ),
        ),
      ),
    );
    await act(async () => ref.current.open());
    await flush();
    mounts.push({ root, container: scopeDiv });

    const main = document.querySelector(".pl-menu.pl-sub-depth2");
    assert.ok(main, "the main menu is open");
    await openSubMenu(main.querySelector(".pl-menu__subtrigger"));
    const outer = [...document.querySelectorAll(".pl-menu")].find((el) => el !== main && /Outer item/.test(el.textContent));
    assert.ok(outer, "the outer submenu opened (Radix keyboard ownership)");
    assert.equal(main.contains(outer), false, "the outer submenu is not inside the scrolling main content");

    const innerTrigger = outer.querySelector(".pl-menu__subtrigger");
    assert.ok(innerTrigger, "the inner subtrigger renders inside the outer submenu");
    await openSubMenu(innerTrigger);
    const inner = [...document.querySelectorAll(".pl-menu")].find(
      (el) => el !== main && el !== outer && /Inner leaf/.test(el.textContent),
    );
    assert.ok(inner, "the doubly-nested inner submenu opened");
    assert.equal(main.contains(inner), false, "the inner submenu is NOT inside the scrolling main content");
    assert.equal(outer.contains(inner), false, "nor inside the scrolling outer submenu content (so neither overflow can clip it)");
    assert.equal(scopeDiv.contains(inner), true, "yet the inner submenu is still within the originating scope (inherits the same --pl-* cascade)");
  });
});

describe("nested submenu — ordinary management never changes radio selection (navigation-menu.internal, #609 D)", () => {
  afterEach(() => document.documentElement.removeAttribute("data-theme"));

  it("opening a management submenu and selecting a submenu item leaves the controlled radio selection untouched", async () => {
    const subSelects = [];
    const radioChanges = [];
    const m = await openScopedSub({
      which: "nav",
      className: "pl-sub-radio",
      vars: { "--pl-demo-accent": "5px" },
      onSubSelect: () => subSelects.push("sub"),
      radioChange: (v) => radioChanges.push(v),
    });
    const radios = () => [...m.content().querySelectorAll('[role="menuitemradio"]')];
    const checkedLabel = () => {
      const c = radios().find((r) => r.getAttribute("aria-checked") === "true");
      return c?.querySelector(".pl-menu__label")?.textContent ?? null;
    };
    assert.equal(checkedLabel(), "Light", "Light is the controlled selection");
    assert.equal(m.subtrigger().getAttribute("role"), "menuitem", "the management subtrigger is a plain menuitem, never a radio");
    assert.equal(m.subtrigger().getAttribute("aria-haspopup"), "menu", "and opens a submenu rather than selecting");
    await m.openSub();
    assert.ok(m.subContent(), "the management submenu opened with Radix behavior");
    await clickEl(m.subItem());
    await flush();
    assert.deepEqual(subSelects, ["sub"], "the submenu item's own select fired");
    assert.deepEqual(radioChanges, [], "no radio value change fired from the management interaction");
    await m.reopen();
    assert.equal(radios().length, 2, "the radio set is intact after management interaction");
    assert.equal(checkedLabel(), "Light", "the controlled radio selection is unchanged by the management submenu");
  });
});

describe("nested submenu scoped-theme portal — token forwarding + combined main/sub guarantee (navigation-menu.internal, #609 D)", () => {
  before(loadDsCss);
  afterEach(() => document.documentElement.removeAttribute("data-theme"));

  it("light scope inside a dark page: the submenu resolves the scope's --pl color/radius/spacing/font + a custom property — AND matches the main content, not the dark root/body", async () => {
    const control = makeBodyControl(); // resolves the dark root (data-theme=dark), no demo var
    const m = await openScopedSub({
      which: "nav",
      rootTheme: "dark",
      className: "pl-sub-fwd-lid",
      vars: {
        "--pl-color-fg": "#18181b", // light fg token
        "--pl-radius": "8px", // --pl-radius-lg magnitude
        "--pl-space-1_5": "10px",
        "--pl-space-2": "16px",
        "--pl-font-mono": '"ScopeMono", monospace', // a consumer font override
        "--pl-demo-accent": "7px", // a custom (non-token) consumer property
      },
    });
    await m.openSub();
    const g = (el) => getComputedStyle(el);
    const sub = m.subContent();
    const subItem = m.subItem();
    assert.equal(g(subItem).color, "#18181b", "submenu item color resolves the scope's light fg across the second portal boundary");
    assert.notEqual(g(subItem).color, g(control.item).color, "and differs from the dark root/body fg");
    assert.equal(g(sub).borderRadius, "8px", "submenu radius resolves the scope override");
    assert.notEqual(g(sub).borderRadius, g(control.menu).borderRadius, "and differs from the root radius");
    assert.equal(g(subItem).paddingTop, "10px", "submenu item vertical padding resolves the scope spacing token");
    assert.equal(g(subItem).paddingLeft, "16px", "submenu item horizontal padding resolves the scope spacing token");
    assert.notEqual(g(subItem).paddingLeft, g(control.item).paddingLeft, "and differs from the root spacing");
    assert.match(g(m.subLabel()).fontFamily, /ScopeMono/, "submenu label font resolves the scope's mono override");
    assert.notEqual(g(m.subLabel()).fontFamily, g(control.badge).fontFamily, "and differs from the root mono font");
    assert.equal(g(m.subProbe()).gap, "7px", "a custom --pl-demo-accent property reaches the submenu via the scope cascade");
    // Combined guarantee: the SECOND portal boundary resolves IDENTICALLY to the FIRST.
    const mainItem = m.content().querySelector(".pl-menu__item");
    assert.equal(g(sub).borderRadius, g(m.content()).borderRadius, "submenu and main content resolve the SAME scoped radius across both portal boundaries");
    assert.equal(g(subItem).color, g(mainItem).color, "submenu and main items resolve the SAME scoped color");
  });

  it("dark scope inside a light page: the submenu resolves the scope's dark --pl values, not the light root/body", async () => {
    const control = makeBodyControl(); // resolves the light root (data-theme=light)
    const m = await openScopedSub({
      which: "nav",
      rootTheme: "light",
      className: "pl-sub-fwd-dil",
      vars: {
        "--pl-color-fg": "#ededed", // dark fg token
        "--pl-radius": "12px", // --pl-radius-xl magnitude
        "--pl-space-1_5": "4px",
        "--pl-space-2": "24px",
        "--pl-font-mono": '"WhiteLabelMono", monospace',
        "--pl-demo-accent": "9px",
      },
    });
    await m.openSub();
    const g = (el) => getComputedStyle(el);
    const sub = m.subContent();
    const subItem = m.subItem();
    assert.equal(g(subItem).color, "#ededed", "submenu item color resolves the scope's dark fg");
    assert.notEqual(g(subItem).color, g(control.item).color, "and differs from the light root/body fg");
    assert.equal(g(sub).borderRadius, "12px", "submenu radius resolves the scope override");
    assert.equal(g(subItem).paddingTop, "4px", "submenu item vertical padding resolves the scope spacing token");
    assert.equal(g(subItem).paddingLeft, "24px", "submenu item horizontal padding resolves the scope spacing token");
    assert.match(g(m.subLabel()).fontFamily, /WhiteLabelMono/, "submenu label font resolves the scope's mono override");
    assert.equal(g(m.subProbe()).gap, "9px", "a custom --pl-demo-accent property reaches the submenu via the scope cascade");
    const mainItem = m.content().querySelector(".pl-menu__item");
    assert.equal(g(subItem).color, g(mainItem).color, "submenu and main items resolve the SAME scoped color");
  });

  it("reopening the submenu after the scope's overrides change uses the CURRENT scope, never stale root/body values", async () => {
    const m = await openScopedSub({
      which: "nav",
      rootTheme: "dark",
      className: "pl-sub-live",
      vars: { "--pl-color-fg": "#18181b", "--pl-demo-accent": "7px" },
    });
    const g = (el) => getComputedStyle(el);
    await m.openSub();
    assert.equal(g(m.subItem()).color, "#18181b", "first open resolves the original scope fg");
    assert.equal(g(m.subProbe()).gap, "7px", "first open resolves the original custom property");
    await m.closeEsc();
    assert.equal(m.content(), null, "the whole menu dismissed");
    assert.equal(m.subContent(), null, "and the submenu content was torn down");
    // The consumer re-skins the live scope while the menu is closed.
    m.setVar("--pl-color-fg", "#ededed");
    m.setVar("--pl-demo-accent", "21px");
    await m.reopen();
    await m.openSub();
    assert.equal(g(m.subItem()).color, "#ededed", "reopen resolves the CURRENT scope fg, not the stale value");
    assert.equal(g(m.subProbe()).gap, "21px", "reopen resolves the CURRENT custom property, not the stale value");
  });

  it("unmount removes the submenu content and its scope mount node — no leaked nodes", async () => {
    const m = await openScopedSub({ which: "menu", className: "pl-sub-unmount", vars: { "--pl-demo-accent": "5px" } });
    await m.openSub();
    assert.ok(m.subContent(), "the submenu is open before unmount");
    const scopeDiv = m.scopeDiv;
    await m.cleanup();
    assert.equal(document.querySelector(".pl-sub-unmount-subprobe"), null, "the submenu probe is gone after unmount");
    assert.equal(document.querySelector(".pl-menu.pl-sub-unmount"), null, "the main content is gone after unmount");
    assert.equal(scopeDiv.isConnected, false, "the scope container is detached — nothing leaks");
  });
});

// ── Nested submenu — NEARER-scope override forwarding (the originating review's fix, #609 D) ─
// The shared out-of-scroll node commits at the MENU-ROOT scope. A consumer can wrap a NEARER
// scope around a submenu's own trigger INSIDE the (scrolling) main content — a management
// region that re-skins its own --pl-* tokens (a display:contents island: an inheritance
// boundary with no layout box). Portaling the SubContent to the shared node alone resolves
// the MENU-ROOT scope and DROPS those nearer overrides — the exact gap the originating review
// flagged (expected inner gap/font/color, actual outer). MenuSub now forwards every --pl-*
// override that applies AT the actual subtrigger onto the SubContent, so the submenu resolves
// the subtrigger's APPLICABLE scope — inner color/font/spacing/radius/custom — while staying
// OUT of the scroll box (unclipped). Every value is forwarded by --pl- prefix, never a
// data-theme copy or a finite color whitelist; it is read live so a reopen after a re-skin is
// never stale. Real DS CSS is loaded so values are COMPUTED, not asserted statically; a probe
// left OUTSIDE the nearer wrapper still resolves the outer scope, so the two are shown to
// genuinely differ. happy-dom corroborates the mechanism and does NOT substitute for the
// live-browser computed-style capture, which remains the honestly-recorded acceptance proof.
describe("nested submenu — nearer-scope override forwards across the second portal boundary (menu + navigation-menu.internal, #609 D)", () => {
  before(loadDsCss);
  afterEach(() => document.documentElement.removeAttribute("data-theme"));

  // Mirrors the live QA section-G fixture: an inner wrapper around the MenuSub trigger that
  // re-skins --pl-* DIFFERENTLY from the outer scope, in both non-color and color dimensions.
  const OUTER = {
    "--pl-color-fg": "#18181b",
    "--pl-radius": "8px",
    "--pl-space-1_5": "10px",
    "--pl-space-2": "16px",
    "--pl-font-mono": '"ScopeMono", monospace',
    "--pl-demo-accent": "7px",
  };
  const INNER = {
    "--pl-color-fg": "#ff6b00",
    "--pl-radius": "12px",
    "--pl-space-1_5": "13px",
    "--pl-space-2": "21px",
    "--pl-font-mono": '"InnerMono", monospace',
    "--pl-demo-accent": "13px",
  };

  /** Open a menu whose MenuSub trigger is wrapped in a NEARER scope (inner --pl-* overrides)
   *  that differs from the outer scope. `which` exercises the public Menu and the private
   *  NavigationMenu composition. Both scope elements are skinned via setProperty (the
   *  enumerable inline path MenuSub reads) and neither is React-managed for style, so a
   *  re-render never resets them. */
  async function openWithNearerScope({ which = "menu", outer = OUTER, inner = INNER } = {}) {
    const ref = React.createRef();
    const scopeDiv = document.createElement("div");
    for (const [k, v] of Object.entries(outer)) scopeDiv.style.setProperty(k, v);
    document.body.appendChild(scopeDiv);
    const root = createRoot(scopeDiv);
    const subProbe = h("span", { className: "nearer-subprobe", style: { gap: "var(--pl-demo-accent)", fontFamily: "var(--pl-font-mono)" } });
    const outerProbe = h("span", { className: "nearer-outerprobe", style: { gap: "var(--pl-demo-accent)", fontFamily: "var(--pl-font-mono)" } });
    const sub = h(
      MenuSub,
      { label: "Nearer sub" },
      h(MenuLabel, null, "Inner label"),
      h(MenuItem, { onSelect: () => {} }, "Inner item"),
      subProbe,
    );
    // The nearer wrapper carries NO React style prop, so React never reconciles (and never
    // wipes) the --pl-* we setProperty onto it below. It lives INSIDE the main content,
    // between the subtrigger and the shared out-of-scroll node.
    const wrapper = h("div", { className: "nearer-wrap" }, sub);
    const tree =
      which === "nav"
        ? h(
            NavigationMenu,
            { ref, label: "Theme", className: "pl-nearer" },
            h(
              RadioGroup,
              { label: "Theme mode", value: "light", onValueChange: () => {} },
              h(RadioItem, { value: "light", textValue: "Light" }, "Light"),
            ),
            h(MenuSeparator, null),
            wrapper,
            outerProbe,
          )
        : h(Menu, { ref, className: "pl-nearer" }, h(MenuItem, {}, "Top"), wrapper, outerProbe);
    await act(async () => root.render(tree));
    await act(async () => ref.current.open());
    await flush();
    mounts.push({ root, container: scopeDiv });
    // The nearer scope is a persistent, DECLARATIVE part of the consumer's UI: its tokens are
    // re-applied every time the menu content (and this wrapper) mounts. `currentInner` is that
    // declarative source; `applyInner` skins the freshly-mounted wrapper from it. display:
    // contents keeps the wrapper a pure inheritance boundary with no layout box, like the live
    // fixture. (The content, and thus this wrapper, unmounts on close and remounts on reopen —
    // so re-applying on each open is exactly how a real nearer scope behaves.)
    const currentInner = { ...inner };
    const applyInner = () => {
      const w = document.querySelector(".nearer-wrap");
      if (!w) return;
      w.style.setProperty("display", "contents");
      for (const [k, v] of Object.entries(currentInner)) w.style.setProperty(k, v);
    };
    applyInner();
    const subProbeEl = () => document.querySelector(".nearer-subprobe");
    const subContent = () => subProbeEl()?.closest(".pl-menu") ?? null;
    return {
      scopeDiv,
      content: () => document.querySelector(".pl-menu.pl-nearer"),
      subtrigger: () => document.querySelector(".pl-menu.pl-nearer .pl-menu__subtrigger"),
      subContent,
      subItem: () => subContent()?.querySelector(".pl-menu__item") ?? null,
      subLabel: () => subContent()?.querySelector(".pl-menu__group-label") ?? null,
      subProbe: subProbeEl,
      outerProbe: () => document.querySelector(".nearer-outerprobe"),
      openSub: async () => openSubMenu(document.querySelector(".pl-menu.pl-nearer .pl-menu__subtrigger")),
      closeEsc: async () => {
        await keydown(document.activeElement ?? document.body, "Escape");
        await flush();
      },
      reopen: async () => {
        await act(async () => ref.current.open());
        await flush();
        applyInner(); // the remounted wrapper re-applies the (possibly changed) nearer tokens
      },
      setInner: (k, v) => {
        currentInner[k] = v; // consumer changes the declarative nearer token; lands on reopen
      },
    };
  }

  for (const which of ["menu", "nav"]) {
    it(`${which}: submenu resolves the NEARER inner scope (color/font/spacing/radius/custom), not the outer menu-root scope`, async () => {
      const m = await openWithNearerScope({ which });
      await m.openSub();
      const g = (el) => getComputedStyle(el);
      const sub = m.subContent();
      assert.ok(sub, "the submenu is open");
      // Out-of-scroll placement preserved: still a sibling of the main content, still in scope.
      assert.equal(m.content().contains(sub), false, "the submenu is NOT inside the scrolling main content (out-of-scroll preserved)");
      assert.equal(m.scopeDiv.contains(sub), true, "the submenu is within the originating scope");
      // Cascade: the submenu resolves the NEARER inner wrapper's overrides across the portal.
      assert.equal(g(m.subItem()).color, "#ff6b00", "submenu item color is the NEARER inner fg, not the outer fg");
      assert.equal(g(sub).borderRadius, "12px", "submenu radius is the nearer inner radius");
      assert.equal(g(m.subItem()).paddingTop, "13px", "submenu item vertical padding is the nearer inner spacing (non-color)");
      assert.equal(g(m.subItem()).paddingLeft, "21px", "submenu item horizontal padding is the nearer inner spacing (non-color)");
      assert.match(g(m.subLabel()).fontFamily, /InnerMono/, "submenu label font is the nearer inner mono (non-color)");
      assert.equal(g(m.subProbe()).gap, "13px", "a custom --pl-demo-accent consumer property forwards the nearer inner value");
      // Contrast: a probe OUTSIDE the nearer wrapper still resolves the OUTER scope, proving the
      // two scopes genuinely differ and the submenu took the nearer (subtrigger's) one.
      assert.equal(g(m.outerProbe()).gap, "7px", "a probe OUTSIDE the nearer wrapper still resolves the outer scope accent");
      assert.match(g(m.outerProbe()).fontFamily, /ScopeMono/, "and the outer scope font");
      assert.notEqual(g(m.subProbe()).gap, g(m.outerProbe()).gap, "submenu (nearer) and outer probe resolve DIFFERENT scopes");
    });
  }

  it("menu: reopening the submenu after the nearer override changes uses the CURRENT nearer value, not a stale one", async () => {
    const m = await openWithNearerScope({ which: "menu" });
    const g = (el) => getComputedStyle(el);
    await m.openSub();
    assert.equal(g(m.subProbe()).gap, "13px", "first open forwards the original nearer accent");
    assert.equal(g(m.subItem()).color, "#ff6b00", "and the original nearer color");
    await m.closeEsc();
    assert.equal(m.content(), null, "the menu dismissed");
    // The consumer re-skins the nearer region while the menu is closed.
    m.setInner("--pl-demo-accent", "19px");
    m.setInner("--pl-color-fg", "#00a3ff");
    await m.reopen();
    await m.openSub();
    assert.equal(g(m.subProbe()).gap, "19px", "reopen forwards the CURRENT nearer accent, not the stale value");
    assert.equal(g(m.subItem()).color, "#00a3ff", "reopen forwards the CURRENT nearer color, not the stale value");
  });

  it("menu: with NO nearer override nothing is forwarded — the submenu inherits the shared scope and its content style stays clean", async () => {
    // Outer scope present, but the wrapper sets no --pl-* → nothing to forward. The submenu
    // simply inherits the shared scope (its behavior before this slice); the SubContent carries
    // no forwarded custom properties, so the no-override path is byte-for-byte unchanged.
    const m = await openWithNearerScope({ which: "menu", inner: {} });
    await m.openSub();
    const sub = m.subContent();
    assert.ok(sub, "the submenu is open");
    const forwarded = (sub.getAttribute("style") ?? "").match(/--pl-/g) ?? [];
    assert.equal(forwarded.length, 0, "no --pl-* custom properties are forwarded when there is no nearer override");
    const g = (el) => getComputedStyle(el);
    assert.equal(g(m.subItem()).color, "#18181b", "the submenu still inherits the shared outer scope color");
    assert.equal(g(m.subProbe()).gap, "7px", "and the shared outer custom property");
  });
});

// ── Nearer-scope discovery from the COMPUTED cascade, not inline style only (the review fix, #609 D) ─
// The end-to-end cascade tests above skin the nearer scope INLINE, so the names are visible on
// `el.style`. But a consumer can declare a nearer scope through a STYLESHEET (a class,
// [data-theme], any selector) — those custom properties live ONLY in the resolved computed
// style, never on any element's inline `style`. The previous helper discovered names from
// inline style ALONE, so it silently dropped every stylesheet-defined nearer scope (the exact
// gap the review flagged). happy-dom cannot prove the fix end-to-end: it resolves var() from
// stylesheet custom properties for FINAL properties (color/gap) but exposes NO custom property
// on getComputedStyle (getPropertyValue returns "", and none are enumerated — verified while
// building this). So this block drives `collectScopedTokenOverrides` DIRECTLY against a fake
// element whose getComputedStyle behaves like a REAL browser's (enumerates --pl-* custom
// properties and resolves inherited values). That pins the discovery + value-diff contract
// deterministically; the real-engine computed-style capture across the live portal remains the
// honestly-recorded acceptance proof (a merge blocker to run in a browser, not a waiver).
describe("nearer-scope token discovery — computed enumeration, not inline-only (scoped-theme-portal.internal, #609 D)", () => {
  /** A fake CSSStyleDeclaration: enumerable (length/item) + getPropertyValue, over a plain map. */
  function styleDecl(props = {}) {
    const keys = Object.keys(props);
    return {
      length: keys.length,
      item: (i) => keys[i] ?? "",
      getPropertyValue: (n) => (Object.prototype.hasOwnProperty.call(props, n) ? props[n] : ""),
    };
  }
  /** trigger → stop chain (one hop, so the walk reads only the trigger's inline style, like a
   *  nearer wrapper); a shared getComputedStyle returns per-element computed declarations. */
  function chain({ triggerComputed = {}, stopComputed = {}, triggerInline = {} } = {}) {
    const stop = { tagName: "SPAN", parentElement: null, style: styleDecl() };
    const trigger = { tagName: "DIV", parentElement: stop, style: styleDecl(triggerInline) };
    const view = {
      getComputedStyle: (el) =>
        el === trigger ? styleDecl(triggerComputed) : el === stop ? styleDecl(stopComputed) : styleDecl(),
    };
    trigger.ownerDocument = { defaultView: view };
    stop.ownerDocument = { defaultView: view };
    return { trigger, stop };
  }

  it("discovers a STYLESHEET-defined nearer override (present in computed style, absent from inline) and forwards it", () => {
    const { trigger, stop } = chain({
      // Real-browser computed: the trigger sees the nearer scope's fg + accent (declared via a
      // stylesheet on an ancestor), plus a radius it inherits UNCHANGED from the menu-root scope.
      triggerComputed: {
        "--pl-color-fg": "rgb(255, 107, 0)",
        "--pl-demo-accent": "13px",
        "--pl-radius": "8px",
        color: "rgb(255, 107, 0)", // a non --pl- computed property must be ignored
      },
      stopComputed: { "--pl-color-fg": "rgb(24, 24, 27)", "--pl-demo-accent": "7px", "--pl-radius": "8px" },
      triggerInline: {}, // NOTHING inline — discovery here can only come from the computed cascade
    });
    const out = collectScopedTokenOverrides(trigger, stop);
    assert.deepEqual(
      out,
      { "--pl-color-fg": "rgb(255, 107, 0)", "--pl-demo-accent": "13px" },
      "forwards the stylesheet-defined nearer fg + accent discovered from computed style",
    );
    assert.equal("--pl-radius" in out, false, "a value equal at trigger and stop (inherited, not a nearer override) is NOT echoed back");
    assert.equal("color" in out, false, "a non --pl- property is never forwarded");
  });

  it("forwards nothing when every --pl-* resolves identically at trigger and stop (no nearer override)", () => {
    const same = { "--pl-color-fg": "rgb(24, 24, 27)", "--pl-radius": "8px" };
    const { trigger, stop } = chain({ triggerComputed: same, stopComputed: same });
    assert.deepEqual(collectScopedTokenOverrides(trigger, stop), {}, "identical scopes forward nothing — content stays byte-for-byte unchanged");
  });

  it("falls back to the nearest INLINE declaration when the engine exposes no computed custom properties (happy-dom)", () => {
    // triggerComputed/stopComputed empty → getComputedStyle enumerates nothing and resolves "",
    // exactly like happy-dom. The nearer override is INLINE on the trigger's ancestor, so it is
    // discovered + forwarded via the inline path — preserving the pre-existing emulator behavior.
    const { trigger, stop } = chain({
      triggerComputed: {},
      stopComputed: {},
      triggerInline: { "--pl-color-fg": "rgb(255, 107, 0)", "--pl-demo-accent": "13px" },
    });
    assert.deepEqual(
      collectScopedTokenOverrides(trigger, stop),
      { "--pl-color-fg": "rgb(255, 107, 0)", "--pl-demo-accent": "13px" },
      "inline nearer overrides are still forwarded where computed custom properties are unavailable",
    );
  });
});

describe("public MenuSub output + positioning preserved (menu, #609 D)", () => {
  it("subtrigger keeps its exact class list, aria-haspopup, icon + subarrow; opens a plain pl-menu submenu with no scope present", async () => {
    const ref = React.createRef();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () =>
      root.render(
        h(
          Menu,
          { ref },
          h(MenuItem, {}, "Top"),
          h(MenuSub, { label: "More", icon: h("svg", { viewBox: "0 0 16 16" }) }, h(MenuItem, {}, "Nested one")),
        ),
      ),
    );
    await act(async () => ref.current.open());
    await flush();
    mounts.push({ root, container });
    const main = document.querySelector(".pl-menu");
    const sub = main.querySelector(".pl-menu__subtrigger");
    assert.ok(sub, "the subtrigger renders");
    assert.equal(sub.getAttribute("class"), "pl-menu__item pl-menu__subtrigger", "subtrigger class list is unchanged");
    assert.equal(sub.getAttribute("aria-haspopup"), "menu", "subtrigger still opens a submenu");
    assert.ok(sub.querySelector(".pl-menu__subarrow"), "the subarrow still renders");
    assert.ok(sub.querySelector(".pl-menu__icon"), "the optional icon slot still renders");
    await openSubMenu(sub);
    // With no theme scope present the submenu still opens, proving MenuSub is usable without a
    // scope. The SubContent mounts in the Menu's shared out-of-scroll node (body-level cascade
    // here), so it is a SIBLING of the main content — never inside the scrolling main `.pl-menu`
    // (whose overflow would clip a side-opening submenu).
    const subContent = [...document.querySelectorAll(".pl-menu")].find((el) => el !== main && /Nested one/.test(el.textContent));
    assert.ok(subContent, "the submenu opens with no theme scope present (usable outside a scope)");
    assert.equal(subContent.getAttribute("class"), "pl-menu", "the submenu content class list is exactly pl-menu (unchanged)");
    assert.equal(subContent.getAttribute("role"), "menu", "and is a Radix menu surface");
    assert.equal(main.contains(subContent), false, "the submenu content is NOT nested inside the scrolling main content (so the overflow cannot clip it)");
    assert.equal(container.contains(subContent), true, "the submenu content stays within the menu's render container (its trigger's cascade), not reparented to document.body");
    assert.equal(main.querySelector(".pl-menu__subtrigger").getAttribute("aria-haspopup"), "menu", "the subtrigger (the submenu's anchor) stays in the main content");
  });
});

// ── Bare MenuSub (no scoped provider) preserves Radix's document.body portal (menu, #609 D) ─
// A MenuSub can be composed inside a RAW Radix dropdown with no enclosing Menu/NavigationMenu —
// so no ScopedThemeContainerProvider is present. It must NOT resolve an own mount node beside
// its subtrigger: that node would live inside the raw parent's scrolling `.pl-menu` content
// (overflow-y:auto), mounting the SubContent inside the scroll container where a side-opening
// submenu is clipped. The pre-#609 behavior is Radix's default — escape to document.body — and
// this restores it. Structural + deterministic: the SubContent must end up OUTSIDE the parent
// content, not inside it (no CSS engine needed).
describe("bare MenuSub without a scoped provider keeps Radix's body portal — not the scroll container (menu, #609 D)", () => {
  it("a MenuSub inside a raw Radix dropdown mounts its SubContent OUTSIDE the parent menu's scrolling content", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    // Raw Radix root/content (NO provider) around the public MenuSub — the exact composition the
    // review flagged. Open controlled so Content renders without a click.
    await act(async () =>
      root.render(
        h(
          RDropdown.Root,
          { open: true, modal: false },
          h(RDropdown.Trigger, { asChild: true }, h("button", { type: "button", className: "bare-trigger" }, "Open")),
          h(
            RDropdown.Portal,
            null,
            h(
              RDropdown.Content,
              { className: "pl-menu bare-main" },
              h(MenuItem, {}, "Top"),
              h(MenuSub, { label: "More" }, h(MenuItem, {}, "Nested one")),
            ),
          ),
        ),
      ),
    );
    await flush();
    mounts.push({ root, container });
    const main = document.querySelector(".pl-menu.bare-main");
    assert.ok(main, "the raw dropdown content is open");
    const subtrigger = main.querySelector(".pl-menu__subtrigger");
    assert.ok(subtrigger, "the bare MenuSub renders its subtrigger inside the parent content");
    await openSubMenu(subtrigger);
    const sub = [...document.querySelectorAll(".pl-menu")].find((el) => el !== main && /Nested one/.test(el.textContent));
    assert.ok(sub, "the bare submenu opens (Radix keyboard ownership) with no provider present");
    assert.equal(sub.getAttribute("role"), "menu", "and is a Radix menu surface");
    // The clip fix: the SubContent must NOT be nested inside the scrolling parent content.
    assert.equal(main.contains(sub), false, "the bare submenu is NOT inside the parent menu's scroll container (so its overflow cannot clip it)");
    // Radix's default portal target is document.body — the submenu escapes there, as before this
    // slice, rather than mounting inside an own node beside the subtrigger within the content.
    assert.equal(document.body.contains(sub), true, "the SubContent escapes to the document.body level (Radix's original default)");
    assert.equal(main.contains(subtrigger), true, "the subtrigger itself stays in the parent content as the submenu's anchor");
  });
});

// ── Collapsed TabBar ghost switcher — first navigation consumer (navigation + navigation-menu.internal, #609 ds-z33) ─
// The responsive TabBar's collapsed branch now opens a themed DS Menu — radio rows to SWITCH the
// active session, plus a per-session management section (OUTSIDE the radio group) to rename/close —
// in place of the OS <select>. These drive the REAL public TabBar through Radix in happy-dom.
// Radix's keyboard/typeahead/roving-focus contract is already proved above against the private
// radio composition the switcher reuses; here we pin the CONSUMER wiring:
//   • the radio set reflects the controlled active tab and selecting a row switches it (and closes);
//   • management (rename/close) acts on a BACKGROUND session without ever selecting it;
//   • an explicit rename hands focus to a SINGLE editor mounted outside the menu — never one per
//     hidden expanded/collapsed branch — and commits once / cancels / is IME-safe (EditableText);
//   • a session removed mid-rename tears the editor down safely; the editor is resize-safe by
//     construction (a sibling of both branches);
//   • the non-responsive server output is byte-for-byte unchanged and the responsive EXPANDED strip
//     equals the non-responsive strip (the switcher is additive — expanded markup is untouched).
// The trigger is opened via keyboard (Enter), Radix's documented DropdownMenuTrigger open key.

const TABBAR_ITEMS = [
  { id: "a", label: "research" },
  { id: "b", label: "draft", badge: 3 },
  { id: "c", label: "review" },
];

async function mountTabBar({
  items = TABBAR_ITEMS,
  initialActive = "a",
  responsive = true,
  withRename = true,
  withClose = true,
  withAdd = true,
  addDisabled = false,
} = {}) {
  const calls = { select: [], rename: [], close: [], add: 0 };
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  let setItemsExternal;
  function Host() {
    const [its, setIts] = React.useState(items);
    const [active, setActive] = React.useState(initialActive);
    setItemsExternal = setIts;
    return h(TabBar, {
      responsive,
      ariaLabel: "Sessions",
      items: its,
      activeId: active,
      onSelect: (id) => {
        calls.select.push(id);
        setActive(id);
      },
      onRename: withRename
        ? (id, label) => {
            calls.rename.push([id, label]);
            setIts((ts) => ts.map((t) => (t.id === id ? { ...t, label } : t)));
          }
        : undefined,
      onClose: withClose
        ? (id) => {
            calls.close.push(id);
            setIts((ts) => ts.filter((t) => t.id !== id));
          }
        : undefined,
      onAdd: withAdd ? () => (calls.add += 1) : undefined,
      addDisabled,
      addDisabledLabel: addDisabled ? "Reusing the empty session" : undefined,
    });
  }
  await act(async () => root.render(h(Host)));
  const record = { root, container };
  mounts.push(record);
  const menu = () => document.querySelector(".pl-menu.pl-tabbar__menu");
  const trigger = () => container.querySelector(".pl-tabbar__switcher");
  // The management submenu whose subtrigger label matches a session (there is one per session).
  const sessionSub = (label) =>
    [...(menu()?.querySelectorAll(".pl-menu__subtrigger") ?? [])].find(
      (s) => s.querySelector(".pl-menu__label")?.textContent === label,
    ) ?? null;
  // The open submenu content is the non-main pl-menu holding the Rename/Close rows.
  const openSubContent = () =>
    [...document.querySelectorAll(".pl-menu")].find((el) => el !== menu() && /Rename|Close/.test(el.textContent)) ?? null;
  return {
    calls,
    container,
    menu,
    trigger,
    sessionSub,
    openSubContent,
    radios: () => [...(menu()?.querySelectorAll('[role="menuitemradio"]') ?? [])],
    checkedRadio: () => (menu()?.querySelector('[role="menuitemradio"][aria-checked="true"]') ?? null),
    addButtons: () => [...container.querySelectorAll(".pl-tabbar__add")],
    editor: () => container.querySelector(".pl-tabbar__editor .pl-editable__input"),
    allEditors: () => [...container.querySelectorAll(".pl-editable__input")],
    openMenu: async () => {
      await act(async () => trigger().focus());
      await keydown(trigger(), "Enter");
      await flush();
    },
    renameSession: async (label) => {
      await openSubMenu(sessionSub(label));
      const row = [...openSubContent().querySelectorAll('[role="menuitem"]')].find((n) => /Rename/.test(n.textContent));
      await clickEl(row);
      await flush();
    },
    closeSession: async (label) => {
      await openSubMenu(sessionSub(label));
      const row = openSubContent().querySelector(".pl-menu__item--destructive");
      await clickEl(row);
      await flush();
    },
    setItems: async (next) => act(async () => setItemsExternal(next)),
    cleanup: async () => {
      await act(async () => root.unmount());
      container.remove();
      const i = mounts.indexOf(record);
      if (i >= 0) mounts.splice(i, 1);
    },
  };
}

describe("collapsed TabBar switcher — selection (navigation, #609)", () => {
  it("shows the active session on the trigger, renders a radio row per tab, and switches on select", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    assert.equal(
      m.trigger().querySelector(".pl-tabbar__switcher-label").textContent,
      "research",
      "the ghost trigger shows the active session's label",
    );
    await m.openMenu();
    assert.ok(m.menu(), "the switcher opens a themed DS menu (not a native select)");
    assert.equal(m.radios().length, 3, "one radio row per tab");
    const checked = m.checkedRadio();
    assert.equal(labelText(checked), "research", "the checked row is the active session");
    assert.equal(m.radios().filter((r) => r.getAttribute("aria-checked") === "true").length, 1, "exactly one row checked");
    // Decorations are label-excluded (same contract as the private composition).
    assert.equal(m.radios()[1].querySelector(".pl-menu__badge").getAttribute("aria-hidden"), "true", "a row badge is aria-hidden");

    await clickEl(m.radios()[1]);
    await flush();
    assert.deepEqual(m.calls.select, ["b"], "selecting a radio row switches the active tab");
    assert.equal(m.menu(), null, "selecting a tab closes the menu");
    assert.deepEqual(m.calls.rename, [], "switching never renames");
    assert.deepEqual(m.calls.close, [], "switching never closes");
  });

  it("Escape dismisses the switcher and returns focus to the ghost trigger (WCAG 2.4.3)", async () => {
    const m = await mountTabBar();
    await m.openMenu();
    assert.ok(m.menu(), "the menu is open");
    await keydown(document.activeElement ?? document.body, "Escape");
    await flush();
    assert.equal(m.menu(), null, "Escape dismisses the switcher menu");
    assert.equal(document.activeElement === m.trigger(), true, "focus returns to the ghost trigger (no handoff armed)");
    assert.deepEqual(m.calls.select, [], "a plain dismissal never selects");
  });

  it("degrades to selection-only when no rename/close/add callbacks are given", async () => {
    const m = await mountTabBar({ withRename: false, withClose: false, withAdd: false });
    await m.openMenu();
    assert.equal(m.radios().length, 3, "the radio switcher still renders");
    assert.equal(m.menu().querySelectorAll(".pl-menu__subtrigger").length, 0, "no per-session management submenus");
    assert.equal(m.menu().querySelectorAll('[role="menuitem"]').length, 0, "no management rows at all");
    assert.equal(m.addButtons().length, 0, "no add affordance without onAdd");
    await clickEl(m.radios()[2]);
    await flush();
    assert.deepEqual(m.calls.select, ["c"], "selection still works");
  });
});

// `TabBarItem.ariaLabel` — an explicit accessible name for one tab. The strip's `role="tab"` would
// otherwise be named from content (label + Count → "Home 3") while the collapsed radio row hides
// its badge (→ "Home"); `ariaLabel` gives both the SAME name, and is strictly additive.
describe("TabBarItem ariaLabel — names the tab and its collapsed radio row (navigation)", () => {
  const ARIA_ITEMS = [
    { id: "home", label: "Home", badge: 3, pinned: true, ariaLabel: "Home, 3 new" },
    { id: "b", label: "draft", badge: 3 },
    { id: "c", label: "review" },
  ];
  const tabByLabel = (container, label) =>
    [...container.querySelectorAll('.pl-tabbar__scroll [role="tab"], [role="tab"]')].find(
      (t) => t.querySelector(".pl-tabbar__label")?.textContent === label,
    ) ?? null;

  it("puts aria-label on the role=tab element and leaves the visible label + Count unchanged", async () => {
    for (const responsive of [false, true]) {
      const m = await mountTabBar({ items: ARIA_ITEMS, initialActive: "b", responsive });
      const tab = tabByLabel(m.container, "Home");
      assert.ok(tab, `the Home tab renders (responsive=${responsive})`);
      assert.equal(tab.getAttribute("role"), "tab");
      assert.equal(tab.getAttribute("aria-label"), "Home, 3 new", "the tab carries the explicit accessible name");
      assert.equal(tab.querySelector(".pl-tabbar__label").textContent, "Home", "the visible label text is still the label");
      assert.equal(tab.querySelector(".pl-count").textContent, "3", "the visible Count badge is unchanged");
      await m.cleanup();
    }
  });

  it("keeps the close button named from the label, not from ariaLabel", async () => {
    const m = await mountTabBar({
      items: [{ id: "x", label: "Inbox", badge: 2, ariaLabel: "Inbox, 2 new" }, ...TABBAR_ITEMS],
      responsive: false,
    });
    const tab = tabByLabel(m.container, "Inbox");
    assert.equal(tab.getAttribute("aria-label"), "Inbox, 2 new");
    assert.equal(tab.querySelector(".pl-tabbar__close").getAttribute("aria-label"), "Close Inbox", "close stays `Close ${label}`");
    await m.cleanup();
  });

  it("collapsed branch: the matching menuitemradio row carries the same aria-label; typeahead still tracks the label", async () => {
    const m = await mountTabBar({ items: ARIA_ITEMS, initialActive: "b" });
    await m.openMenu();
    const row = m.radios().find((r) => labelText(r) === "Home");
    assert.ok(row, "the Home radio row renders");
    assert.equal(row.getAttribute("role"), "menuitemradio");
    assert.equal(row.getAttribute("aria-label"), "Home, 3 new", "the radio row carries the explicit accessible name");
    assert.equal(labelText(row), "Home", "the row's visible primary label is unchanged");
    assert.equal(row.querySelector(".pl-menu__badge").getAttribute("aria-hidden"), "true", "the badge slot stays aria-hidden");

    // Typeahead textValue is still the label ("Home"): "h" lands on the row, "ho" keeps it there,
    // and nothing from the aria-label ("…, 3 new") is matchable.
    await act(async () => m.menu().focus());
    await keydown(m.menu(), "h");
    await flush();
    assert.equal(document.activeElement, row, "typing 'h' jumps to the Home row (textValue = label)");
    await keydown(document.activeElement, "o");
    await flush();
    assert.equal(document.activeElement, row, "'ho' still matches the label-only textValue");
    await m.cleanup();

    const n = await mountTabBar({ items: ARIA_ITEMS, initialActive: "b" });
    await n.openMenu();
    await act(async () => n.menu().focus());
    await keydown(n.menu(), "ArrowDown");
    await flush();
    const parked = document.activeElement;
    assert.equal(parked.getAttribute("role"), "menuitemradio", "focus parked on a row before the no-match probe");
    await keydown(parked, "3");
    await flush();
    assert.equal(document.activeElement, parked, "'3' (only in the aria-label) matches nothing — the aria-label never drives typeahead");
    await n.cleanup();
  });

  it("regression guard: an item without ariaLabel renders no aria-label on its tab or its radio row", async () => {
    const m = await mountTabBar({ items: ARIA_ITEMS, initialActive: "b" });
    for (const label of ["draft", "review"]) {
      const tab = tabByLabel(m.container, label);
      assert.ok(tab, `the ${label} tab renders`);
      assert.equal(tab.hasAttribute("aria-label"), false, `the ${label} tab has no aria-label attribute`);
    }
    await m.openMenu();
    for (const label of ["draft", "review"]) {
      const row = m.radios().find((r) => labelText(r) === label);
      assert.ok(row, `the ${label} radio row renders`);
      assert.equal(row.hasAttribute("aria-label"), false, `the ${label} radio row has no aria-label attribute`);
    }
    await m.cleanup();

    // Server output: an explicit `ariaLabel: undefined` is byte-for-byte the same as omitting it.
    const base = { ariaLabel: "Sessions", activeId: "a", onSelect: () => {}, onClose: () => {} };
    for (const responsive of [false, true]) {
      const without = renderToStaticMarkup(h(TabBar, { ...base, responsive, items: TABBAR_ITEMS }));
      const withUndefined = renderToStaticMarkup(
        h(TabBar, { ...base, responsive, items: TABBAR_ITEMS.map((t) => ({ ...t, ariaLabel: undefined })) }),
      );
      assert.equal(withUndefined, without, `no ariaLabel → unchanged markup (responsive=${responsive})`);
      assert.equal(/role="tab"[^>]*aria-label=/.test(without), false, "no role=tab carries an aria-label");
    }
  });
});

describe("collapsed TabBar switcher — background management never selects (navigation, #609)", () => {
  it("closing a background session calls onClose for that id and never selects it", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    // "review" (id c) is a background session; the radio selection is "research" (a).
    await m.closeSession("review");
    assert.deepEqual(m.calls.close, ["c"], "Close acts on the background session");
    assert.deepEqual(m.calls.select, [], "closing a background session never selects it");
    assert.equal(m.menu(), null, "the menu closes after the management action");
  });

  it("the management section is outside the radio group and renders an action only where its callback exists", async () => {
    const m = await mountTabBar({ withRename: true, withClose: false });
    await m.openMenu();
    const group = m.menu().querySelector('[role="group"]');
    const subs = [...m.menu().querySelectorAll(".pl-menu__subtrigger")];
    assert.equal(subs.length, 3, "one management submenu per session");
    for (const s of subs) assert.equal(group.contains(s), false, "management submenus sit outside the radio selection group");
    await openSubMenu(subs[0]);
    const rows = [...m.openSubContent().querySelectorAll('[role="menuitem"]')];
    assert.equal(rows.length, 1, "only the Rename row renders when onClose is absent");
    assert.match(rows[0].textContent, /Rename/, "and it is the rename affordance");
    assert.equal(m.openSubContent().querySelector(".pl-menu__item--destructive"), null, "no Close row without onClose");
  });
});

describe("collapsed TabBar switcher — rename hands off to one shared editor (navigation, #609)", () => {
  it("rename mounts a SINGLE editor outside the menu, focuses it, suppresses the trigger steal, and never selects the session", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    assert.equal(m.editor(), null, "no editor until rename is chosen");
    await m.renameSession("review"); // background session (active is "research")
    assert.equal(m.menu(), null, "choosing Rename closes the switcher menu");
    const editor = m.editor();
    assert.ok(editor, "a rename editor mounts outside the menu");
    assert.equal(m.allEditors().length, 1, "exactly ONE editor input exists — no dual hidden editor across the branches");
    assert.equal(document.activeElement === editor, true, "focus is handed to the editor (not stolen back by the trigger)");
    assert.equal(document.activeElement === m.trigger(), false, "the ghost trigger does not refocus");
    assert.deepEqual(m.calls.select, [], "renaming a background session never selects it");
    assert.deepEqual(m.calls.rename, [], "no rename fires until the edit is committed");
    // The expanded strip shows the session's plain label while editing — the single editor lives
    // outside both branches, so it is never duplicated into the hidden strip.
    const stripLabels = [...m.container.querySelectorAll(".pl-tabbar .pl-tabbar__label")].map((n) => n.textContent);
    assert.deepEqual(stripLabels, ["research", "draft", "review"], "the expanded strip carries plain labels (no inline editor)");
    // Resize-safety is structural: the editor is a sibling of BOTH branches, so the container query
    // that hides one branch can never unmount an in-progress edit.
    const wrap = m.container.querySelector(".pl-tabbar-wrap--responsive");
    const editorBox = m.container.querySelector(".pl-tabbar__editor");
    assert.equal(editorBox.parentElement === wrap, true, "the editor is a direct child of the responsive wrap");
    assert.equal(m.container.querySelector(".pl-tabbar").contains(editorBox), false, "not inside the expanded strip");
    assert.equal(m.container.querySelector(".pl-tabbar__collapsed").contains(editorBox), false, "not inside the collapsed branch");
  });

  it("commits the rename exactly once on Enter, then closes the editor — still never selecting the session", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    await m.renameSession("review");
    const editor = m.editor();
    await act(async () => {
      editor.value = "reviewed";
      editor.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await keydown(editor, "Enter");
    await flush();
    assert.deepEqual(m.calls.rename, [["c", "reviewed"]], "Enter commits the rename once with the settled value");
    assert.equal(m.editor(), null, "the editor closes after commit");
    assert.deepEqual(m.calls.select, [], "committing a background rename still never selects it");
    // A trailing blur after the keyboard commit must not double-fire (EditableText finalizes once).
    assert.deepEqual(m.calls.rename, [["c", "reviewed"]], "no duplicate commit");
  });

  it("Escape cancels the rename: no onRename, editor closes, label unchanged", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    await m.renameSession("draft");
    const editor = m.editor();
    await act(async () => {
      editor.value = "scrapped";
      editor.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await keydown(editor, "Escape");
    await flush();
    assert.deepEqual(m.calls.rename, [], "Escape cancels — no rename fires");
    assert.equal(m.editor(), null, "the editor closes on cancel");
  });

  it("is IME-safe: Enter while a composition is open does not commit; it commits after the composition closes", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    await m.renameSession("review");
    const editor = m.editor();
    await act(async () => editor.dispatchEvent(new window.Event("compositionstart", { bubbles: true })));
    await act(async () => {
      editor.value = "レビュー";
      editor.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await keydown(editor, "Enter"); // belongs to the IME while composing
    await flush();
    assert.deepEqual(m.calls.rename, [], "Enter during composition does not commit a half-formed draft");
    await act(async () => editor.dispatchEvent(new window.Event("compositionend", { bubbles: true })));
    await keydown(editor, "Enter");
    await flush();
    assert.deepEqual(m.calls.rename, [["c", "レビュー"]], "after the composition closes, Enter commits the composed text");
  });

  it("tears the editor down safely when the session being renamed is removed mid-edit", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    await m.renameSession("review"); // id c
    assert.ok(m.editor(), "editing started");
    await m.setItems([
      { id: "a", label: "research" },
      { id: "b", label: "draft", badge: 3 },
    ]);
    assert.equal(m.editor(), null, "removing the edited session unmounts the editor without throwing");
    assert.equal(m.allEditors().length, 0, "no orphaned editor remains");
  });
});

describe("collapsed TabBar switcher — add affordance (navigation, #609)", () => {
  it("keeps the add '+' beside the trigger and honors addDisabled / addDisabledLabel", async () => {
    const disabled = await mountTabBar({ addDisabled: true });
    const add = disabled.addButtons()[disabled.addButtons().length - 1]; // the collapsed-branch add
    assert.ok(add, "the add button renders beside the ghost trigger");
    assert.equal(add.disabled, true, "addDisabled dims and disables the add button");
    assert.equal(add.getAttribute("title"), "Reusing the empty session", "addDisabledLabel is the tooltip");
    await clickEl(add);
    assert.equal(disabled.calls.add, 0, "a disabled add refuses the click");
    await disabled.cleanup();

    const enabled = await mountTabBar();
    const addEnabled = enabled.addButtons()[enabled.addButtons().length - 1];
    assert.equal(addEnabled.disabled, false, "the add button is enabled by default");
    await clickEl(addEnabled);
    assert.equal(enabled.calls.add, 1, "clicking the enabled add fires onAdd");
  });
});

describe("TabBar responsive switcher is additive — server output unchanged (navigation, #609)", () => {
  const fixture = {
    ariaLabel: "Sessions",
    items: TABBAR_ITEMS,
    activeId: "a",
    onSelect: () => {},
    onClose: () => {},
    onAdd: () => {},
  };

  it("non-responsive server output is deterministic and carries no switcher/menu/wrap", () => {
    const a = renderToStaticMarkup(h(TabBar, { ...fixture }));
    const b = renderToStaticMarkup(h(TabBar, { ...fixture }));
    assert.equal(a, b, "non-responsive SSR is byte-identical across renders (same fixtures)");
    assert.ok(a.startsWith('<div class="pl-tabbar"'), "the non-responsive root is exactly the plain strip");
    assert.equal(/pl-tabbar-wrap/.test(a), false, "no responsive wrap in non-responsive output");
    assert.equal(/pl-tabbar__switcher/.test(a), false, "no collapsed ghost switcher in non-responsive output");
    assert.equal(/pl-menu/.test(a), false, "no menu is rendered in non-responsive output");
  });

  it("the responsive EXPANDED strip is byte-identical to the non-responsive strip (expanded markup untouched)", async () => {
    // Client-render both with identical props; compare the .pl-tabbar strip's outerHTML. The
    // responsive wrap only ADDS the collapsed branch + (optional) editor — the strip is unchanged.
    const nrContainer = document.createElement("div");
    document.body.appendChild(nrContainer);
    const nrRoot = createRoot(nrContainer);
    await act(async () => nrRoot.render(h(TabBar, { ...fixture })));
    mounts.push({ root: nrRoot, container: nrContainer });

    const rContainer = document.createElement("div");
    document.body.appendChild(rContainer);
    const rRoot = createRoot(rContainer);
    await act(async () => rRoot.render(h(TabBar, { ...fixture, responsive: true })));
    mounts.push({ root: rRoot, container: rContainer });

    const nrStrip = nrContainer.querySelector(".pl-tabbar");
    const rStrip = rContainer.querySelector(".pl-tabbar-wrap--responsive > .pl-tabbar");
    assert.ok(nrStrip && rStrip, "both strips render");
    assert.equal(rStrip.outerHTML, nrStrip.outerHTML, "the responsive expanded strip equals the non-responsive strip");
    assert.ok(rContainer.querySelector(".pl-tabbar__collapsed"), "the responsive wrap additionally renders the collapsed branch");
  });
});

// ── Trigger accessible name (navigation, #609 — WCAG 2.5.3 Label in Name / 4.1.2 Name, Role, Value) ─
// The ghost trigger VISIBLY shows the active session's label. Its computed accessible name must
// CONTAIN that visible text (not replace it with the bare menu label), include the menu's context
// so the control is self-describing, and fall back meaningfully when there is no active session.
// happy-dom does not compute AT accessible names, so these assert the mechanism that produces one:
// the aria-label string and the visible label node it must contain.
describe("collapsed TabBar switcher — trigger accessible name (navigation, #609)", () => {
  it("contains the FULL visible active label (even when truncated) plus the menu context", async () => {
    const longLabel = "draft responses to the long-running onboarding thread";
    const m = await mountTabBar({
      initialActive: "b",
      items: [
        { id: "a", label: "research" },
        { id: "b", label: longLabel, badge: 3 },
        { id: "c", label: "review" },
      ],
    });
    const trigger = m.trigger();
    const visible = trigger.querySelector(".pl-tabbar__switcher-label").textContent;
    const name = trigger.getAttribute("aria-label");
    assert.equal(visible, longLabel, "the visible label is the full active session label (CSS clips it; the DOM keeps all of it)");
    assert.ok(name.includes(longLabel), "label-in-name: the accessible name contains the complete visible label, not an ellipsized slice");
    assert.ok(name.includes("Sessions"), "the accessible name also carries the menu's context");
    assert.notEqual(name, "Sessions", "the context does NOT replace the visible session name (the pre-fix 2.5.3 failure)");
    assert.ok(name.indexOf(longLabel) < name.indexOf("Sessions"), "the visible label leads the name so speech input 'click <label>' matches the on-screen text");
  });

  it("falls back to the context label alone when no active session is present", async () => {
    const m = await mountTabBar({ initialActive: "does-not-exist" });
    const trigger = m.trigger();
    assert.equal(trigger.getAttribute("aria-label"), "Sessions", "a missing active tab yields the context label, never an empty/absent name");
    assert.equal(trigger.querySelector(".pl-tabbar__switcher-label").textContent, "Sessions", "and the visible label shows that same fallback");
  });

  it("keeps the menu and radio-group names distinct from the trigger's (the group label stays meaningful)", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    assert.equal(m.menu().getAttribute("aria-label"), "Sessions", "the menu surface keeps the context label");
    assert.equal(m.menu().querySelector('[role="group"]').getAttribute("aria-label"), "Sessions", "the radio selection group keeps the context label");
    assert.ok(m.trigger().getAttribute("aria-label").includes("research"), "while the trigger's name additionally names the active session");
  });
});

// ── Focus restoration when a rename ends (navigation, #609 — WCAG 2.4.3 Focus Order / 2.4.7 Focus Visible) ─
// Close-autofocus hands focus menu→editor (proved above). These prove the reverse handoff
// editor→navigation: when an in-progress rename ends — Enter/Escape, or the edited session being
// removed — focus is restored to a surviving, VISIBLE nav control instead of being dropped to
// <body>; a deliberate blur to another control is respected (never stolen back); and across a
// resize that swapped the collapsed/expanded branches, focus lands on whichever is on screen.
// These assert real post-end document.activeElement, not an editor count.
describe("collapsed TabBar switcher — focus restoration when a rename ends (navigation, #609)", () => {
  it("Enter commit returns focus to the visible ghost trigger — not dropped to <body>", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    await m.renameSession("review"); // background session, id "c"
    const editor = m.editor();
    assert.equal(document.activeElement === editor, true, "the editor holds focus during the rename");
    await act(async () => {
      editor.value = "reviewed";
      editor.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await keydown(editor, "Enter");
    await flush();
    assert.equal(m.editor(), null, "the editor closed after commit");
    assert.deepEqual(m.calls.rename, [["c", "reviewed"]], "the rename committed once");
    assert.equal(document.activeElement === m.trigger(), true, "focus returns to the surviving ghost trigger");
    assert.notEqual(document.activeElement, document.body, "focus is never left on <body>");
  });

  it("Escape cancel returns focus to the visible ghost trigger", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    await m.renameSession("review");
    const editor = m.editor();
    await keydown(editor, "Escape");
    await flush();
    assert.equal(m.editor(), null, "the editor closed on cancel");
    assert.deepEqual(m.calls.rename, [], "cancel committed nothing");
    assert.equal(document.activeElement === m.trigger(), true, "focus returns to the ghost trigger after cancel");
  });

  it("a deliberate blur to another control is NOT stolen back to the nav", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    await m.renameSession("draft");
    const editor = m.editor();
    assert.equal(document.activeElement === editor, true, "the editor is focused at rename start");
    // The user deliberately clicks/focuses an unrelated control; EditableText commits on blur,
    // which React 19 delivers via a bubbling focusout.
    const other = document.createElement("button");
    other.textContent = "elsewhere";
    m.container.appendChild(other);
    await act(async () => other.focus());
    await act(async () => editor.dispatchEvent(new window.Event("focusout", { bubbles: true })));
    await flush();
    assert.equal(m.editor(), null, "the blur ended the edit");
    assert.equal(document.activeElement === other, true, "focus stays on the deliberately-focused control");
    assert.equal(document.activeElement === m.trigger(), false, "the ghost trigger did not grab focus back");
  });

  it("edited-session removal restores focus to a survivor, clears editing, and a re-added id does not resurrect it", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    await m.renameSession("review"); // id "c"
    assert.equal(document.activeElement === m.editor(), true, "the editor holds focus");
    // The renamed session is removed out from under the editor (reconciliation unmount).
    await m.setItems([
      { id: "a", label: "research" },
      { id: "b", label: "draft", badge: 3 },
    ]);
    await flush();
    assert.equal(m.editor(), null, "the editor unmounts");
    assert.equal(m.allEditors().length, 0, "no orphaned editor remains");
    assert.equal(document.activeElement === m.trigger(), true, "focus is restored to the surviving ghost trigger, not dropped to <body>");
    // Re-adding the SAME id must not resurrect the editor — the stale editingId was cleared.
    await m.setItems([
      { id: "a", label: "research" },
      { id: "b", label: "draft", badge: 3 },
      { id: "c", label: "review" },
    ]);
    await flush();
    assert.equal(m.editor(), null, "re-adding the removed id does not resurrect the rename editor");
  });

  it("restores focus to whichever branch is VISIBLE after a resize (the expanded tab when the collapsed branch is hidden)", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await m.openMenu();
    await m.renameSession("draft"); // background session
    // Simulate the container query resolving to the EXPANDED strip: hide the collapsed branch.
    const collapsed = m.container.querySelector(".pl-tabbar__collapsed");
    await act(async () => {
      collapsed.style.display = "none";
    });
    const editor = m.editor();
    await keydown(editor, "Escape");
    await flush();
    assert.equal(m.editor(), null, "the edit ended");
    const activeTab = m.container.querySelector(".pl-tabbar .pl-tabbar__tab--active");
    assert.ok(activeTab, "the expanded strip's active tab exists");
    assert.equal(document.activeElement === activeTab, true, "focus restored to the visible expanded tab");
    assert.equal(document.activeElement === m.trigger(), false, "the hidden ghost trigger is skipped as a focus target");
  });
});

// ── Responsive TabBar — double-click renames IN PLACE inside the expanded tab (navigation) ─
// A rename has an origin. Started from the collapsed switcher's "Rename…" row it uses the single
// shared `.pl-tabbar__editor` (proved above). Started by double-clicking a tab in the expanded
// strip it must edit in place inside that tab — exactly like the non-responsive TabBar — and
// never open the full-width shared row. Either way at most ONE editor input exists.
// (`dblclick` is the shared helper declared with the pinned-tab harness below — hoisted.)
const stripTabs = (m) => [...m.container.querySelectorAll(".pl-tabbar .pl-tabbar__tab")];
async function typeDraft(input, value) {
  await act(async () => {
    input.value = value;
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

describe("responsive TabBar — double-click renames in place inside the expanded tab (navigation)", () => {
  it("mounts the rename input INSIDE the double-clicked tab — no shared editor row, exactly one input, focused", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    const tab = stripTabs(m)[2]; // "review" — a background session
    await dblclick(tab);
    await flush();
    const inputs = m.allEditors();
    assert.equal(inputs.length, 1, "exactly ONE editor input exists in the TabBar");
    assert.equal(tab.contains(inputs[0]), true, "the input is mounted inside the double-clicked .pl-tabbar__tab");
    assert.equal(inputs[0].value, "review", "it edits that tab's label");
    assert.equal(m.container.querySelector(".pl-tabbar__editor"), null, "the shared full-width editor row does not render");
    assert.equal(tab.querySelector(".pl-tabbar__label"), null, "the input replaces the tab's label");
    assert.equal(document.activeElement === inputs[0], true, "the inline input has focus");
    assert.deepEqual(m.calls.rename, [], "no rename fires until the edit is committed");
    const others = stripTabs(m)
      .filter((t) => t !== tab)
      .map((t) => t.querySelector(".pl-tabbar__label")?.textContent);
    assert.deepEqual(others, ["research", "draft"], "the other tabs keep their plain labels");
  });

  it("Enter commits once via onRename with the edited id + value, and focus returns to that tab", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    const tab = stripTabs(m)[2];
    await dblclick(tab);
    await flush();
    const input = m.allEditors()[0];
    await typeDraft(input, "reviewed");
    await keydown(input, "Enter");
    await flush();
    assert.deepEqual(m.calls.rename, [["c", "reviewed"]], "Enter commits exactly once with the edited id and value");
    assert.equal(m.allEditors().length, 0, "the inline editor closes after commit");
    assert.equal(m.container.querySelector(".pl-tabbar__editor"), null, "the shared editor never appears");
    assert.equal(stripTabs(m)[2] === tab, true, "the edited tab element survives the rename");
    assert.equal(tab.querySelector(".pl-tabbar__label").textContent, "reviewed", "the tab shows the new label");
    assert.equal(document.activeElement === tab, true, "focus returns to the edited tab — not <body>, not the ghost trigger");
    assert.deepEqual(m.calls.select, [], "renaming a background tab never selects it");
  });

  it("Escape cancels with no onRename call, and focus returns to that tab", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    const tab = stripTabs(m)[1]; // "draft"
    await dblclick(tab);
    await flush();
    const input = m.allEditors()[0];
    await typeDraft(input, "scrapped");
    await keydown(input, "Escape");
    await flush();
    assert.deepEqual(m.calls.rename, [], "Escape cancels — no rename fires");
    assert.equal(m.allEditors().length, 0, "the inline editor closes on cancel");
    assert.equal(tab.querySelector(".pl-tabbar__label").textContent, "draft", "the label is unchanged");
    assert.equal(document.activeElement === tab, true, "focus returns to the edited tab");
    assert.deepEqual(m.calls.select, [], "cancelling never selects");
  });

  it("a deliberate blur to another control is NOT stolen back to the tab", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    const tab = stripTabs(m)[1];
    await dblclick(tab);
    await flush();
    const input = m.allEditors()[0];
    const other = document.createElement("button");
    other.textContent = "elsewhere";
    m.container.appendChild(other);
    await act(async () => other.focus());
    await act(async () => input.dispatchEvent(new window.Event("focusout", { bubbles: true })));
    await flush();
    assert.equal(m.allEditors().length, 0, "the blur ended the edit");
    assert.equal(document.activeElement === other, true, "focus stays on the deliberately-focused control");
  });

  it("double-clicking a pinned tab still mounts no editor", async () => {
    const m = await mountTabBar({
      initialActive: "a",
      items: [
        { id: "p", label: "home", pinned: true },
        { id: "a", label: "research" },
      ],
    });
    const pinnedTab = m.container.querySelector(".pl-tabbar .pl-tabbar__tab--pinned");
    assert.ok(pinnedTab, "the pinned tab renders in the expanded strip");
    await dblclick(pinnedTab);
    await flush();
    assert.equal(m.allEditors().length, 0, "a pinned tab cannot be renamed — no inline editor");
    assert.equal(m.container.querySelector(".pl-tabbar__editor"), null, "and no shared editor row");
  });

  it("a menu-origin rename after a strip-origin one still uses the single shared editor (origin does not leak)", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    const tab = stripTabs(m)[2];
    await dblclick(tab);
    await flush();
    await keydown(m.allEditors()[0], "Escape");
    await flush();
    await m.openMenu();
    await m.renameSession("review");
    assert.ok(m.editor(), "the Rename menu row mounts the shared editor");
    assert.equal(m.allEditors().length, 1, "still exactly one editor input");
    assert.equal(tab.contains(m.editor()), false, "and it is not inside the expanded tab");
    assert.equal(document.activeElement === m.editor(), true, "the shared editor receives focus");
  });

  it("removing the tab being renamed in place tears the editor down and does not resurrect it on re-add", async () => {
    const m = await mountTabBar({ initialActive: "a" });
    await dblclick(stripTabs(m)[2]);
    await flush();
    assert.equal(m.allEditors().length, 1, "editing started in place");
    await m.setItems(TABBAR_ITEMS.slice(0, 2));
    await flush();
    assert.equal(m.allEditors().length, 0, "the editor unmounts with its tab");
    assert.notEqual(document.activeElement, document.body, "focus is restored to a surviving nav control");
    await m.setItems(TABBAR_ITEMS);
    await flush();
    assert.equal(m.allEditors().length, 0, "re-adding the id does not resurrect the editor");
  });

  it("ends the rename WITHOUT committing and focuses the visible switcher when the strip is hidden mid-rename (resize)", async () => {
    // Capture the component's ResizeObserver so the test can deliver a resize notification.
    const RealRO = globalThis.ResizeObserver;
    const observers = [];
    globalThis.ResizeObserver = class {
      constructor(cb) {
        this.cb = cb;
        this.targets = [];
        this.disconnected = false;
        observers.push(this);
      }
      observe(el) {
        this.targets.push(el);
      }
      unobserve() {}
      disconnect() {
        this.disconnected = true;
      }
    };
    try {
      const m = await mountTabBar({ initialActive: "a" });
      const wrap = m.container.querySelector(".pl-tabbar-wrap--responsive");
      const live = () => observers.filter((o) => !o.disconnected && o.targets.includes(wrap));
      assert.equal(live().length, 0, "nothing observes the wrap while no strip-origin rename is active");
      const tab = stripTabs(m)[2];
      await dblclick(tab);
      await flush();
      const input = m.allEditors()[0];
      await typeDraft(input, "half-typed");
      assert.equal(live().length, 1, "the wrap is observed while a strip-origin rename is active");
      const observer = live()[0];
      // A resize that leaves the strip visible changes nothing.
      await act(async () => observer.cb([]));
      assert.equal(m.allEditors().length, 1, "a resize that keeps the strip visible keeps the rename going");
      // The container query swaps to the collapsed branch: the expanded strip is hidden.
      await act(async () => {
        m.container.querySelector(".pl-tabbar").style.display = "none";
      });
      await act(async () => observer.cb([]));
      await flush();
      assert.equal(m.allEditors().length, 0, "the in-place rename ended");
      assert.deepEqual(m.calls.rename, [], "…without committing the draft");
      assert.equal(document.activeElement === m.trigger(), true, "focus moved to the visible ghost switcher");
      assert.equal(observer.disconnected, true, "the observer is disconnected once the rename ends");
    } finally {
      globalThis.ResizeObserver = RealRO;
    }
  });
});

describe("non-responsive TabBar — double-click still renames in place (navigation)", () => {
  it("mounts the inline editor in the tab and commits once on Enter", async () => {
    const m = await mountTabBar({ responsive: false, initialActive: "a" });
    const tab = stripTabs(m)[1];
    await dblclick(tab);
    await flush();
    const inputs = m.allEditors();
    assert.equal(inputs.length, 1, "one inline editor");
    assert.equal(tab.contains(inputs[0]), true, "inside the double-clicked tab");
    assert.equal(m.container.querySelector(".pl-tabbar__editor"), null, "no shared editor on the non-responsive path");
    await typeDraft(inputs[0], "drafted");
    await keydown(inputs[0], "Enter");
    await flush();
    assert.deepEqual(m.calls.rename, [["b", "drafted"]], "Enter commits once");
    assert.equal(m.allEditors().length, 0, "the editor closes");
  });
});

// ── Switcher styling is tokenized, not hardcoded (ui-css/navigation.css, #609) ─
describe("collapsed TabBar switcher — font-size is a live token (navigation.css, #609)", () => {
  const css = readFileSync(resolve(__dirname, "../../ui-css/styles/navigation.css"), "utf8");
  const block = css.match(/\.pl-tabbar__switcher \{([^}]*)\}/)?.[1] ?? "";
  it("drives the switcher font-size from --pl-font-size-sm, with no hardcoded px", () => {
    assert.ok(block, "the .pl-tabbar__switcher rule exists");
    assert.match(block, /font-size:\s*var\(--pl-font-size-sm\)/, "font-size uses the live design token");
    assert.doesNotMatch(block, /font-size:\s*13px/, "no hardcoded 13px remains");
  });
});

// ── Collapsed Tabs + SideNav ghost switcher — second/third navigation consumers (navigation + ──
//    navigation-menu.internal, protoContent#609 ds-o0k) ─
// The responsive Tabs' and SideNav's collapsed branches now open the SAME themed radio DS Menu
// the TabBar uses (ds-z33), in place of the OS <select>. Neither exposes per-item handlers, so the
// menu is radio-only — no management section, no rename editor. Radix's keyboard/typeahead/roving-
// focus/selection contract is proved above against the private radio composition they reuse; here
// we pin the CONSUMER wiring: the radio set reflects the controlled active item and selecting a row
// switches it (and closes); icon/badge/active-check slots and a collapsed SVG lock render; a
// disabled OR locked row is refused exactly as the old <select> was; a rich ReactNode label keeps
// its full accessible name while typeahead/the trigger name use extracted primary text (id fallback
// for opaque content); SideNav's required ariaLabel + group headings + pinned header are preserved;
// and the non-responsive server output is byte-for-byte unchanged with the expanded strip/rail
// untouched. The trigger is opened via keyboard (Enter), Radix's DropdownMenuTrigger open key.

const TABS_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "activity", label: "Activity", badge: 12, icon: h("svg", { viewBox: "0 0 16 16" }) },
  { id: "settings", label: "Settings" },
  { id: "locked", label: "Locked", locked: true },
  { id: "off", label: "Off", disabled: true },
];

async function mountTabs(opts = {}) {
  const { items = TABS_ITEMS, initialActive = "overview", responsive = true, variant, attached } = opts;
  // Default to "Section", but allow an EXPLICIT `ariaLabel: undefined` to exercise the optional-
  // label fallback (a destructuring default would coerce undefined back to "Section").
  const ariaLabel = "ariaLabel" in opts ? opts.ariaLabel : "Section";
  const calls = { select: [] };
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  function Host() {
    const [active, setActive] = React.useState(initialActive);
    return h(Tabs, {
      responsive,
      ariaLabel,
      items,
      variant,
      attached,
      active,
      onSelect: (id) => {
        calls.select.push(id);
        setActive(id);
      },
    });
  }
  await act(async () => root.render(h(Host)));
  const record = { root, container };
  mounts.push(record);
  const menu = () => document.querySelector(".pl-menu.pl-tabs__menu");
  const trigger = () => container.querySelector(".pl-tabs__switcher");
  return {
    calls,
    container,
    menu,
    trigger,
    radios: () => [...(menu()?.querySelectorAll('[role="menuitemradio"]') ?? [])],
    checkedRadio: () => menu()?.querySelector('[role="menuitemradio"][aria-checked="true"]') ?? null,
    openMenu: async () => {
      await act(async () => trigger().focus());
      await keydown(trigger(), "Enter");
      await flush();
    },
    cleanup: async () => {
      await act(async () => root.unmount());
      container.remove();
      const i = mounts.indexOf(record);
      if (i >= 0) mounts.splice(i, 1);
    },
  };
}

describe("collapsed Tabs switcher — selection + slots (navigation, #609)", () => {
  it("shows the active tab on the trigger, renders a radio row per tab with icon/badge/check, and switches on select", async () => {
    const m = await mountTabs({ initialActive: "overview" });
    assert.equal(m.trigger().querySelector(".pl-tabs__switcher-label").textContent, "Overview", "the ghost trigger shows the active tab's label");
    await m.openMenu();
    assert.ok(m.menu(), "the switcher opens a themed DS menu (not a native select)");
    assert.equal(m.container.querySelector("select"), null, "no native <select> remains in the collapsed path");
    assert.equal(m.radios().length, 5, "one radio row per tab");
    const checked = m.checkedRadio();
    assert.equal(labelText(checked), "Overview", "the checked row is the active tab");
    assert.equal(m.radios().filter((r) => r.getAttribute("aria-checked") === "true").length, 1, "exactly one row checked");
    assert.ok(checked.querySelector(".pl-menu__radio-check"), "the active row carries the check-indicator slot");
    const activity = m.radios()[1];
    assert.ok(activity.querySelector(".pl-menu__icon"), "the icon slot renders");
    assert.equal(activity.querySelector(".pl-menu__badge").getAttribute("aria-hidden"), "true", "the badge is aria-hidden (decorative, label-excluded)");

    await clickEl(m.radios()[2]); // Settings
    await flush();
    assert.deepEqual(m.calls.select, ["settings"], "selecting a radio row switches the active tab");
    assert.equal(m.menu(), null, "selecting closes the menu");
  });

  it("preserves the optional Tabs ariaLabel fallback ('Select tab') on the menu/trigger context", async () => {
    const m = await mountTabs({ ariaLabel: undefined, initialActive: "overview" });
    await m.openMenu();
    assert.equal(m.menu().getAttribute("aria-label"), "Select tab", "with no ariaLabel the menu context falls back to 'Select tab'");
    assert.ok(accName(m.trigger()).includes("Select tab"), "and so does the trigger's computed name");
  });
});

describe("collapsed Tabs switcher — disabled/locked refusal + collapsed SVG lock (navigation, #609)", () => {
  it("refuses a disabled OR locked row (as the old <select> did), skips them in roving focus, and shows an SVG lock (never the emoji)", async () => {
    const m = await mountTabs({ initialActive: "overview" });
    await m.openMenu();
    const locked = m.radios()[3];
    const off = m.radios()[4];
    assert.equal(locked.getAttribute("aria-disabled"), "true", "a locked row is disabled");
    assert.equal(off.getAttribute("aria-disabled"), "true", "a disabled row is disabled");
    const lockSvg = locked.querySelector(".pl-menu__badge svg");
    assert.ok(lockSvg, "the locked row renders a lock in its trailing slot");
    assert.equal(lockSvg.getAttribute("class"), "pl-nav-switcher__lock", "the collapsed lock is the SVG glyph");
    assert.equal(off.querySelector(".pl-nav-switcher__lock"), null, "a plain disabled row has no lock");
    assert.equal(/🔒/.test(m.menu().textContent), false, "the collapsed menu never renders the strip's 🔒 emoji");

    await clickEl(locked);
    await keydown(locked, "Enter");
    await flush();
    assert.deepEqual(m.calls.select, [], "neither pointer nor Enter selects a disabled/locked row");

    // Roving focus skips both trailing disabled rows and loops back to the first enabled row.
    await act(async () => m.menu().focus());
    await keydown(m.menu(), "ArrowDown");
    await flush(); // Overview
    await keydown(document.activeElement, "ArrowDown");
    await flush(); // Activity
    await keydown(document.activeElement, "ArrowDown");
    await flush(); // Settings
    await keydown(document.activeElement, "ArrowDown");
    await flush(); // skips Locked + Off, loops to Overview
    assert.equal(labelText(document.activeElement), "Overview", "navigation skips disabled + locked rows (loops past them)");
  });
});

describe("collapsed Tabs switcher — keyboard navigation + dismiss (navigation, #609)", () => {
  const NAV = [
    { id: "overview", label: "Overview" },
    { id: "activity", label: "Activity" },
    { id: "settings", label: "Settings" },
    { id: "contrast", label: "Contrast" },
  ];
  it("roves with Home/End, loops with ArrowUp, selects on Enter and Space", async () => {
    const m = await mountTabs({ items: NAV, initialActive: "overview" });
    await m.openMenu();
    await act(async () => m.menu().focus());
    await keydown(m.menu(), "End");
    await flush();
    assert.equal(labelText(document.activeElement), "Contrast", "End focuses the last row");
    await keydown(document.activeElement, "Home");
    await flush();
    assert.equal(labelText(document.activeElement), "Overview", "Home focuses the first row");
    await keydown(document.activeElement, "ArrowUp");
    await flush();
    assert.equal(labelText(document.activeElement), "Contrast", "loop: ArrowUp from the first row wraps to the last");
    await keydown(document.activeElement, "Enter");
    await flush();
    assert.deepEqual(m.calls.select, ["contrast"], "Enter selects the focused row");
  });

  it("selects the focused row on Space", async () => {
    const m = await mountTabs({ items: NAV, initialActive: "overview" });
    await m.openMenu();
    await act(async () => m.menu().focus());
    await keydown(m.menu(), "ArrowDown");
    await flush();
    await keydown(document.activeElement, "ArrowDown");
    await flush();
    await keydown(document.activeElement, " ");
    await flush();
    assert.deepEqual(m.calls.select, ["activity"], "Space selects the focused row");
  });

  it("Escape dismisses and returns focus to the ghost trigger (WCAG 2.4.3)", async () => {
    const m = await mountTabs({ items: NAV, initialActive: "overview" });
    await m.openMenu();
    assert.ok(m.menu(), "the menu is open");
    await keydown(document.activeElement ?? document.body, "Escape");
    await flush();
    assert.equal(m.menu(), null, "Escape dismisses the switcher");
    assert.equal(document.activeElement === m.trigger(), true, "focus returns to the ghost trigger");
    assert.deepEqual(m.calls.select, [], "a plain dismissal never selects");
  });
});

describe("collapsed Tabs switcher — rich label primary text + label-only typeahead (navigation, #609)", () => {
  const Opaque = () => h("span", null, "Zebra");
  const items = [
    { id: "a", label: h("strong", null, "Light") },
    { id: "opq", label: h(Opaque) },
    { id: "c", label: "Contrast" },
  ];
  it("preserves a rich ReactNode label, extracts intrinsic primary text for typeahead, and falls back to id for an opaque component", async () => {
    const a = await mountTabs({ items, initialActive: "a" });
    await a.openMenu();
    assert.ok(a.radios()[0].querySelector(".pl-menu__label strong"), "the rich <strong> label node is preserved in the row");
    await act(async () => a.menu().focus());
    await keydown(a.menu(), "l");
    await flush();
    assert.equal(labelText(document.activeElement), "Light", "typeahead matches the intrinsic label's extracted primary text");
    await a.cleanup();

    // Opaque component label: never evaluated → no text extracted → the stable id drives typeahead.
    const b = await mountTabs({ items, initialActive: "a" });
    await b.openMenu();
    await act(async () => b.menu().focus());
    await keydown(b.menu(), "o");
    await flush();
    assert.equal(labelText(document.activeElement), "Zebra", "typing the id's first letter ('o' for 'opq') jumps to the opaque row (whose visible text is 'Zebra')");
    await b.cleanup();

    const c = await mountTabs({ items, initialActive: "a" });
    await c.openMenu();
    await act(async () => c.menu().focus());
    await keydown(c.menu(), "ArrowDown");
    await flush();
    assert.equal(labelText(document.activeElement), "Light", "focus parked on a known row before the no-match probe");
    await keydown(document.activeElement, "z");
    await flush();
    assert.equal(labelText(document.activeElement), "Light", "the opaque component's rendered text ('Zebra') never drives typeahead — 'z' matches nothing, focus is unchanged");
    await c.cleanup();
  });

  it("extracts primary text through a transparent Fragment label for typeahead (still never executing components)", async () => {
    const fragItems = [
      { id: "alpha", label: "Alpha" },
      { id: "frag", label: h(React.Fragment, null, "Frag", h("span", null, "ment")) },
    ];
    const m = await mountTabs({ items: fragItems, initialActive: "alpha" });
    await m.openMenu();
    await act(async () => m.menu().focus());
    await keydown(m.menu(), "f");
    await flush();
    assert.equal(labelText(document.activeElement), "Fragment", "typing 'f' matches the Fragment label's extracted primary text, not the id");
    await m.cleanup();
  });
});

describe("collapsed Tabs switcher — trigger accessible name (navigation, #609 — WCAG 2.5.3/4.1.2)", () => {
  it("leads with the full visible active label (even when long/rich) then the menu context, and falls back to the context alone", async () => {
    const longLabel = "Overview of the long-running onboarding workstream";
    const m = await mountTabs({
      ariaLabel: "Section",
      initialActive: "a",
      items: [
        { id: "a", label: h("strong", null, longLabel) },
        { id: "b", label: "Activity" },
      ],
    });
    // The browser-COMPUTED name (not merely an aria-label attribute): composed via aria-labelledby
    // from the rendered label span + the hidden context span.
    const name = accName(m.trigger());
    assert.ok(name.includes(longLabel), "label-in-name: the accessible name contains the complete active label text");
    assert.ok(name.includes("Section"), "and carries the menu's context");
    assert.ok(name.indexOf(longLabel) < name.indexOf("Section"), "the visible label leads the name (speech input 'click <label>' matches on-screen text)");
    assert.equal(m.trigger().querySelector(".pl-tabs__switcher-label strong").textContent, longLabel, "the full rich label is in the DOM (CSS ellipsizes it, nothing is lost)");
    assert.equal(m.trigger().getAttribute("aria-label"), null, "the trigger is named by composition (aria-labelledby), not an overriding aria-label");
    assert.ok(m.trigger().getAttribute("aria-labelledby"), "aria-labelledby wires the name to the rendered DOM");
    await m.cleanup();

    const none = await mountTabs({ ariaLabel: "Section", initialActive: "does-not-exist", items: [{ id: "a", label: "A" }] });
    assert.equal(accName(none.trigger()), "Section", "no active tab → the context label alone (never empty/absent)");
    assert.equal(none.trigger().querySelector(".pl-tabs__switcher-label").textContent, "Section", "and the visible label shows that same fallback");
  });

  it("derives the name from the ACTUAL rendered DOM of an opaque-component active label — the id fallback never leaks into the name", async () => {
    // Opaque renders <span>Zebra</span>. navPrimaryText cannot (and must not) read inside it, so the
    // old aria-label path produced "opq, Section" — the visible word "Zebra" absent (WCAG 2.5.3
    // failure). aria-labelledby points at the span the component actually rendered, so the computed
    // name contains "Zebra" and never the opaque id.
    const Opaque = () => h("span", null, "Zebra");
    const m = await mountTabs({
      ariaLabel: "Section",
      initialActive: "opq",
      items: [
        { id: "opq", label: h(Opaque) },
        { id: "b", label: "Activity" },
      ],
    });
    assert.equal(m.trigger().querySelector(".pl-tabs__switcher-label").textContent, "Zebra", "the trigger visibly renders the opaque component's output");
    const name = accName(m.trigger());
    assert.ok(name.includes("Zebra"), "label-in-name: the computed name contains the visibly-rendered text, not the item id");
    assert.equal(/\bopq\b/.test(name), false, "the opaque id never appears in the trigger's accessible name");
    assert.ok(name.indexOf("Zebra") < name.indexOf("Section"), "the visibly-rendered label leads the menu context");
    await m.cleanup();
  });

  it("derives the name from a Fragment active label's combined rendered text", async () => {
    const f = await mountTabs({
      ariaLabel: "Section",
      initialActive: "frag",
      items: [
        { id: "frag", label: h(React.Fragment, null, "Frag", h("span", null, "ment")) },
        { id: "b", label: "Activity" },
      ],
    });
    assert.equal(f.trigger().querySelector(".pl-tabs__switcher-label").textContent, "Fragment", "a Fragment active label renders its combined text on the trigger");
    const fname = accName(f.trigger());
    assert.ok(fname.includes("Fragment"), "the computed name contains the Fragment's rendered text");
    assert.ok(fname.indexOf("Fragment") < fname.indexOf("Section"), "the Fragment text leads the menu context");
    await f.cleanup();
  });
});

const SIDENAV_ITEMS = [
  { id: "identity", label: "Identity", icon: h("svg", { viewBox: "0 0 16 16" }) },
  { id: "tools", label: "Tools", badge: 8 },
  { id: "audit", label: "Audit log", locked: true },
  { id: "danger", label: "Danger zone", disabled: true },
];
const SIDENAV_GROUPS = [
  { label: "Account", items: [{ id: "profile", label: "Profile" }, { id: "billing", label: "Billing", badge: "PWYW" }] },
  { label: "Workspace", items: [{ id: "members", label: "Members", badge: 12 }, { id: "audit", label: "Audit log", locked: true }, { id: "danger", label: "Danger zone", disabled: true }] },
];

async function mountSideNav({ items, groups, initialActive, ariaLabel = "Workspace sections", header, responsive = true, collapsed = false, fit } = {}) {
  const calls = { select: [] };
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  function Host() {
    const [active, setActive] = React.useState(initialActive);
    return h(SideNav, {
      responsive,
      collapsed,
      ...(fit !== undefined ? { fit } : {}),
      ariaLabel,
      items,
      groups,
      header,
      active,
      onSelect: (id) => {
        calls.select.push(id);
        setActive(id);
      },
    });
  }
  await act(async () => root.render(h(Host)));
  const record = { root, container };
  mounts.push(record);
  const menu = () => document.querySelector(".pl-menu.pl-sidenav__menu");
  const trigger = () => container.querySelector(".pl-sidenav__switcher");
  return {
    calls,
    container,
    menu,
    trigger,
    radios: () => [...(menu()?.querySelectorAll('[role="menuitemradio"]') ?? [])],
    checkedRadio: () => menu()?.querySelector('[role="menuitemradio"][aria-checked="true"]') ?? null,
    openMenu: async () => {
      await act(async () => trigger().focus());
      await keydown(trigger(), "Enter");
      await flush();
    },
    cleanup: async () => {
      await act(async () => root.unmount());
      container.remove();
      const i = mounts.indexOf(record);
      if (i >= 0) mounts.splice(i, 1);
    },
  };
}

describe("collapsed SideNav switcher — selection, required ariaLabel, dismiss (navigation, #609)", () => {
  it("names the menu/group/trigger with the required ariaLabel and switches on select (no native select)", async () => {
    const m = await mountSideNav({ items: SIDENAV_ITEMS, initialActive: "identity" });
    assert.equal(m.trigger().querySelector(".pl-sidenav__switcher-label").textContent, "Identity", "the trigger shows the active section");
    await m.openMenu();
    assert.ok(m.menu(), "the switcher opens a themed DS menu");
    assert.equal(m.container.querySelector("select"), null, "no native <select> remains in the collapsed path");
    assert.equal(m.menu().getAttribute("aria-label"), "Workspace sections", "the menu surface keeps the required ariaLabel");
    assert.equal(m.menu().querySelector('[role="group"]').getAttribute("aria-label"), "Workspace sections", "the radio group keeps it");
    assert.ok(accName(m.trigger()).includes("Identity"), "while the trigger's computed name additionally names the active section");
    assert.equal(labelText(m.checkedRadio()), "Identity", "the checked row is the active section");

    await clickEl(m.radios()[1]); // Tools
    await flush();
    assert.deepEqual(m.calls.select, ["tools"], "selecting a radio row switches the active section");
    assert.equal(m.menu(), null, "and closes the menu");
  });

  it("Escape dismisses and returns focus to the ghost trigger (WCAG 2.4.3)", async () => {
    const m = await mountSideNav({ items: SIDENAV_ITEMS, initialActive: "identity" });
    await m.openMenu();
    assert.ok(m.menu(), "the menu is open");
    await keydown(document.activeElement ?? document.body, "Escape");
    await flush();
    assert.equal(m.menu(), null, "Escape dismisses the switcher");
    assert.equal(document.activeElement === m.trigger(), true, "focus returns to the ghost trigger");
  });
});

describe("collapsed SideNav switcher — grouped headings, flat precedence, pinned header (navigation, #609)", () => {
  it("renders each labeled group as a MenuLabel heading, one radio per grouped item, and lets groups win over items", async () => {
    const m = await mountSideNav({ groups: SIDENAV_GROUPS, items: [{ id: "ignored", label: "Ignored" }], initialActive: "profile" });
    await m.openMenu();
    const headings = [...m.menu().querySelectorAll(".pl-menu__group-label")].map((n) => n.textContent);
    assert.deepEqual(headings, ["Account", "Workspace"], "each labeled group becomes a section heading in the collapsed menu");
    assert.equal(m.radios().length, 5, "one radio row per grouped item");
    assert.equal(m.radios().some((r) => labelText(r) === "Ignored"), false, "the flat items prop is not rendered when groups are given (groups win)");
    assert.equal(labelText(m.checkedRadio()), "Profile", "the active grouped section is checked");
  });

  it("keeps the pinned header visible above the collapsed switcher", async () => {
    const m = await mountSideNav({
      items: SIDENAV_ITEMS,
      initialActive: "identity",
      header: h("div", { className: "demo-header" }, "scope toggle"),
    });
    assert.ok(m.container.querySelector(".pl-sidenav__header .demo-header"), "the header stays pinned above the collapsed branch");
    assert.ok(m.trigger(), "and the ghost switcher trigger renders alongside it");
  });
});

describe("collapsed SideNav switcher — disabled/locked refusal + collapsed SVG lock (navigation, #609)", () => {
  it("refuses a disabled OR locked section and shows the SVG lock, never the emoji", async () => {
    const m = await mountSideNav({ items: SIDENAV_ITEMS, initialActive: "identity" });
    await m.openMenu();
    const audit = m.radios()[2]; // locked
    const danger = m.radios()[3]; // disabled
    assert.equal(audit.getAttribute("aria-disabled"), "true", "a locked section is disabled");
    assert.equal(danger.getAttribute("aria-disabled"), "true", "a disabled section is disabled");
    const lockSvg = audit.querySelector(".pl-menu__badge svg");
    assert.ok(lockSvg && lockSvg.getAttribute("class") === "pl-nav-switcher__lock", "the locked row shows the collapsed SVG lock");
    assert.equal(danger.querySelector(".pl-nav-switcher__lock"), null, "a plain disabled row has no lock");
    assert.equal(/🔒/.test(m.menu().textContent), false, "the collapsed menu never renders the rail's 🔒 emoji");
    await clickEl(audit);
    await keydown(audit, "Enter");
    await flush();
    assert.deepEqual(m.calls.select, [], "neither pointer nor Enter selects a disabled/locked section");
  });
});

describe("collapsed SideNav switcher — trigger accessible name (navigation, #609 — WCAG 2.5.3/4.1.2)", () => {
  it("names the trigger from the rendered opaque/Fragment active label (never the id), leading the required ariaLabel context", async () => {
    const Opaque = () => h("span", null, "Zebra");
    const m = await mountSideNav({
      ariaLabel: "Workspace sections",
      initialActive: "opq",
      items: [
        { id: "opq", label: h(Opaque) },
        { id: "tools", label: "Tools" },
      ],
    });
    assert.equal(m.trigger().querySelector(".pl-sidenav__switcher-label").textContent, "Zebra", "the trigger visibly renders the opaque component's output");
    const name = accName(m.trigger());
    assert.ok(name.includes("Zebra"), "label-in-name: the computed name contains the visibly-rendered text");
    assert.equal(/\bopq\b/.test(name), false, "the opaque id never appears in the accessible name");
    assert.ok(name.indexOf("Zebra") < name.indexOf("Workspace sections"), "the visibly-rendered label leads the required ariaLabel context");
    assert.equal(m.trigger().getAttribute("aria-label"), null, "named by composition (aria-labelledby), not an overriding aria-label");
    await m.cleanup();

    const f = await mountSideNav({
      ariaLabel: "Workspace sections",
      initialActive: "frag",
      items: [
        { id: "frag", label: h(React.Fragment, null, "Frag", h("span", null, "ment")) },
        { id: "tools", label: "Tools" },
      ],
    });
    assert.equal(f.trigger().querySelector(".pl-sidenav__switcher-label").textContent, "Fragment", "a Fragment active label renders its combined text on the trigger");
    const fname = accName(f.trigger());
    assert.ok(fname.includes("Fragment"), "the computed name contains the Fragment's rendered text");
    assert.ok(fname.indexOf("Fragment") < fname.indexOf("Workspace sections"), "the Fragment text leads the context");
    await f.cleanup();
  });

  it("leads with a full long/rich active label, and falls back to the required ariaLabel alone with no active section", async () => {
    const longLabel = "Workspace members and seat assignment overview";
    const m = await mountSideNav({
      ariaLabel: "Workspace sections",
      initialActive: "a",
      items: [
        { id: "a", label: h("strong", null, longLabel) },
        { id: "tools", label: "Tools" },
      ],
    });
    const name = accName(m.trigger());
    assert.ok(name.includes(longLabel), "the complete rich label is in the computed name");
    assert.ok(name.indexOf(longLabel) < name.indexOf("Workspace sections"), "the visible label leads the context");
    assert.equal(m.trigger().querySelector(".pl-sidenav__switcher-label strong").textContent, longLabel, "the full rich label is in the DOM (ellipsized visually)");
    await m.cleanup();

    const none = await mountSideNav({ ariaLabel: "Workspace sections", initialActive: "missing", items: [{ id: "a", label: "A" }] });
    assert.equal(accName(none.trigger()), "Workspace sections", "no active section → the required ariaLabel alone (never empty/absent)");
    assert.equal(none.trigger().querySelector(".pl-sidenav__switcher-label").textContent, "Workspace sections", "and the visible label shows that same fallback");
  });
});

describe("Tabs/SideNav responsive switcher is additive — server output unchanged (navigation, #609 ds-o0k)", () => {
  const tabsFixture = {
    ariaLabel: "Section",
    active: "overview",
    onSelect: () => {},
    items: [
      { id: "overview", label: "Overview" },
      { id: "activity", label: "Activity", badge: 12 },
      { id: "settings", label: "Settings" },
      { id: "locked", label: "Locked", locked: true },
    ],
  };
  const sideFixture = {
    ariaLabel: "Workspace sections",
    active: "identity",
    onSelect: () => {},
    items: [
      { id: "identity", label: "Identity" },
      { id: "tools", label: "Tools", badge: 8 },
      { id: "audit", label: "Audit log", locked: true },
    ],
  };

  it("Tabs non-responsive SSR is byte-identical and carries no switcher/menu/select/wrap", () => {
    const a = renderToStaticMarkup(h(Tabs, { ...tabsFixture }));
    const b = renderToStaticMarkup(h(Tabs, { ...tabsFixture }));
    assert.equal(a, b, "non-responsive Tabs SSR is byte-identical across renders (same fixtures)");
    assert.ok(a.startsWith('<div class="pl-tabs"'), "the non-responsive root is exactly the plain strip");
    assert.equal(/pl-tabs-wrap/.test(a), false, "no responsive wrap in non-responsive output");
    assert.equal(/pl-tabs__switcher/.test(a), false, "no collapsed ghost switcher");
    assert.equal(/pl-menu/.test(a), false, "no menu is rendered");
    assert.equal(/<select/.test(a), false, "no native select");
  });

  it("SideNav non-responsive SSR is byte-identical and carries no switcher/menu/select", () => {
    const a = renderToStaticMarkup(h(SideNav, { ...sideFixture }));
    const b = renderToStaticMarkup(h(SideNav, { ...sideFixture }));
    assert.equal(a, b, "non-responsive SideNav SSR is byte-identical across renders (same fixtures)");
    assert.ok(a.startsWith('<div class="pl-sidenav-wrap"'), "the non-responsive root is the plain wrap");
    assert.equal(/pl-sidenav-wrap--responsive/.test(a), false, "no responsive wrap modifier");
    assert.equal(/pl-sidenav__switcher/.test(a), false, "no collapsed ghost switcher");
    assert.equal(/pl-menu/.test(a), false, "no menu is rendered");
    assert.equal(/<select/.test(a), false, "no native select");
  });

  it("the responsive EXPANDED Tabs strip / SideNav rail are byte-identical to their non-responsive markup", async () => {
    const render = async (el) => {
      const c = document.createElement("div");
      document.body.appendChild(c);
      const r = createRoot(c);
      await act(async () => r.render(el));
      mounts.push({ root: r, container: c });
      return c;
    };
    const nrTabs = await render(h(Tabs, { ...tabsFixture }));
    const rTabs = await render(h(Tabs, { ...tabsFixture, responsive: true }));
    const nrStrip = nrTabs.querySelector(".pl-tabs");
    const rStrip = rTabs.querySelector(".pl-tabs-wrap--responsive > .pl-tabs");
    assert.ok(nrStrip && rStrip, "both Tabs strips render");
    assert.equal(rStrip.outerHTML, nrStrip.outerHTML, "the responsive expanded Tabs strip equals the non-responsive strip");
    assert.ok(rTabs.querySelector(".pl-tabs__collapsed .pl-tabs__switcher"), "the responsive Tabs wrap additionally renders the collapsed ghost switcher");

    const nrSide = await render(h(SideNav, { ...sideFixture }));
    const rSide = await render(h(SideNav, { ...sideFixture, responsive: true }));
    const nrRail = nrSide.querySelector(".pl-sidenav");
    const rRail = rSide.querySelector(".pl-sidenav-wrap--responsive > .pl-sidenav");
    assert.ok(nrRail && rRail, "both SideNav rails render");
    assert.equal(rRail.outerHTML, nrRail.outerHTML, "the responsive expanded SideNav rail equals the non-responsive rail");
    assert.ok(rSide.querySelector(".pl-sidenav__collapsed .pl-sidenav__switcher"), "the responsive SideNav wrap additionally renders the collapsed ghost switcher");
  });
});

// ── Collapsed SideNav — the FORCED compact picker (navigation, Work view second pass) ──────────
// `collapsed` renders ONLY the shared collapsed branch (ghost trigger + radio DS Menu) at EVERY
// width — no section rail — for layouts with no room for a column (a wide modal header). It reuses
// the responsive collapse's branch verbatim, so the menu contract (aria-labelledby accessible name,
// group MenuLabel headings, disabled/locked refusal, SVG lock) is preserved; it just drops the
// container query and the tablist. `collapsed` wins over `responsive`. These mount the real
// component through Radix in happy-dom (CSS display is irrelevant — the rail's ABSENCE from the DOM
// is the proof, independent of any stylesheet).
describe("collapsed SideNav (forced picker) — switcher at any width, no rail (navigation)", () => {
  it("renders the ghost switcher + marks the wrap collapsed, omits the tablist rail, and switches on select", async () => {
    const m = await mountSideNav({ items: SIDENAV_ITEMS, initialActive: "identity", collapsed: true, responsive: false });
    const wrap = m.container.querySelector(".pl-sidenav-wrap");
    assert.equal(wrap.classList.contains("pl-sidenav-wrap--collapsed"), true, "the wrap carries the collapsed modifier");
    assert.ok(m.container.querySelector(".pl-sidenav__collapsed .pl-sidenav__switcher"), "the collapsed ghost trigger renders");
    assert.equal(m.container.querySelector(".pl-sidenav[role='tablist']"), null, "the vertical tablist rail is NOT rendered");
    assert.equal(m.container.querySelector("select"), null, "no native <select> either");
    assert.equal(m.trigger().querySelector(".pl-sidenav__switcher-label").textContent, "Identity", "the trigger shows the active section");

    await m.openMenu();
    assert.ok(m.menu(), "the forced switcher opens the themed DS menu");
    assert.equal(labelText(m.checkedRadio()), "Identity", "the checked row is the active section");
    await clickEl(m.radios()[1]); // Tools
    await flush();
    assert.deepEqual(m.calls.select, ["tools"], "selecting a radio row switches the active section");
    assert.equal(m.menu(), null, "and closes the menu");
  });

  it("collapsed wins over responsive — collapsed output even when responsive is also set", async () => {
    const m = await mountSideNav({ items: SIDENAV_ITEMS, initialActive: "identity", collapsed: true, responsive: true });
    const wrap = m.container.querySelector(".pl-sidenav-wrap");
    assert.equal(wrap.classList.contains("pl-sidenav-wrap--collapsed"), true, "the collapsed modifier is applied");
    assert.equal(wrap.classList.contains("pl-sidenav-wrap--responsive"), false, "collapsed wins — the responsive container query is not armed");
    assert.equal(m.container.querySelector(".pl-sidenav[role='tablist']"), null, "no rail renders despite responsive being set");
    assert.ok(m.container.querySelector(".pl-sidenav__collapsed .pl-sidenav__switcher"), "the forced ghost trigger still renders");
  });
});

describe("collapsed SideNav (forced picker) — preserved menu contract (navigation)", () => {
  it("names the trigger via aria-labelledby: the visible active-label span, then the ariaLabel context span", async () => {
    const m = await mountSideNav({ items: SIDENAV_ITEMS, initialActive: "identity", collapsed: true, responsive: false });
    const trigger = m.trigger();
    const labelSpan = trigger.querySelector(".pl-sidenav__switcher-label");
    const contextSpan = trigger.querySelector(".pl-nav-switcher__context");
    const ids = (trigger.getAttribute("aria-labelledby") ?? "").split(/\s+/).filter(Boolean);
    assert.deepEqual(ids, [labelSpan.id, contextSpan.id], "labelledby references the active-label span first, then the context span");
    assert.equal(labelSpan.textContent, "Identity", "the visible label span is the active section");
    assert.equal(contextSpan.textContent, "Workspace sections", "the context span carries the required ariaLabel");
    assert.equal(trigger.getAttribute("aria-label"), null, "named by composition, not an overriding aria-label");
    const name = accName(trigger);
    assert.ok(name.indexOf("Identity") < name.indexOf("Workspace sections"), "the visible label leads the ariaLabel context (WCAG 2.5.3/4.1.2)");
  });

  it("renders each group label as a MenuLabel heading, lets groups win, and refuses a disabled OR locked row", async () => {
    const m = await mountSideNav({ groups: SIDENAV_GROUPS, items: [{ id: "ignored", label: "Ignored" }], initialActive: "profile", collapsed: true, responsive: false });
    await m.openMenu();
    const headings = [...m.menu().querySelectorAll(".pl-menu__group-label")].map((n) => n.textContent);
    assert.deepEqual(headings, ["Account", "Workspace"], "each labeled group becomes a MenuLabel heading in the forced menu");
    assert.equal(m.radios().length, 5, "one radio row per grouped item (the flat items prop is ignored — groups win)");
    assert.equal(m.radios().some((r) => labelText(r) === "Ignored"), false, "the flat items are not rendered when groups are given");

    const audit = m.radios()[3]; // locked
    const danger = m.radios()[4]; // disabled
    assert.equal(audit.getAttribute("aria-disabled"), "true", "a locked section is disabled");
    assert.equal(danger.getAttribute("aria-disabled"), "true", "a disabled section is disabled");
    assert.ok(audit.querySelector(".pl-menu__badge .pl-nav-switcher__lock"), "the locked row shows the collapsed SVG lock");
    assert.equal(/🔒/.test(m.menu().textContent), false, "the forced menu never renders the rail's 🔒 emoji");
    await clickEl(audit);
    await keydown(audit, "Enter");
    await clickEl(danger);
    await keydown(danger, "Enter");
    await flush();
    assert.deepEqual(m.calls.select, [], "neither pointer nor Enter selects a disabled/locked section through the forced menu");
  });

  it("keeps the pinned header above the forced switcher", async () => {
    const m = await mountSideNav({
      items: SIDENAV_ITEMS,
      initialActive: "identity",
      collapsed: true,
      responsive: false,
      header: h("div", { className: "demo-header" }, "scope toggle"),
    });
    const headerEl = m.container.querySelector(".pl-sidenav__header");
    assert.ok(headerEl?.querySelector(".demo-header"), "the header slot still renders when collapsed");
    const collapsedEl = m.container.querySelector(".pl-sidenav__collapsed");
    assert.ok(collapsedEl, "the forced switcher renders alongside it");
    assert.ok(
      headerEl.compareDocumentPosition(collapsedEl) & window.Node.DOCUMENT_POSITION_FOLLOWING,
      "the collapsed switcher comes after (below) the pinned header in the DOM",
    );
  });
});

describe("collapsed SideNav (forced picker) — tokenized CSS (navigation.css)", () => {
  const css = readFileSync(resolve(__dirname, "../../ui-css/styles/navigation.css"), "utf8");
  const block = css.match(/\.pl-sidenav-wrap--collapsed > \.pl-sidenav__collapsed \{([^}]*)\}/)?.[1] ?? "";
  it("shows the collapsed switcher as flex under the collapsed wrap, with no hardcoded values", () => {
    assert.ok(block, "the .pl-sidenav-wrap--collapsed > .pl-sidenav__collapsed rule exists");
    assert.match(block, /display:\s*flex/, "the collapsed switcher is display:flex");
    assert.doesNotMatch(block, /\d/, "the rule carries no hardcoded numeric values");
  });
});

// ── Collapsed SideNav — fit="content" hugs its label in a wide header ─────────────────────────
// `fit="content"` only adds the `pl-sidenav-wrap--fit-content` modifier to the wrap; the CSS
// scoped to it makes the ghost trigger hug its label instead of the shared `flex: 1` fill. Omitted
// or `fit="fill"` must render exactly today's markup. The menu contract is untouched.
describe('collapsed SideNav — fit="content" (navigation)', () => {
  it('fit="content" adds the fit-content modifier to the wrap and keeps the menu working', async () => {
    const m = await mountSideNav({ items: SIDENAV_ITEMS, initialActive: "identity", collapsed: true, responsive: false, fit: "content" });
    const wrap = m.container.querySelector(".pl-sidenav-wrap");
    assert.equal(wrap.classList.contains("pl-sidenav-wrap--fit-content"), true, "the wrap carries the fit-content modifier");
    assert.equal(wrap.classList.contains("pl-sidenav-wrap--collapsed"), true, "the collapsed modifier is still applied");
    assert.ok(m.container.querySelector(".pl-sidenav__collapsed .pl-sidenav__switcher"), "the ghost trigger renders");
    await m.openMenu();
    assert.ok(m.menu(), "the menu still opens");
    await clickEl(m.radios()[1]); // Tools
    await flush();
    assert.deepEqual(m.calls.select, ["tools"], "selecting a radio row still switches the section");
  });

  it('fit omitted and fit="fill" render identical markup with no fit-content modifier', async () => {
    const omitted = await mountSideNav({ items: SIDENAV_ITEMS, initialActive: "identity", collapsed: true, responsive: false });
    const fill = await mountSideNav({ items: SIDENAV_ITEMS, initialActive: "identity", collapsed: true, responsive: false, fit: "fill" });
    const omittedWrap = omitted.container.querySelector(".pl-sidenav-wrap");
    const fillWrap = fill.container.querySelector(".pl-sidenav-wrap");
    assert.equal(omittedWrap.classList.contains("pl-sidenav-wrap--fit-content"), false, "no modifier when fit is omitted");
    assert.equal(fillWrap.classList.contains("pl-sidenav-wrap--fit-content"), false, 'no modifier for fit="fill"');
    assert.equal(omittedWrap.className, "pl-sidenav-wrap pl-sidenav-wrap--collapsed", "the default wrap classes are unchanged");
    // Radix/useId ids differ per mount — normalize them before comparing the full markup.
    const norm = (html) => html.replace(/(id|aria-labelledby|aria-controls)="[^"]*"/g, '$1=""');
    assert.equal(norm(fill.container.innerHTML), norm(omitted.container.innerHTML), 'fit="fill" markup equals the default markup');
  });

  it('fit="content" on the (non-collapsed) responsive rail only adds the modifier', async () => {
    const m = await mountSideNav({ items: SIDENAV_ITEMS, initialActive: "identity", responsive: true, fit: "content" });
    const wrap = m.container.querySelector(".pl-sidenav-wrap");
    assert.equal(wrap.className, "pl-sidenav-wrap pl-sidenav-wrap--responsive pl-sidenav-wrap--fit-content");
    assert.ok(m.container.querySelector(".pl-sidenav[role='tablist']"), "the rail still renders");
  });
});

describe('collapsed SideNav — fit="content" tokenized CSS (navigation.css)', () => {
  const css = readFileSync(resolve(__dirname, "../../ui-css/styles/navigation.css"), "utf8");
  const block = css.match(/\.pl-sidenav-wrap--fit-content \.pl-sidenav__switcher \{([^}]*)\}/)?.[1] ?? "";
  const shared = css.match(/\.pl-tabs__switcher,\s*\.pl-sidenav__switcher \{([^}]*)\}/)?.[1] ?? "";
  it("hugs the label (flex: 0 1 auto; max-width: 100%) and keeps min-width: 0 for the ellipsis", () => {
    assert.ok(block, "the .pl-sidenav-wrap--fit-content .pl-sidenav__switcher rule exists");
    assert.match(block, /flex:\s*0 1 auto;/, "the trigger sizes to its content");
    assert.match(block, /max-width:\s*100%;/, "the trigger never overflows its container");
    assert.match(block, /min-width:\s*0;/, "min-width: 0 is kept so the label can ellipsize");
    assert.doesNotMatch(block.replace(/flex:\s*0 1 auto;|max-width:\s*100%;|min-width:\s*0;/g, ""), /\d/, "no other hardcoded numeric values");
    assert.doesNotMatch(block, /px|rem/, "no hardcoded lengths");
  });
  it("leaves the shared Tabs/SideNav switcher fill default alone", () => {
    assert.ok(shared, "the shared switcher block exists");
    assert.match(shared, /flex:\s*1;/, "the shared block still fills with flex: 1");
    assert.doesNotMatch(css, /pl-tabs[\w-]*--fit-content/, "Tabs gets no fit-content modifier");
  });
});

// ── Nav badge is a RAW value wrapped in ONE Count — never a pill inside a pill (navigation) ─
// Tabs/SideNav wrap `item.badge` in <Count> themselves in the expanded strip/rail. The docs now
// tell consumers to pass the raw number/string (e.g. 3), not a <Count> element — so a badged row
// must render EXACTLY one `.pl-count` carrying that raw value, with no `.pl-count` nested inside
// another. These mount the real (non-responsive) components in happy-dom and assert on the DOM.
describe("nav badge wraps a raw value in exactly one Count — no nested pill (navigation)", () => {
  const renderInto = async (el) => {
    const c = document.createElement("div");
    document.body.appendChild(c);
    const r = createRoot(c);
    await act(async () => r.render(el));
    mounts.push({ root: r, container: c });
    return c;
  };

  // Two badged rows (both `3`) plus an un-badged row: proves "exactly one Count per badged item"
  // (not merely one total) and that an item with no badge adds none.
  for (const [name, Component, baseProps] of [
    ["SideNav", SideNav, { ariaLabel: "Workspace sections" }],
    ["Tabs", Tabs, { ariaLabel: "Section" }],
  ]) {
    it(`${name}: badge: 3 renders one .pl-count containing "3" per item and never nests a Count`, async () => {
      const c = await renderInto(
        h(Component, {
          ...baseProps,
          active: "a",
          onSelect: () => {},
          items: [
            { id: "a", label: "Alpha", badge: 3 },
            { id: "b", label: "Beta", badge: 3 },
            { id: "c", label: "Gamma" },
          ],
        }),
      );
      const counts = [...c.querySelectorAll(".pl-count")];
      assert.equal(counts.length, 2, "one Count per badged item — the un-badged row adds none");
      for (const count of counts) {
        assert.equal(count.textContent, "3", "the Count carries the raw value verbatim");
        assert.equal(count.querySelector(".pl-count"), null, "a Count is never nested inside the Count");
      }
      assert.equal(c.querySelector(".pl-count .pl-count"), null, "no .pl-count is nested inside another .pl-count anywhere");
    });
  }
});

// ── Shared switcher styling is tokenized, not hardcoded (ui-css/navigation.css, #609 ds-o0k) ─
describe("collapsed Tabs/SideNav switcher — tokenized styling (navigation.css, #609)", () => {
  const css = readFileSync(resolve(__dirname, "../../ui-css/styles/navigation.css"), "utf8");
  const block = css.match(/\.pl-tabs__switcher,\s*\.pl-sidenav__switcher \{([^}]*)\}/)?.[1] ?? "";
  it("drives the shared ghost trigger font-size from --pl-font-size-sm, with no hardcoded px", () => {
    assert.ok(block, "the grouped .pl-tabs__switcher, .pl-sidenav__switcher rule exists");
    assert.match(block, /font-size:\s*var\(--pl-font-size-sm\)/, "font-size uses the live design token");
    assert.doesNotMatch(block, /font-size:\s*\d+px/, "no hardcoded font-size px remains");
  });
});

// ── Touch tap-to-open for DropdownSelect + Menu (protoAgent#4534) ───────────────────────────────
// Radix's DropdownMenu.Trigger toggles open in its own pointerdown for every pointer type; on a
// touch device the rest of that same tap (pointerup, the synthetic click, the non-modal
// dismissable layer's outside-pointer handling) then closed the menu it just opened. The
// ./touch-trigger.internal helper preventDefaults the pointerdown for touch/pen (so Radix's
// composeEventHandlers skips its own toggle) and opens on the trailing click instead — after the
// opening tap has finished. These drive the REAL public Menu + DropdownSelect through Radix in
// happy-dom with real PointerEvents (pointerType touch/pen/mouse). Mouse + keyboard paths are
// asserted unchanged; a disabled DropdownSelect stays shut; the imperative handle is untouched.

/** Mount a controlled DropdownSelect; `calls` records onValueChange values in order. */
async function mountDropdownSelect({ initialValue, disabled, options } = {}) {
  const calls = [];
  const opts = options ?? [
    { value: "a", label: "Apple" },
    { value: "b", label: "Banana" },
  ];
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  function Host() {
    const [value, setValue] = React.useState(initialValue);
    return h(DropdownSelect, {
      options: opts,
      value,
      disabled,
      "aria-label": "Fruit",
      onValueChange: (v) => {
        calls.push(v);
        setValue(v);
      },
    });
  }
  await act(async () => root.render(h(Host)));
  const record = { root, container };
  mounts.push(record);
  const content = () => document.querySelector(".pl-dropselect__menu");
  return {
    calls,
    container,
    trigger: () => container.querySelector(".pl-dropselect"),
    content,
    items: () => [...(content()?.querySelectorAll('[role="menuitemradio"]') ?? [])],
    cleanup: async () => {
      await act(async () => root.unmount());
      container.remove();
      const i = mounts.indexOf(record);
      if (i >= 0) mounts.splice(i, 1);
    },
  };
}

/** Mount a Menu driven by a consumer-owned <button> trigger that carries its OWN
 *  onClick/onPointerDown; `calls` records those, onOpenChange transitions, and item selects. */
async function mountMenuWithTrigger({ className = "pl-test-touch" } = {}) {
  const calls = { open: [], triggerClick: 0, triggerPointerDown: 0, select: 0 };
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const trigger = h(
    "button",
    {
      type: "button",
      className: `${className}-trigger`,
      onClick: () => (calls.triggerClick += 1),
      onPointerDown: () => (calls.triggerPointerDown += 1),
    },
    "Open",
  );
  await act(async () =>
    root.render(
      h(
        Menu,
        { className, trigger, onOpenChange: (o) => calls.open.push(o) },
        h(MenuItem, { onSelect: () => (calls.select += 1) }, "Only item"),
      ),
    ),
  );
  const record = { root, container };
  mounts.push(record);
  const content = () => document.querySelector(`.pl-menu.${className}`);
  return {
    calls,
    container,
    trigger: () => container.querySelector(`.${className}-trigger`),
    content,
    items: () => [...(content()?.querySelectorAll('[role="menuitem"]') ?? [])],
    cleanup: async () => {
      await act(async () => root.unmount());
      container.remove();
      const i = mounts.indexOf(record);
      if (i >= 0) mounts.splice(i, 1);
    },
  };
}

describe("DropdownSelect touch tap-to-open (protoAgent#4534)", () => {
  it("a one-finger touch tap opens the menu and it STAYS open after the click", async () => {
    const m = await mountDropdownSelect();
    assert.equal(m.trigger().getAttribute("aria-expanded"), "false", "closed before the tap");
    await touchTap(m.trigger());
    assert.equal(m.trigger().getAttribute("aria-expanded"), "true", "a single tap leaves the trigger expanded");
    assert.ok(m.content(), "the option list is rendered and stays open");
  });

  it("with it open, a touch tap on an option fires onValueChange and closes the menu", async () => {
    const m = await mountDropdownSelect();
    await touchTap(m.trigger());
    const items = m.items();
    assert.equal(items.length, 2, "both options render");
    await touchTap(items[1]); // Banana
    assert.deepEqual(m.calls, ["b"], "the tapped option fires onValueChange with its value");
    assert.equal(m.content(), null, "and selecting closes the menu");
  });

  it("with it open, a pointerdown + click outside closes it", async () => {
    const m = await mountDropdownSelect();
    await touchTap(m.trigger());
    assert.ok(m.content(), "the menu is open");
    const outside = document.createElement("button");
    outside.textContent = "elsewhere";
    document.body.appendChild(outside);
    await pointerdown(outside, { pointerType: "touch" });
    await clickEl(outside);
    await flush();
    assert.equal(m.content(), null, "tapping outside the content dismisses it");
    outside.remove();
  });

  it("a mouse pointerdown still opens on pointerdown (desktop behaviour unchanged)", async () => {
    const m = await mountDropdownSelect();
    await pointerdown(m.trigger(), { pointerType: "mouse", button: 0 });
    await flush();
    assert.equal(m.trigger().getAttribute("aria-expanded"), "true", "a mouse press opens immediately on pointerdown");
    assert.ok(m.content(), "the content is rendered on the mouse pointerdown, before any click");
  });

  it("a disabled DropdownSelect never opens on a touch tap", async () => {
    const m = await mountDropdownSelect({ disabled: true });
    await touchTap(m.trigger());
    assert.equal(m.content(), null, "a disabled control stays closed on a tap");
    assert.equal(m.trigger().getAttribute("aria-expanded"), "false", "and is never expanded");
    assert.deepEqual(m.calls, [], "and never changes value");
  });

  it("keyboard Enter / Space / ArrowDown each open exactly once; a trailing synthetic click never double-toggles", async () => {
    for (const key of ["Enter", " ", "ArrowDown"]) {
      const m = await mountDropdownSelect();
      await act(async () => m.trigger().focus());
      await keydown(m.trigger(), key);
      await flush();
      assert.ok(m.content(), `${key === " " ? "Space" : key} opens the menu`);
      assert.equal(m.trigger().getAttribute("aria-expanded"), "true", "and marks the trigger expanded");
      // The browser fires a click after Enter/Space activation of a <button>; the touch guard
      // means that click must NOT toggle the menu back shut (it would, if onClick toggled blindly).
      await clickEl(m.trigger());
      await flush();
      assert.ok(m.content(), `a keyboard-synthesized click after ${key === " " ? "Space" : key} does not close the just-opened menu`);
      await m.cleanup();
    }
  });

  // ── Hybrid-device regression: a touch press that NEVER produces our click (a scroll fires
  // pointercancel; a slide-off / long-press lifts with no click) must not leave the deferred-open
  // flag armed. If it did, the next interaction's trailing click would toggle a freshly-opened
  // menu straight back shut — the open-then-close symptom, now on mouse/keyboard. Each test below
  // fails on the pre-fix helper (which only cleared the flag inside onClick).
  it("a cancelled touch (pointercancel) disarms the deferred open — a later stray click can't spuriously open it", async () => {
    const m = await mountDropdownSelect();
    await pointerdown(m.trigger(), { pointerType: "touch" }); // arms the deferred open…
    await pointercancel(m.trigger()); // …but the gesture is cancelled (a scroll), no click follows
    await flush();
    assert.equal(m.content(), null, "the cancelled tap left the menu closed");
    // onPointerCancel must have disarmed the flag; otherwise this trailing click would open it.
    await clickEl(m.trigger());
    await flush();
    assert.equal(m.content(), null, "a click after the cancel does NOT open the menu (flag was cleared on pointercancel)");
    assert.equal(m.trigger().getAttribute("aria-expanded"), "false", "trigger stays collapsed");
  });

  it("an aborted touch (no click) can't toggle a following MOUSE open shut", async () => {
    const m = await mountDropdownSelect();
    // A touch press arms the deferred open, then the finger slides off and lifts — pointerup, no click.
    await pointerdown(m.trigger(), { pointerType: "touch" });
    await pointerup(m.trigger(), { pointerType: "touch" });
    await flush();
    assert.equal(m.content(), null, "the slid-off tap never opened the menu");
    // A mouse open follows (Radix opens on pointerdown). The fresh pointerdown disarms the stale
    // flag, so the mouse's trailing click must NOT toggle the just-opened menu back shut.
    await pointerdown(m.trigger(), { pointerType: "mouse", button: 0 });
    await flush();
    assert.ok(m.content(), "the mouse press opens the menu");
    await clickEl(m.trigger());
    await flush();
    assert.ok(m.content(), "and the mouse's trailing click leaves it open (no stale touch flag)");
    assert.equal(m.trigger().getAttribute("aria-expanded"), "true", "trigger stays expanded");
  });

  it("an aborted touch (no click) can't toggle a following KEYBOARD open shut", async () => {
    const m = await mountDropdownSelect();
    await pointerdown(m.trigger(), { pointerType: "touch" });
    await pointerup(m.trigger(), { pointerType: "touch" });
    await flush();
    assert.equal(m.content(), null, "the aborted tap never opened the menu");
    // A keyboard open follows (Radix opens on keydown). onKeyDown disarms first, so the click the
    // browser synthesizes for Enter can't toggle through onClick and close the just-opened menu.
    await act(async () => m.trigger().focus());
    await keydown(m.trigger(), "Enter");
    await flush();
    assert.ok(m.content(), "Enter opens the menu");
    await clickEl(m.trigger());
    await flush();
    assert.ok(m.content(), "and Enter's synthesized click leaves it open (stale touch flag cleared on keydown)");
    assert.equal(m.trigger().getAttribute("aria-expanded"), "true", "trigger stays expanded");
  });
});

describe("Menu touch tap-to-open with a consumer trigger (protoAgent#4534)", () => {
  it("a touch tap opens and stays open; the consumer's own handlers still fire; onOpenChange(true) fires exactly once", async () => {
    const m = await mountMenuWithTrigger();
    await touchTap(m.trigger());
    assert.ok(m.content(), "the menu is open after the tap");
    assert.equal(m.trigger().getAttribute("aria-expanded"), "true", "the trigger is expanded");
    assert.equal(m.calls.triggerPointerDown, 1, "the consumer's own onPointerDown still fired (composed, not overwritten)");
    assert.equal(m.calls.triggerClick, 1, "the consumer's own onClick still fired");
    assert.deepEqual(m.calls.open, [true], "onOpenChange(true) fires exactly once per tap-open");
  });

  it("a touch tap on a menu item selects it and closes", async () => {
    const m = await mountMenuWithTrigger();
    await touchTap(m.trigger());
    assert.equal(m.items().length, 1, "the item renders");
    // A REAL touch tap on the item (pointerdown → pointerup → click, pointerType touch), not a bare
    // synthetic click, so this exercises Radix's pointer-driven item selection after the fix.
    await touchTap(m.items()[0]);
    assert.equal(m.calls.select, 1, "the item's onSelect fired");
    assert.equal(m.content(), null, "and the menu closed");
  });

  it("with it open, a pointerdown + click outside closes it", async () => {
    const m = await mountMenuWithTrigger();
    await touchTap(m.trigger());
    assert.ok(m.content(), "the menu is open");
    const outside = document.createElement("button");
    document.body.appendChild(outside);
    await pointerdown(outside, { pointerType: "touch" });
    await clickEl(outside);
    await flush();
    assert.equal(m.content(), null, "tapping outside dismisses it");
    outside.remove();
  });

  it("a pen tap behaves like touch — defers the open to the click", async () => {
    const m = await mountMenuWithTrigger({ className: "pl-test-pen" });
    await pointerdown(m.trigger(), { pointerType: "pen" });
    await flush();
    assert.equal(m.content(), null, "a pen press does NOT open on pointerdown (deferred, like touch)");
    await pointerup(m.trigger(), { pointerType: "pen" });
    await clickEl(m.trigger());
    await flush();
    assert.ok(m.content(), "a pen tap opens on the trailing click");
    assert.deepEqual(m.calls.open, [true], "and fires onOpenChange(true) exactly once");
  });

  it("a mouse pointerdown still opens on pointerdown, firing onOpenChange(true) once", async () => {
    const m = await mountMenuWithTrigger({ className: "pl-test-mouse" });
    await pointerdown(m.trigger(), { pointerType: "mouse", button: 0 });
    await flush();
    assert.ok(m.content(), "a mouse press opens immediately on pointerdown (unchanged)");
    assert.equal(m.calls.triggerPointerDown, 1, "the consumer's onPointerDown fired");
    assert.deepEqual(m.calls.open, [true], "onOpenChange(true) fired once for the mouse open");
  });

  it("keyboard Enter / Space / ArrowDown open exactly once, and Escape closes and returns focus to the trigger", async () => {
    for (const [i, key] of ["Enter", " ", "ArrowDown"].entries()) {
      const m = await mountMenuWithTrigger({ className: `pl-test-kbd-${i}` });
      await act(async () => m.trigger().focus());
      await keydown(m.trigger(), key);
      await flush();
      assert.ok(m.content(), `${key === " " ? "Space" : key} opens the menu`);
      assert.deepEqual(m.calls.open, [true], `${key === " " ? "Space" : key} opens exactly once (no double toggle)`);
      await keydown(document.activeElement ?? document.body, "Escape");
      await flush();
      assert.equal(m.content(), null, "Escape closes the menu");
      assert.equal(document.activeElement === m.trigger(), true, "focus returns to the trigger (WCAG 2.4.3)");
      await m.cleanup();
    }
  });

  it("the imperative open() / close() handle is unchanged by the touch helper", async () => {
    const ref = React.createRef();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const openChanges = [];
    await act(async () =>
      root.render(h(Menu, { ref, className: "pl-test-imp", onOpenChange: (o) => openChanges.push(o) }, h(MenuItem, {}, "Only item"))),
    );
    mounts.push({ root, container });
    await act(async () => ref.current.open());
    await flush();
    assert.ok(document.querySelector(".pl-menu.pl-test-imp"), "open() renders the content");
    assert.deepEqual(openChanges, [true], "open() fires onOpenChange(true) once");
    await act(async () => ref.current.close());
    await flush();
    assert.equal(document.querySelector(".pl-menu.pl-test-imp"), null, "close() tears the content down");
    assert.deepEqual(openChanges, [true, false], "close() fires onOpenChange(false) once");
    // The anchor-only open-at-coordinates path still positions the ghost anchor.
    await act(async () => ref.current.open({ x: 40, y: 60 }));
    await flush();
    const anchor = container.querySelector(".pl-menu__anchor");
    assert.ok(anchor, "the imperative coordinate anchor still renders");
    assert.equal(anchor.style.left, "40px", "x coordinate applied");
    assert.equal(anchor.style.top, "60px", "y coordinate applied");
  });
});

// ── MenuGroup — collapsible section header (fleet switcher, card 1 of the DS gap) ─────
// The header is a Radix MenuItem (role="menuitem"), so it joins the roving-focus cycle and
// gets the shared row styling. Toggling it must NOT dismiss the menu: onSelect prevents
// Radix's close-on-select. When collapsed the children are simply not rendered, so Radix's
// Collection never sees them and arrow navigation skips straight past. These drive the real
// composition through Radix in happy-dom (the same harness the radio block uses).
async function mountGroupMenu({ groupProps = {}, className = "pl-test-group" } = {}) {
  const calls = { collapsed: [] };
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const ref = React.createRef();
  await act(async () =>
    root.render(
      h(
        Menu,
        { ref, className },
        h(MenuItem, { onSelect: () => {} }, "Above"),
        h(
          MenuGroup,
          { label: "Work", count: 2, onCollapsedChange: (c) => calls.collapsed.push(c), ...groupProps },
          h(MenuItem, { onSelect: () => {} }, "Alpha"),
          h(MenuItem, { onSelect: () => {} }, "Beta"),
        ),
        h(MenuItem, { onSelect: () => {} }, "Below"),
      ),
    ),
  );
  await act(async () => ref.current.open());
  await flush();
  const record = { root, container };
  mounts.push(record);
  const content = () => document.querySelector(`.pl-menu.${className}`);
  return {
    calls,
    content,
    header: () => content()?.querySelector(".pl-menu__group-head") ?? null,
    rowByText: (t) =>
      [...(content()?.querySelectorAll('[role="menuitem"]') ?? [])].find((n) => labelText(n) === t) ?? null,
    cleanup: async () => {
      await act(async () => root.unmount());
      container.remove();
      const i = mounts.indexOf(record);
      if (i >= 0) mounts.splice(i, 1);
    },
  };
}

describe("MenuGroup — header, aria-expanded, count (fleet switcher DS gap)", () => {
  it("renders a focusable header row with aria-expanded and a count Badge, children visible when expanded", async () => {
    const m = await mountGroupMenu();
    const header = m.header();
    assert.ok(header, "the group renders a header row");
    assert.equal(header.getAttribute("role"), "menuitem", "the header is a menu row (focusable in the roving cycle)");
    assert.equal(header.getAttribute("aria-expanded"), "true", "an expanded group exposes aria-expanded=true");
    const badge = header.querySelector(".pl-badge");
    assert.ok(badge, "the count renders as a Badge");
    assert.equal(badge.textContent, "2", "the Badge shows the count");
    assert.ok(m.rowByText("Alpha"), "an expanded group renders its children");
    assert.ok(m.rowByText("Beta"));
  });
});

describe("MenuGroup — toggles without closing the menu", () => {
  it("click toggles aria-expanded, hides/shows children, and keeps the menu open", async () => {
    const m = await mountGroupMenu();
    await clickEl(m.header());
    await flush();
    assert.ok(m.content(), "toggling the header does NOT close the menu");
    assert.equal(m.header().getAttribute("aria-expanded"), "false", "collapsed after the click");
    assert.equal(m.rowByText("Alpha"), null, "collapsed children are removed from the DOM");
    assert.equal(m.rowByText("Beta"), null);
    await clickEl(m.header());
    await flush();
    assert.ok(m.content(), "still open");
    assert.equal(m.header().getAttribute("aria-expanded"), "true", "expanded again");
    assert.ok(m.rowByText("Alpha"), "children return on expand");
    assert.deepEqual(m.calls.collapsed, [true, false], "onCollapsedChange fires once per toggle");
  });

  it("Enter and Space on the header toggle it (and still never close the menu)", async () => {
    const m = await mountGroupMenu();
    await act(async () => m.header().focus());
    await keydown(m.header(), "Enter");
    await flush();
    assert.ok(m.content(), "Enter keeps the menu open");
    assert.equal(m.header().getAttribute("aria-expanded"), "false", "Enter toggles collapsed");
    await keydown(m.header(), " ");
    await flush();
    assert.ok(m.content(), "Space keeps the menu open");
    assert.equal(m.header().getAttribute("aria-expanded"), "true", "Space toggles expanded");
  });
});

describe("MenuGroup — Left/Right Arrow collapse/expand", () => {
  it("Left Arrow collapses an open group; Right Arrow expands a collapsed one; the menu stays open", async () => {
    const m = await mountGroupMenu();
    await act(async () => m.header().focus());
    await keydown(m.header(), "ArrowLeft");
    await flush();
    assert.equal(m.header().getAttribute("aria-expanded"), "false", "Left Arrow collapses");
    assert.equal(m.rowByText("Alpha"), null, "collapsed children are gone");
    assert.ok(m.content(), "the menu is still open");
    await keydown(m.header(), "ArrowRight");
    await flush();
    assert.equal(m.header().getAttribute("aria-expanded"), "true", "Right Arrow expands");
    assert.ok(m.rowByText("Alpha"), "children return");
  });
});

describe("MenuGroup — collapsed children are skipped by arrow navigation", () => {
  it("roving focus steps over a collapsed group's (unrendered) children", async () => {
    const m = await mountGroupMenu({ groupProps: { defaultCollapsed: true } });
    assert.equal(m.header().getAttribute("aria-expanded"), "false", "starts collapsed");
    assert.equal(m.rowByText("Alpha"), null, "collapsed children are not rendered");
    await act(async () => m.content().focus());
    await keydown(m.content(), "ArrowDown");
    await flush();
    assert.equal(labelText(document.activeElement), "Above", "first row is the item above the group");
    await keydown(document.activeElement, "ArrowDown");
    await flush();
    assert.equal(labelText(document.activeElement), "Work", "next focus is the group header");
    await keydown(document.activeElement, "ArrowDown");
    await flush();
    assert.equal(labelText(document.activeElement), "Below", "focus skips the collapsed children straight to the next row");
  });

  it("an expanded group's children ARE in the arrow cycle", async () => {
    const m = await mountGroupMenu();
    await act(async () => m.content().focus());
    await keydown(m.content(), "ArrowDown");
    await flush(); // Above
    await keydown(document.activeElement, "ArrowDown");
    await flush(); // Work header
    await keydown(document.activeElement, "ArrowDown");
    await flush(); // Alpha (a child of the expanded group)
    assert.equal(labelText(document.activeElement), "Alpha", "arrow navigation enters the expanded group's children");
  });
});

// ── MenuFilter — a filter box inside a Menu (fleet switcher, the second DS gap) ───────
// Radix's typeahead would otherwise swallow every keystroke, so the box stops printable
// keys from reaching it; Down/Up hand focus between the box and the first row; Enter calls
// onSubmit; Escape clears the text first and, once the box is empty, closes the menu (via
// the Menu's onEscapeKeyDown delegate). The Host owns the controlled `value` so a test can
// read what onValueChange produced and set it directly.
async function mountFilterMenu({ className = "pl-test-filter", items = ["Alpha", "Zebra"] } = {}) {
  const calls = { value: [], submit: 0 };
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const ref = React.createRef();
  let setValueExternal;
  function Host() {
    const [value, setValue] = React.useState("");
    setValueExternal = setValue;
    return h(
      Menu,
      { ref, className },
      h(MenuFilter, {
        value,
        onValueChange: (v) => (calls.value.push(v), setValue(v)),
        onSubmit: () => (calls.submit += 1),
        placeholder: "Find",
        "aria-label": "Find an agent",
      }),
      ...items.map((t) => h(MenuItem, { key: t, onSelect: () => {} }, t)),
    );
  }
  await act(async () => root.render(h(Host)));
  await act(async () => ref.current.open());
  await flush();
  const record = { root, container };
  mounts.push(record);
  const content = () => document.querySelector(`.pl-menu.${className}`);
  return {
    calls,
    content,
    input: () => content()?.querySelector("input") ?? null,
    firstItem: () => content()?.querySelector('[role="menuitem"]') ?? null,
    setValue: async (v) => act(async () => setValueExternal(v)),
    cleanup: async () => {
      await act(async () => root.unmount());
      container.remove();
      const i = mounts.indexOf(record);
      if (i >= 0) mounts.splice(i, 1);
    },
  };
}

// Set the input value through the native setter so React's value tracker fires onChange on
// the following `input` event (same technique as forms.test.mjs's `type`).
async function typeInto(el, value) {
  await act(async () => {
    const desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
    desc.set.call(el, value);
    el.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

describe("MenuFilter — typed text bypasses the menu's typeahead", () => {
  it("a character typed in the box stays in the box and never jumps roving focus to a matching row", async () => {
    // The radio block proves Radix typeahead DOES move focus to a label-matching row; here
    // the same keystroke must be absorbed by the box instead.
    const m = await mountFilterMenu({ items: ["Alpha", "Zebra"] });
    const input = m.input();
    assert.ok(input, "the filter renders a text box");
    await act(async () => input.focus());
    assert.equal(document.activeElement === input, true, "focus is in the box");
    await keydown(input, "z"); // would typeahead to "Zebra" if it reached the menu
    await flush();
    assert.equal(document.activeElement === input, true, "the letter stays in the box — typeahead did not steal focus");
  });

  it("wires onChange to onValueChange", async () => {
    const m = await mountFilterMenu();
    await typeInto(m.input(), "ze");
    assert.equal(m.calls.value.at(-1), "ze", "typing drives onValueChange");
  });
});

describe("MenuFilter — Down/Up Arrow hand focus between the box and the rows", () => {
  it("Down Arrow enters the first row; Up Arrow from that first row returns to the box", async () => {
    const m = await mountFilterMenu({ items: ["Alpha", "Zebra"] });
    const input = m.input();
    await act(async () => input.focus());
    await keydown(input, "ArrowDown");
    await flush();
    const first = m.firstItem();
    assert.equal(labelText(first), "Alpha", "the first row is Alpha");
    assert.equal(document.activeElement === first, true, "Down Arrow moves focus into the first row");
    await keydown(first, "ArrowUp");
    await flush();
    assert.equal(document.activeElement === input, true, "Up Arrow from the first row returns focus to the box");
  });
});

describe("MenuFilter — Enter submits", () => {
  it("Enter in the box calls onSubmit", async () => {
    const m = await mountFilterMenu();
    const input = m.input();
    await act(async () => input.focus());
    await keydown(input, "Enter");
    await flush();
    assert.equal(m.calls.submit, 1, "Enter calls onSubmit exactly once");
  });
});

describe("MenuFilter — Escape clears first, then closes", () => {
  it("a first Escape clears the text and keeps the menu open; a second (empty box) closes it", async () => {
    const m = await mountFilterMenu();
    const input = m.input();
    await act(async () => input.focus());
    await m.setValue("ze");
    assert.ok(m.content(), "menu open with text in the box");
    await keydown(input, "Escape");
    await flush();
    assert.equal(m.calls.value.at(-1), "", "the first Escape clears the filter text");
    assert.ok(m.content(), "...and does NOT close the menu");
    // Box is now empty — a second Escape falls through to Radix's dismiss.
    await keydown(m.input() ?? document.body, "Escape");
    await flush();
    assert.equal(m.content(), null, "a second Escape on the empty box closes the menu");
  });
});

describe("MenuItem trailing action never selects the row (protoAgent#4732)", () => {
  // A full mouse click on the action: pointerdown → pointerup → click. The action stops
  // pointerdown from reaching the Radix Item, so the Item sees a pointerup WITHOUT a prior
  // pointerdown — which Radix treats as "pointer dragged in" and answers with a synthetic
  // click on the Item, selecting the row (in the fleet switcher: starring an agent navigated
  // to it). The pointerup must be stopped too.
  async function mountWithAction() {
    const ref = React.createRef();
    const calls = { select: 0, action: 0 };
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () =>
      root.render(
        h(
          Menu,
          { ref },
          h(
            MenuItem,
            {
              onSelect: () => calls.select++,
              action: { icon: "★", label: "Pin agent", onClick: () => calls.action++ },
            },
            "Agent",
          ),
        ),
      ),
    );
    await act(async () => ref.current.open());
    mounts.push({ root, container });
    return { calls, action: document.querySelector(".pl-menu__action") };
  }

  for (const pointerType of ["mouse", "touch", "pen"]) {
    it(`a ${pointerType} click on the action runs it once and does not select the row`, async () => {
      const { calls, action } = await mountWithAction();
      assert.ok(action, "the trailing action renders");
      await pointerdown(action, { pointerType });
      await pointerup(action, { pointerType });
      await clickEl(action);
      await flush();
      assert.equal(calls.action, 1, "the action ran exactly once");
      assert.equal(calls.select, 0, "the row's onSelect did not fire");
    });
  }
});

// ── Pinned TabBar item (navigation + tabbar-reorder.internal, ds-tk8.g1) ─────────────────────
// `TabBarItem.pinned` adds a fixed first slot (protoAgent's Conversations tab): it renders before
// every unpinned tab, followed by a divider; it never closes/renames/drags and is left out of the
// collapsed Manage section — but still selects, takes icon/badge, and fires onTabContextMenu.
// The reordering contract is pinned via the extracted pure helper (deterministic, no layout); the
// render/selection/menu contracts drive the REAL public TabBar in happy-dom.

async function dblclick(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("dblclick", { bubbles: true })));
}
async function contextmenu(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true })));
}

// A non-responsive TabBar mount tailored to the pinned cases: supports pinned items plus
// reorder/context-menu handlers the shared `mountTabBar` harness above doesn't expose.
async function mountPinned({
  items,
  initialActive = "conv",
  withRename = true,
  withClose = true,
  withReorder = false,
  withContextMenu = false,
} = {}) {
  const calls = { select: [], rename: [], close: [], reorder: [], context: [] };
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  function Host() {
    const [its, setIts] = React.useState(items);
    const [active, setActive] = React.useState(initialActive);
    return h(TabBar, {
      ariaLabel: "Sessions",
      items: its,
      activeId: active,
      onSelect: (id) => {
        calls.select.push(id);
        setActive(id);
      },
      onRename: withRename
        ? (id, label) => {
            calls.rename.push([id, label]);
            setIts((ts) => ts.map((t) => (t.id === id ? { ...t, label } : t)));
          }
        : undefined,
      onClose: withClose
        ? (id) => {
            calls.close.push(id);
            setIts((ts) => ts.filter((t) => t.id !== id));
          }
        : undefined,
      onReorder: withReorder
        ? (next) => {
            calls.reorder.push(next.map((t) => t.id));
            setIts(next);
          }
        : undefined,
      onTabContextMenu: withContextMenu ? (id) => calls.context.push(id) : undefined,
    });
  }
  await act(async () => root.render(h(Host)));
  const record = { root, container };
  mounts.push(record);
  const tabs = () => [...container.querySelectorAll(".pl-tabbar .pl-tabbar__tab")];
  const tabByLabel = (label) =>
    tabs().find((t) => t.querySelector(".pl-tabbar__label")?.textContent === label) ?? null;
  return {
    calls,
    container,
    tabs,
    tabByLabel,
    tabLabels: () => tabs().map((t) => t.querySelector(".pl-tabbar__label")?.textContent),
    divider: () => container.querySelector(".pl-tabbar__divider"),
    editors: () => [...container.querySelectorAll(".pl-editable__input")],
  };
}

describe("TabBar pinned reorder logic (tabbar-reorder.internal, ds-tk8.g1)", () => {
  const items = [
    { id: "conv", label: "Conversations", pinned: true },
    { id: "a", label: "research" },
    { id: "b", label: "draft" },
    { id: "c", label: "review" },
  ];

  it("moves within the unpinned set and keeps the pinned tab first in its original order", () => {
    const next = reorderUnpinned(items, "a", "c");
    assert.deepEqual(next.map((t) => t.id), ["conv", "b", "c", "a"], "'a' moved to 'c''s slot; 'conv' stays pinned first");
  });

  it("re-prefixes EVERY pinned item in its original items order", () => {
    const two = [{ id: "p1", pinned: true }, { id: "x" }, { id: "p2", pinned: true }, { id: "y" }];
    const next = reorderUnpinned(two, "y", "x");
    assert.deepEqual(next.map((t) => t.id), ["p1", "p2", "y", "x"], "both pinned lead in items order; only x/y reorder");
  });

  it("refuses to move a pinned tab (its id is not in the sortable set) → null", () => {
    assert.equal(reorderUnpinned(items, "conv", "a"), null, "dragging a pinned tab is a no-op");
  });

  it("refuses a drop onto/before a pinned tab (over a pinned id) → null", () => {
    assert.equal(reorderUnpinned(items, "a", "conv"), null, "nothing can be dropped onto/before a pinned tab");
  });

  it("is a no-op when source and target resolve to the same slot → null", () => {
    assert.equal(reorderUnpinned(items, "a", "a"), null);
  });

  it("with nothing pinned behaves exactly like arrayMove(items) (byte-compatible with the old path)", () => {
    const plain = [{ id: "a" }, { id: "b" }, { id: "c" }];
    assert.deepEqual(reorderUnpinned(plain, "a", "c").map((t) => t.id), ["b", "c", "a"]);
    assert.equal(reorderUnpinned(plain, "zz", "a"), null, "an unknown id is a no-op");
  });
});

describe("TabBar pinned item — strip order, divider, no close/rename (navigation, ds-tk8.g1)", () => {
  const PINNED_MIXED = [
    { id: "a", label: "research" },
    { id: "conv", label: "Conversations", icon: "C", badge: 2, pinned: true },
    { id: "c", label: "draft" },
    { id: "d", label: "review" },
  ];

  it("renders the pinned tab first regardless of its index, with a divider before the rest", async () => {
    const m = await mountPinned({ items: PINNED_MIXED, initialActive: "conv" });
    assert.deepEqual(m.tabLabels(), ["Conversations", "research", "draft", "review"], "pinned leads despite being at index 1");
    const first = m.tabs()[0];
    assert.ok(first.classList.contains("pl-tabbar__tab--pinned"), "the first tab carries the pinned modifier class");
    const divider = m.divider();
    assert.ok(divider, "a divider renders between the pinned group and the rest");
    assert.equal(divider.getAttribute("aria-hidden"), "true", "the divider is aria-hidden (not an invalid tablist child)");
    assert.ok(divider.previousElementSibling.classList.contains("pl-tabbar__tab--pinned"), "the divider sits right after the pinned tab");
    assert.ok(
      divider.nextElementSibling.classList.contains("pl-tabbar__tab") &&
        !divider.nextElementSibling.classList.contains("pl-tabbar__tab--pinned"),
      "and right before the first unpinned tab",
    );
  });

  it("omits the divider when there are no unpinned tabs (all pinned) and when there are no pinned tabs", async () => {
    const allPinned = await mountPinned({
      items: [{ id: "conv", label: "Conversations", pinned: true }, { id: "logs", label: "Logs", pinned: true }],
      initialActive: "conv",
    });
    assert.equal(allPinned.divider(), null, "no divider with nothing unpinned");

    const nonePinned = await mountPinned({
      items: [{ id: "a", label: "research" }, { id: "b", label: "draft" }],
      initialActive: "a",
    });
    assert.equal(nonePinned.divider(), null, "no divider with nothing pinned");
    assert.equal(nonePinned.container.querySelector(".pl-tabbar__tab--pinned"), null, "and no pinned modifier anywhere");
  });

  it("renders no close ✕ on the pinned tab even with onClose set, while unpinned tabs keep theirs", async () => {
    const m = await mountPinned({ items: PINNED_MIXED, initialActive: "conv" });
    assert.equal(m.tabByLabel("Conversations").querySelector(".pl-tabbar__close"), null, "the pinned tab has no close button");
    assert.ok(m.tabByLabel("research").querySelector(".pl-tabbar__close"), "an unpinned tab still has its close button");
  });

  it("ignores double-click rename on the pinned tab even with onRename set, while unpinned tabs still rename", async () => {
    const m = await mountPinned({ items: PINNED_MIXED, initialActive: "conv" });
    await dblclick(m.tabByLabel("Conversations"));
    assert.equal(m.editors().length, 0, "double-clicking the pinned tab opens no rename editor");
    await dblclick(m.tabByLabel("research"));
    assert.equal(m.editors().length, 1, "double-clicking an unpinned tab still opens the inline editor");
  });
});

describe("TabBar pinned item — selection + context menu still fire (navigation, ds-tk8.g1)", () => {
  const PINNED_MIXED = [
    { id: "conv", label: "Conversations", icon: "C", badge: 2, pinned: true },
    { id: "a", label: "research" },
  ];

  it("selects the pinned tab on click and on Enter / Space", async () => {
    const m = await mountPinned({ items: PINNED_MIXED, initialActive: "a" });
    const conv = m.tabByLabel("Conversations");
    await clickEl(conv);
    await keydown(conv, "Enter");
    await keydown(conv, " ");
    assert.deepEqual(m.calls.select, ["conv", "conv", "conv"], "click + Enter + Space all select the pinned tab");
  });

  it("fires onTabContextMenu with the pinned tab's id", async () => {
    const m = await mountPinned({ items: PINNED_MIXED, initialActive: "a", withContextMenu: true });
    await contextmenu(m.tabByLabel("Conversations"));
    assert.deepEqual(m.calls.context, ["conv"], "right-clicking the pinned tab still fires onTabContextMenu with its id");
  });
});

describe("collapsed TabBar switcher — pinned leads the radios and is absent from Manage (navigation, ds-tk8.g1)", () => {
  const PINNED_MENU_ITEMS = [
    { id: "a", label: "research" },
    { id: "conv", label: "Conversations", icon: "C", badge: 2, pinned: true },
    { id: "c", label: "review" },
  ];

  it("lists the pinned tab as the first radio row and omits it from the per-session Manage section", async () => {
    const m = await mountTabBar({ items: PINNED_MENU_ITEMS, initialActive: "conv" });
    await m.openMenu();
    const radios = m.radios();
    assert.equal(labelText(radios[0]), "Conversations", "the pinned tab is the first radio row");
    assert.deepEqual(radios.map(labelText), ["Conversations", "research", "review"], "pinned leads, then the rest in order");
    const subLabels = [...m.menu().querySelectorAll(".pl-menu__subtrigger")].map(
      (s) => s.querySelector(".pl-menu__label")?.textContent,
    );
    assert.deepEqual(subLabels, ["research", "review"], "Manage lists only the unpinned tabs");
    assert.equal(subLabels.includes("Conversations"), false, "the pinned tab never appears in Manage");
  });

  it("selecting the pinned radio row switches to it and closes the menu", async () => {
    const m = await mountTabBar({ items: PINNED_MENU_ITEMS, initialActive: "a" });
    await m.openMenu();
    await clickEl(m.radios()[0]); // Conversations
    await flush();
    assert.deepEqual(m.calls.select, ["conv"], "selecting the pinned radio switches to it");
    assert.equal(m.menu(), null, "and closes the menu");
  });

  it("omits the Manage section entirely when every tab is pinned (nothing to manage)", async () => {
    const m = await mountTabBar({
      items: [{ id: "conv", label: "Conversations", pinned: true }, { id: "logs", label: "Logs", pinned: true }],
      initialActive: "conv",
    });
    await m.openMenu();
    assert.equal(m.radios().length, 2, "both pinned tabs are radio rows");
    assert.equal(m.menu().querySelectorAll(".pl-menu__subtrigger").length, 0, "no Manage submenus when all tabs are pinned");
    assert.equal(/Manage/.test(m.menu().textContent), false, "no Manage label/separator is rendered");
  });
});
