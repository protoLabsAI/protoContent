import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const window = new Window({ url: "https://ds.test/" });
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
for (const key of ["SVGElement", "HTMLElement", "HTMLInputElement", "Element", "Node", "NodeFilter", "DocumentFragment", "Event", "CustomEvent", "MouseEvent", "KeyboardEvent", "MutationObserver", "ResizeObserver"])
  globalThis[key] = window[key];
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const srcDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outfile = resolve(srcDir, "../node_modules/.cache/pl-ui-tests/overlay-dismiss.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({ stdin: { contents: 'export * as overlayExports from "./overlays"; export * as paletteExports from "./command-palette"; export { CommandPalette, createPaletteRegistry, pluginView } from "./command-palette"; export { Dialog, Drawer, Lightbox, Popover, Tooltip } from "./overlays"; export { Menu, MenuItem } from "./menu"; export { ConfirmChip } from "./ai"; export { EditableText } from "./forms";', resolveDir: srcDir, loader: "ts" }, bundle: true, packages: "external", format: "esm", jsx: "automatic", outfile });
const { createElement: h, act, useState } = await import("react");
const { createRoot } = await import("react-dom/client");
const { flushSync } = await import("react-dom");
const { Dialog, Drawer, Lightbox, Popover, Tooltip, Menu, MenuItem, ConfirmChip, EditableText, CommandPalette, createPaletteRegistry, pluginView, overlayExports, paletteExports } = await import(outfile);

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


async function paletteHost(t, { Parent = Dialog, presentation = "overlay", sibling = false, claim, initiallyOpen = false } = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const calls = [];
  let updateParent, updatePalette, state;
  const registry = createPaletteRegistry({ views: [
    { id: "commands", render: ctx => h("button", { id: "push-view", onClick: () => ctx.enter("detail") }, "Push view") },
    { id: "detail", title: "Detail", render: () => h("button", { id: "view-child", onKeyDown: e => {
      if (e.key === "Escape" && claim) e[claim]();
    } }, "Detail child") },
    pluginView({ id: "frame", title: "Frame", srcDoc: "<button>Frame child</button>" }),
  ], commands: [] });
  function App() {
    const [parent, setParent] = useState(true);
    const [palette, setPalette] = useState(initiallyOpen);
    updateParent = setParent; updatePalette = setPalette; state = { parent, palette };
    const child = h(CommandPalette, { registry, presentation, open: palette, onOpenChange: value => { calls.push("palette:" + value); setPalette(value); } });
    return Parent ? h("div", null,
      h(Parent, { open: parent, title: "Host", onClose: () => { calls.push("parent"); flushSync(() => setParent(false)); } }, sibling ? null : child),
      sibling ? child : null) : child;
  }
  await act(async () => root.render(h(App)));
  t.after(async () => { await act(async () => root.unmount()); container.remove(); });
  await act(async () => updatePalette(true));
  await act(async () => document.getElementById("push-view").focus());
  return { calls, state: () => state, registry,
    parent: async value => act(async () => updateParent(value)),
    palette: async value => act(async () => updatePalette(value)),
    push: async () => { await click(document.getElementById("push-view")); await act(async () => document.getElementById("view-child").focus()); },
  };
}

for (const Parent of [Dialog, Drawer]) {
  for (const presentation of ["overlay", "fullscreen"]) {
    test(`modal palette ${presentation} in ${Parent.name} consumes Escape and clears host open state`, async t => {
      const ui = await paletteHost(t, { Parent, presentation });
      await escape();
      assert.deepEqual({ calls: ui.calls, state: ui.state() }, { calls: ["palette:false"], state: { parent: true, palette: false } });
      assert.equal(document.body.style.overflow, "hidden");
      await act(async () => document.body.focus());
      await escape();
      assert.deepEqual(ui.calls, ["palette:false", "parent"]);
    });
  }
}

test("pushed palette view pops once while palette and Dialog stay open", async t => {
  const ui = await paletteHost(t); await ui.push(); await escape();
  assert.ok(document.getElementById("push-view"));
  assert.deepEqual(ui.calls, []);
  assert.deepEqual(ui.state(), { parent: true, palette: true });
});

for (const presentation of ["overlay", "inline"]) {
  for (const claim of ["preventDefault", "stopPropagation"]) {
    test(`${presentation} palette child ${claim} keeps its view and Dialog open`, async t => {
      const ui = await paletteHost(t, { presentation, claim }); await ui.push(); await escape();
      assert.ok(document.getElementById("view-child"));
      assert.deepEqual(ui.calls, []);
      assert.deepEqual(ui.state(), { parent: true, palette: true });
    });
  }
}

for (const presentation of ["overlay", "fullscreen", "inline"]) {
  test(`standalone ${presentation} palette pops then closes`, async t => {
    const ui = await paletteHost(t, { Parent: null, presentation }); await ui.push(); await escape();
    assert.ok(document.getElementById("push-view"));
    await act(async () => document.getElementById("push-view").focus()); await escape();
    assert.deepEqual(ui.calls, ["palette:false"]);
  });
}

test("inline palette claims focused Escape before Dialog without owning scroll lock", async t => {
  const ui = await paletteHost(t, { presentation: "inline" }); await ui.push(); await escape();
  assert.deepEqual(ui.calls, []);
  await act(async () => document.getElementById("push-view").focus()); await escape();
  assert.deepEqual(ui.calls, ["palette:false"]);
  assert.equal(document.body.style.overflow, "hidden");
  await act(async () => document.body.focus()); await escape();
  assert.deepEqual(ui.calls, ["palette:false", "parent"]);
});

for (const first of ["parent", "palette"]) {
  test(`shared scroll lock restores only after last close: ${first} first`, async t => {
    document.body.style.overflow = "scroll";
    t.after(() => { document.body.style.overflow = ""; });
    const ui = await paletteHost(t, { sibling: true });
    await ui[first](false);
    assert.equal(document.body.style.overflow, "hidden");
    await ui[first === "parent" ? "palette" : "parent"](false);
    assert.equal(document.body.style.overflow, "scroll");
  });
}

test("same-origin iframe Escape still pops its palette view without closing Dialog", async t => {
  const ui = await paletteHost(t);
  // Swap the root view for a button that enters the real pluginView iframe.
  await act(async () => ui.registry.registerViews([{ id: "commands", render: ctx => h("button", { id: "enter-frame", onClick: () => ctx.enter("frame") }, "Frame") }]));
  await click(document.getElementById("enter-frame"));
  const frame = document.querySelector("iframe");
  await act(async () => frame.dispatchEvent(new window.Event("load")));
  await act(async () => frame.contentWindow.document.dispatchEvent(new frame.contentWindow.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
  assert.ok(document.getElementById("enter-frame"));
  assert.deepEqual(ui.calls, []);
});

test("shared overlay hook is not part of any public export", () => {
  assert.equal("useOverlayLayer" in overlayExports, false);
  assert.equal("useOverlayLayer" in paletteExports, false);
  const pkg = JSON.parse(readFileSync(resolve(srcDir, "../package.json"), "utf8"));
  assert.ok(!Object.values(pkg.exports).some(path => path.includes("overlay-layer")));
});


test("initially open nested palette joins above its Dialog", async t => {
  const ui = await paletteHost(t, { initiallyOpen: true });
  await escape();
  assert.deepEqual(ui.calls, ["palette:false"]);
  assert.equal(ui.state().parent, true);
});

test("modal palette still owns Escape when focus falls to body", async t => {
  const ui = await paletteHost(t);
  await act(async () => document.activeElement.blur());
  await escape();
  assert.deepEqual(ui.calls, ["palette:false"]);
});

test("inline palette does not claim Escape outside its panel or lock body scroll", async t => {
  const before = document.body.style.overflow;
  const ui = await paletteHost(t, { Parent: null, presentation: "inline" });
  assert.equal(document.body.style.overflow, before);
  await act(async () => document.activeElement.blur());
  await escape();
  assert.deepEqual(ui.calls, []);
  assert.equal(ui.state().palette, true);
});

test("inline palette leaves Escape from a portalled Dialog to that modal layer", async t => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  t.after(async () => { await act(async () => root.unmount()); container.remove(); });
  const calls = [];
  function View() {
    const [open, setOpen] = useState(false);
    return h("div", null,
      h("button", { id: "open-portal-dialog", onClick: () => setOpen(true) }, "Open dialog"),
      h(Dialog, { open, title: "Portal dialog", onClose: () => { calls.push("dialog"); setOpen(false); } },
        h("button", { id: "portal-dialog-child" }, "Dialog action")),
    );
  }
  const registry = createPaletteRegistry({ views: [{ id: "commands", render: () => h(View) }], commands: [] });
  await act(async () => root.render(h(CommandPalette, {
    registry, open: true, presentation: "inline", onOpenChange: () => calls.push("palette"),
  })));
  await click(document.getElementById("open-portal-dialog"));
  await act(async () => document.getElementById("portal-dialog-child").focus());
  assert.equal(document.querySelector(".pl-cmdk__panel").contains(document.activeElement), false);
  await escape();
  assert.deepEqual(calls, ["dialog"], "React portal bubbling must not let the inline host consume Escape");
  assert.equal(document.querySelector(".pl-dialog"), null);
  assert.ok(document.querySelector(".pl-cmdk__panel"));
  await act(async () => document.getElementById("open-portal-dialog").focus());
  await escape();
  assert.deepEqual(calls, ["dialog", "palette"], "focused inline content still owns its next Escape");
});


// ── pluginView handshake: the bearer never goes to targetOrigin "*" ─────────────────

async function pluginFrame(t, config, props, { withLocation = true } = {}) {
  // originOf() resolves against the global `location`; install happy-dom's for the test.
  const hadLocation = Object.getOwnPropertyDescriptor(globalThis, "location");
  if (withLocation) Object.defineProperty(globalThis, "location", { configurable: true, value: window.location });
  t.after(() => { if (hadLocation) Object.defineProperty(globalThis, "location", hadLocation); else delete globalThis.location; });
  // Capture what the palette posts into the frame. happy-dom's contentWindow is swapped
  // for a recorder for the test's lifetime (no `document`, so onLoad's same-origin
  // Escape wiring is skipped as for a cross-origin page).
  let proto = window.HTMLIFrameElement.prototype, desc;
  while (proto && !(desc = Object.getOwnPropertyDescriptor(proto, "contentWindow"))) proto = Object.getPrototypeOf(proto);
  const posts = [];
  const recorder = { postMessage: (message, targetOrigin) => posts.push({ message, targetOrigin }) };
  Object.defineProperty(proto, "contentWindow", { configurable: true, get: () => recorder });
  t.after(() => Object.defineProperty(proto, "contentWindow", desc));
  const registry = createPaletteRegistry({ views: [
    { id: "commands", render: ctx => h("button", { id: "open-plugin", onClick: () => ctx.enter("plugin:t", props) }, "Open") },
    pluginView({ id: "plugin:t", title: "Plugin", theme: { bg: "#000", fg: "#fff" }, token: "secret-bearer", ...config }),
  ], commands: [] });
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(h(CommandPalette, { registry, presentation: "inline", open: true, onOpenChange: () => {} })));
  t.after(async () => { await act(async () => root.unmount()); container.remove(); });
  await click(document.getElementById("open-plugin"));
  const frame = document.querySelector(".pl-cmdk-plugin__frame");
  assert.ok(frame, "plugin iframe rendered");
  await act(async () => frame.dispatchEvent(new window.Event("load")));
  return posts;
}

function assertNoToken(posts) {
  assert.ok(posts.some(p => p.message.type === "protoagent:init"), "init posted");
  assert.ok(posts.some(p => p.message.type === "protoagent:theme"), "theme posted");
  for (const { message, targetOrigin } of posts) {
    assert.equal(targetOrigin, "*");
    assert.equal("token" in message, false, `${message.type} must not carry the bearer to "*"`);
    assert.deepEqual(message.theme, { bg: "#000", fg: "#fff" }, "theme still delivered");
  }
}

test("srcDoc pluginView posts init + theme with the theme but no token", async t => {
  assertNoToken(await pluginFrame(t, { srcDoc: "<p>hi</p>" }));
});

test("srcDoc override at enter() time also withholds the token", async t => {
  assertNoToken(await pluginFrame(t, { url: "/plugins/t/" }, { srcDoc: "<p>hi</p>" }));
});

for (const [label, url] of [["empty", ""], ["missing", undefined], ["unparseable", "http://[::1"]]) {
  test(`pluginView with an ${label} URL posts no token`, async t => {
    assertNoToken(await pluginFrame(t, { url }));
  });
}

test("pluginView URL with no `location` to resolve against posts no token", async t => {
  assertNoToken(await pluginFrame(t, { url: "/plugins/t/" }, undefined, { withLocation: false }));
});

test("pluginView with a real URL posts init with the token to that exact origin; theme carries none", async t => {
  const posts = await pluginFrame(t, { url: "/plugins/t/index.html" });
  const init = posts.filter(p => p.message.type === "protoagent:init");
  assert.deepEqual(init, [{ message: { type: "protoagent:init", token: "secret-bearer", theme: { bg: "#000", fg: "#fff" } }, targetOrigin: "https://ds.test" }]);
  const themes = posts.filter(p => p.message.type === "protoagent:theme");
  assert.ok(themes.length > 0);
  for (const p of themes) assert.deepEqual(p, { message: { type: "protoagent:theme", theme: { bg: "#000", fg: "#fff" } }, targetOrigin: "https://ds.test" });
});

test("runtime token override reaches a real origin on init", async t => {
  const posts = await pluginFrame(t, { url: "https://plugins.example/v/" }, { token: "rotated" });
  const init = posts.find(p => p.message.type === "protoagent:init");
  assert.equal(init.targetOrigin, "https://plugins.example");
  assert.equal(init.message.token, "rotated");
});
