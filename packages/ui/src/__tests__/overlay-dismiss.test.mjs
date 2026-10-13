import { test } from "node:test";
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
for (const key of ["HTMLElement", "HTMLInputElement", "Element", "Node", "NodeFilter", "DocumentFragment", "Event", "CustomEvent", "MouseEvent", "KeyboardEvent", "MutationObserver", "ResizeObserver"])
  globalThis[key] = window[key];
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const srcDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outfile = resolve(srcDir, "../node_modules/.cache/pl-ui-tests/overlay-dismiss.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({ stdin: { contents: 'export { Dialog, Drawer, Lightbox, Popover, Tooltip } from "./overlays"; export { Menu, MenuItem } from "./menu"; export { ConfirmChip } from "./ai"; export { EditableText } from "./forms";', resolveDir: srcDir, loader: "ts" }, bundle: true, packages: "external", format: "esm", jsx: "automatic", outfile });
const { createElement: h, act, useState } = await import("react");
const { createRoot } = await import("react-dom/client");
const { flushSync } = await import("react-dom");
const { Dialog, Drawer, Lightbox, Popover, Tooltip, Menu, MenuItem, ConfirmChip, EditableText } = await import(outfile);

async function mount(t, Component, props = {}, children) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  let setOpen;
  const calls = [];
  function App() {
    const [open, update] = useState(true);
    setOpen = update;
    return h(Component, { ...props, open, onClose: () => { calls.push("close"); flushSync(() => update(false)); } }, children);
  }
  await act(async () => root.render(h(App)));
  t.after(async () => { await act(async () => root.unmount()); container.remove(); });
  return { calls, close: async () => act(async () => setOpen(false)), closeSync: () => flushSync(() => setOpen(false)) };
}
async function escape() {
  await act(async () => (document.activeElement ?? document.body).dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
}
async function click(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
}

for (const [name, Component, props] of [["Dialog", Dialog, {}], ["Drawer", Drawer, {}], ["Lightbox", Lightbox, {src:"https://ds.test/image.png"}]]) {
  test(`${name} above Dialog: synchronous top unmount consumes only one Escape`, async (t) => {
    const bottom = await mount(t, Dialog, {title:"Bottom"});
    const top = await mount(t, Component, {title:"Top", ...props});
    await escape();
    assert.deepEqual(top.calls, ["close"]);
    assert.deepEqual(bottom.calls, [], "bottom must survive the same key event");
    assert.equal(document.body.style.overflow, "hidden");
    await escape();
    assert.deepEqual(bottom.calls, ["close"]);
  });
}

test("out-of-order middle and bottom removal preserves stack and scroll lock", async (t) => {
  document.body.style.overflow = "scroll";
  t.after(() => { document.body.style.overflow = ""; });
  const bottom = await mount(t, Dialog);
  const middle = await mount(t, Drawer);
  const top = await mount(t, Dialog);
  await middle.close();
  await bottom.close();
  assert.equal(document.body.style.overflow, "hidden", "last overlay still owns scroll lock");
  await escape();
  assert.deepEqual(top.calls, ["close"]);
  assert.equal(document.body.style.overflow, "scroll", "restore original overflow only after last close");
});

test("single dialog still dismisses and restores overflow", async (t) => {
  const before = document.body.style.overflow;
  const dialog = await mount(t, Dialog);
  assert.equal(document.body.style.overflow, "hidden");
  await escape();
  assert.deepEqual(dialog.calls, ["close"]);
  assert.equal(document.body.style.overflow, before);
});

for (const kind of ["Popover", "Menu"]) {
  test(`${kind} inside Dialog consumes Escape before the dialog`, async (t) => {
    const trigger = h("button", {id:"popper-trigger"}, "Open popper");
    const content = kind === "Popover"
      ? h(Popover, {trigger}, h("button", null, "Popover action"))
      : h(Menu, {trigger}, h(MenuItem, null, "Menu action"));
    const dialog = await mount(t, Dialog, {title:"Parent"}, content);
    // Radix dropdown opens with ArrowDown; popover opens with click.
    if (kind === "Menu") {
      await act(async () => document.getElementById("popper-trigger").dispatchEvent(new window.KeyboardEvent("keydown", {key:"ArrowDown", bubbles:true, cancelable:true})));
    } else await click(document.getElementById("popper-trigger"));
    assert.ok(document.querySelector('[data-radix-popper-content-wrapper] [data-state="open"]'));
    await escape();
    assert.deepEqual(dialog.calls, [], "only the popper should close");
    assert.equal(document.querySelector('[data-radix-popper-content-wrapper] [data-state="open"]'), null);
    await escape();
    assert.deepEqual(dialog.calls, ["close"]);
  });
}

test("an open tooltip consumes first Escape; second Escape closes its Dialog", async (t) => {
  const dialog = await mount(t, Dialog, {}, h(Tooltip, {label:"Help", delayDuration:0}, h("button", {id:"help"}, "Help")));
  await act(async () => document.getElementById("help").focus());
  assert.ok(document.querySelector('[role="tooltip"]'));
  await escape();
  assert.deepEqual(dialog.calls, []);
  assert.equal(document.querySelector('[role="tooltip"]'), null);
  assert.equal(document.activeElement === document.getElementById("help"), true, "tooltip dismissal keeps focus on its trigger");
  await escape();
  assert.deepEqual(dialog.calls, ["close"]);
});

test("an older popover below a newer dialog does not block that dialog", async (t) => {
  await mount(t, Dialog, {}, h(Popover, {trigger:h("button", {id:"older-popper"}, "Open")}, h("button", null, "Action")));
  await click(document.getElementById("older-popper"));
  assert.ok(document.querySelector('[data-radix-popper-content-wrapper] [data-state="open"]'));
  const top = await mount(t, Dialog);
  await escape();
  assert.deepEqual(top.calls, ["close"]);
});

test("changing a bottom callback does not reorder open overlays", async (t) => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  t.after(async () => { await act(async () => root.unmount()); container.remove(); });
  let oldCalls = 0;
  let newCalls = 0;
  await act(async () => root.render(h(Dialog, {open:true, onClose:() => oldCalls++})));
  const top = await mount(t, Drawer);
  await act(async () => root.render(h(Dialog, {open:true, onClose:() => newCalls++})));
  await escape();
  assert.deepEqual(top.calls, ["close"]);
  assert.equal(newCalls, 0);
  await escape();
  assert.equal(newCalls, 1);
  assert.equal(oldCalls, 0);
});

