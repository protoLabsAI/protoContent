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

// Private radio composition (navigation-menu.internal, protoContent#609 foundation A).
// Bundled from its own entry — it is NOT a public export (no `exports` entry, not in any
// barrel), so the test imports it exactly as the package's own src would. MenuSub /
// MenuSeparator come from the public ./menu bundle: ordinary management rows reuse the
// existing components rather than a new private one. Radix stays external so it shares
// the test's single React instance (same reason as the Menu bundle above).
const navOutfile = resolve(__dirname, "../node_modules/.cache/pl-ui-tests/navigation-menu.internal.bundle.mjs");
buildSync({
  entryPoints: [resolve(__dirname, "navigation-menu.internal.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile: navOutfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Menu, MenuItem } = await import(outfile);
const { MenuSub, MenuSeparator } = await import(outfile);
const { NavigationMenu, RadioGroup, RadioItem } = await import(navOutfile);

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
// Radix defers typeahead (and some focus) to a macrotask; flush real timers so it lands.
async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 5));
  });
}
const labelText = (el) => el?.querySelector?.(".pl-menu__label")?.textContent ?? el?.textContent ?? null;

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