test("ConfirmChip consumes first Escape; second Escape closes its Dialog", async (t) => {
  let dismissed = 0;
  function Chip() {
    const [open, setOpen] = useState(true);
    return open ? h(ConfirmChip, {
      proposalKey: "test", title: "Confirm", onConfirm() {},
      onDismiss: () => { dismissed++; setOpen(false); },
    }, "Proposal") : null;
  }
  const dialog = await mount(t, Dialog, {}, h(Chip));
  await act(async () => document.querySelector('.pl-confirm-chip__dismiss').focus());
  await escape();
  assert.deepEqual(dialog.calls, [], "ConfirmChip Escape must not close its Dialog");
  assert.equal(dismissed, 1);
  assert.equal(document.querySelector('.pl-confirm-chip'), null);
  await act(async () => document.querySelector('.pl-dialog').focus());
  await escape();
  assert.deepEqual(dialog.calls, ["close"]);
});

test("EditableText Escape cancels editing without dismissing its Dialog", async (t) => {
  let cancelled = 0;
  function Editor() {
    const [editing, setEditing] = useState(true);
    return h(EditableText, { value: "Name", editing, onEditingChange: setEditing, onCommit() {}, onCancel: () => cancelled++ });
  }
  const dialog = await mount(t, Dialog, {}, h(Editor));
  await act(async () => document.querySelector('.pl-editable__input').focus());
  await escape();
  assert.deepEqual(dialog.calls, []);
  assert.equal(cancelled, 1);
  assert.equal(document.querySelector('.pl-editable__input'), null);
  assert.ok(document.querySelector('.pl-editable'));
});

test("a React child can preventDefault on Escape to keep its Dialog open", async (t) => {
  const dialog = await mount(t, Dialog, {}, h("button", {
    id: "prevent-escape", onKeyDown: (e) => { if (e.key === "Escape") e.preventDefault(); },
  }, "Child"));
  await act(async () => document.getElementById("prevent-escape").focus());
  await escape();
  assert.deepEqual(dialog.calls, []);
});

test("a sampled top layer removed by a child handler never falls through to the bottom", async (t) => {
  const bottom = await mount(t, Dialog);
  const top = await mount(t, Dialog, {}, h("button", {
    id: "remove-top", onKeyDown: (e) => { if (e.key === "Escape") top.closeSync(); },
  }, "Remove top"));
  await act(async () => document.getElementById("remove-top").focus());
  await escape();
  assert.deepEqual(bottom.calls, []);
  assert.deepEqual(top.calls, [], "already removed top must not receive another close");
  assert.equal(document.querySelectorAll('.pl-dialog').length, 1);
  await act(async () => document.querySelector('.pl-dialog').focus());
  await escape();
  assert.deepEqual(bottom.calls, ["close"]);
});


test("a React child can stopPropagation on Escape to keep its Dialog open", async (t) => {
  const dialog = await mount(t, Dialog, {}, h("button", {
    id: "stop-escape", onKeyDown: (e) => { if (e.key === "Escape") e.stopPropagation(); },
  }, "Child"));
  await act(async () => document.getElementById("stop-escape").focus());
  await escape();
  assert.deepEqual(dialog.calls, []);
});
