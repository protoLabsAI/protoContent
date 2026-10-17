// Behavioral tests for Input's `onClear` clear affordance (protoContent#506, card 1).
// Same harness shape as overlays.test.mjs: compile src/forms.tsx with esbuild
// (packages external — same react instance as the test), drive it with
// react-dom/client inside happy-dom, under the node --test runner.
//
// What these pin:
//  - onClear renders a type="button" control with an accessible name (default
//    "Clear", overridable) that calls onClear once and never submits an enclosing form
//  - icon + onClear apply BOTH .pl-input--with-icon and .pl-input--with-trailing
//  - bare and icon-only Input output is unchanged (no clear button, expected classes)
//  - the clear button is disabled when the input is disabled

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
const outfile = resolve(__dirname, "../node_modules/.cache/pl-ui-tests/forms.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "forms.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Input, EditableText } = await import(outfile);

const h = React.createElement;

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

async function render(ui) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));
  mounts.push({ root, container });
  return container;
}

async function click(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
}

// Fire a keydown through React's root delegation. `isComposing` is forced onto the
// *native* event (what the component reads via e.nativeEvent.isComposing) so the
// per-event IME guard can be exercised independently of a compositionstart.
async function keydown(el, key, { isComposing = false } = {}) {
  await act(async () => {
    const e = new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    if (isComposing) Object.defineProperty(e, "isComposing", { value: true, configurable: true });
    el.dispatchEvent(e);
  });
}

// React 18/19 delegate onBlur via the bubbling `focusout` event at the root.
async function blur(el) {
  await act(async () => el.dispatchEvent(new window.Event("focusout", { bubbles: true })));
}

// React maps native compositionstart/compositionend → onCompositionStart/End by the
// event's type string, so a plain typed Event suffices when CompositionEvent is absent.
async function composition(el, type) {
  await act(async () => {
    const Ctor = window.CompositionEvent || window.Event;
    el.dispatchEvent(new Ctor(type, { bubbles: true }));
  });
}

// Set the input value through the native setter so React's value tracker notices the
// change and fires onChange on the following `input` event.
async function type(el, value) {
  await act(async () => {
    const desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
    desc.set.call(el, value);
    el.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

// Set the DOM value WITHOUT dispatching an `input` event — React's `draft` state is
// left stale. Mirrors the browser committing the final composed text into the field
// while the trailing IME `input` event (which would sync React) fires only after
// compositionend. Finalization must read this settled DOM value, not the lagging draft.
async function setDomValue(el, value) {
  await act(async () => {
    const desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
    desc.set.call(el, value);
  });
}

// A host that drives EditableText's controlled `editing` state and records the
// onEditingChange callbacks (so we can assert finalize-exactly-once).
function Controlled({ initialEditing = false, onEditingChange, ...rest }) {
  const [editing, setEditing] = React.useState(initialEditing);
  return h(EditableText, {
    ...rest,
    editing,
    onEditingChange: (v) => {
      onEditingChange?.(v);
      setEditing(v);
    },
  });
}

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("Input onClear clear affordance", () => {
  it("renders a type=button clear control with the default accessible name", async () => {
    const c = await render(h(Input, { onClear: () => {} }));
    const btn = c.querySelector(".pl-input-affix__btn");
    assert.ok(btn, "a clear button should render");
    assert.equal(btn.getAttribute("type"), "button", "must be type=button so it never submits a form");
    assert.equal(btn.getAttribute("aria-label"), "Clear", "default accessible name is Clear");
  });

  it("lets clearLabel override the accessible name", async () => {
    const c = await render(h(Input, { onClear: () => {}, clearLabel: "Reset search" }));
    const btn = c.querySelector(".pl-input-affix__btn");
    assert.equal(btn.getAttribute("aria-label"), "Reset search");
  });

  it("calls onClear once per activation", async () => {
    let calls = 0;
    const c = await render(h(Input, { onClear: () => (calls += 1) }));
    await click(c.querySelector(".pl-input-affix__btn"));
    assert.equal(calls, 1, "one click → one onClear");
  });

  it("does not submit an enclosing form when activated", async () => {
    let submits = 0;
    const c = await render(
      h("form", { onSubmit: (e) => (e.preventDefault(), (submits += 1)) }, h(Input, { onClear: () => {} })),
    );
    await click(c.querySelector(".pl-input-affix__btn"));
    assert.equal(submits, 0, "a type=button clear control must not submit the form");
  });

  it("applies BOTH icon and trailing modifiers when icon + onClear are combined", async () => {
    const c = await render(h(Input, { icon: h("span", null, "S"), onClear: () => {} }));
    const input = c.querySelector("input");
    assert.equal(input.classList.contains("pl-input--with-icon"), true, "leading-icon modifier applies");
    assert.equal(input.classList.contains("pl-input--with-trailing"), true, "trailing modifier applies");
    assert.ok(c.querySelector(".pl-input-affix__icon"), "the leading icon still renders");
    assert.ok(c.querySelector(".pl-input-affix__btn"), "the clear button still renders");
  });

  it("disables the clear button when the input is disabled", async () => {
    const c = await render(h(Input, { onClear: () => {}, disabled: true }));
    const btn = c.querySelector(".pl-input-affix__btn");
    const input = c.querySelector("input");
    assert.equal(input.disabled, true, "the input is disabled");
    assert.equal(btn.disabled, true, "the clear button follows the input's disabled state");
  });
});

describe("Input output without onClear is unchanged", () => {
  it("bare Input is a single .pl-input with no affix wrapper or button", async () => {
    const c = await render(h(Input, { placeholder: "Name" }));
    const input = c.querySelector("input.pl-input");
    assert.ok(input, "renders a bare .pl-input");
    assert.equal(input.classList.contains("pl-input--with-icon"), false, "no leading modifier");
    assert.equal(input.classList.contains("pl-input--with-trailing"), false, "no trailing modifier");
    assert.equal(c.querySelector(".pl-input-affix"), null, "no affix wrapper");
    assert.equal(c.querySelector(".pl-input-affix__btn"), null, "no clear button");
    assert.equal(input.getAttribute("placeholder"), "Name", "native attributes still spread through");
  });

  it("icon-only Input keeps the leading affix and no trailing button", async () => {
    const c = await render(h(Input, { icon: h("span", null, "S") }));
    const input = c.querySelector("input");
    assert.ok(c.querySelector(".pl-input-affix"), "affix wrapper renders");
    assert.ok(c.querySelector(".pl-input-affix__icon"), "leading icon renders");
    assert.equal(input.classList.contains("pl-input--with-icon"), true, "leading modifier applies");
    assert.equal(input.classList.contains("pl-input--with-trailing"), false, "no trailing modifier without onClear");
    assert.equal(c.querySelector(".pl-input-affix__btn"), null, "no clear button without onClear");
  });
});

// Composition-safe, single-finalization editing for EditableText (protoContent#609
// prerequisite). These pin the IME + finalize-once contract:
//  - a keydown while composing (tracked lifecycle OR nativeEvent.isComposing) is the
//    IME's — it never commits/cancels the edit
//  - a completed composition commits exactly once on Enter
//  - the keyboard path then a trailing blur finalizes exactly once (no duplicate
//    onCommit / onEditingChange)
//  - a blur mid-composition is deferred to compositionend (never a partial commit)
//  - validation refusal keeps the session live; unchanged/empty still end it without
//    committing; commitOnBlur=false still cancels on blur; a later session commits
const editInput = (c) => c.querySelector("input.pl-editable__input");
const readView = (c) => c.querySelector("span.pl-editable");

describe("EditableText composition-safe, single-finalization editing", () => {
  it("does not commit on Enter while a tracked composition is open", async () => {
    let commits = 0;
    const c = await render(h(EditableText, { value: "Tab", onCommit: () => (commits += 1), "aria-label": "name" }));
    await keydown(readView(c), "Enter"); // flip to the input
    const input = editInput(c);
    assert.ok(input, "double-click/Enter flips the label to an input");
    await composition(input, "compositionstart");
    await type(input, "新規");
    await keydown(input, "Enter"); // Enter confirms the IME candidate, not the edit
    assert.equal(commits, 0, "Enter during composition must not commit");
    assert.ok(editInput(c), "the edit session stays live");
  });

  it("does not commit on Enter when nativeEvent.isComposing is set (no compositionstart)", async () => {
    let commits = 0;
    const c = await render(h(EditableText, { value: "Tab", onCommit: () => (commits += 1) }));
    await keydown(readView(c), "Enter");
    const input = editInput(c);
    await type(input, "新規");
    await keydown(input, "Enter", { isComposing: true }); // per-event guard, no tracked lifecycle
    assert.equal(commits, 0, "a keydown flagged isComposing must not commit");
    assert.ok(editInput(c), "the edit session stays live");
  });

  it("does not cancel on Escape while a composition is open", async () => {
    let cancels = 0;
    const c = await render(
      h(EditableText, { value: "Tab", onCommit: () => {}, onCancel: () => (cancels += 1) }),
    );
    await keydown(readView(c), "Enter");
    const input = editInput(c);
    await composition(input, "compositionstart");
    await keydown(input, "Escape"); // Escape cancels the IME candidate, not the edit
    assert.equal(cancels, 0, "Escape during composition must not cancel the edit");
    assert.ok(editInput(c), "the edit session stays live");
  });

  it("commits exactly once on Enter after the composition completes", async () => {
    let commits = 0;
    const committed = [];
    const c = await render(
      h(EditableText, { value: "Tab", onCommit: (v) => (commits += 1, committed.push(v)) }),
    );
    await keydown(readView(c), "Enter");
    const input = editInput(c);
    await composition(input, "compositionstart");
    await type(input, "新規タブ");
    await composition(input, "compositionend"); // composed text settles
    await keydown(input, "Enter");
    assert.equal(commits, 1, "the completed composition commits once");
    assert.deepEqual(committed, ["新規タブ"]);
  });

  it("finalizes exactly once when Enter is followed by a blur", async () => {
    let commits = 0;
    const editChanges = [];
    const c = await render(
      h(Controlled, {
        initialEditing: true,
        value: "Tab",
        onCommit: () => (commits += 1),
        onEditingChange: (v) => editChanges.push(v),
      }),
    );
    const input = editInput(c);
    await type(input, "Renamed");
    // Enter commits and ends the session; the browser's trailing blur must be a no-op.
    // Both are dispatched before React re-renders so the input is still mounted for blur.
    await act(async () => {
      input.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      input.dispatchEvent(new window.Event("focusout", { bubbles: true }));
    });
    assert.equal(commits, 1, "Enter commits once; the trailing blur does not duplicate it");
    assert.deepEqual(editChanges, [false], "onEditingChange(false) fires exactly once");
  });

  it("does not commit a canceled draft when Escape is followed by a blur", async () => {
    let commits = 0;
    let cancels = 0;
    const c = await render(
      h(EditableText, {
        value: "Tab",
        editing: true, // controlled-open so the input stays mounted across both events
        onCommit: () => (commits += 1),
        onCancel: () => (cancels += 1),
      }),
    );
    const input = editInput(c);
    await type(input, "Renamed");
    await keydown(input, "Escape");
    assert.equal(cancels, 1, "Escape cancels the session");
    await blur(input); // the trailing blur lands after the cancel
    assert.equal(commits, 0, "blur after Escape must not commit the canceled draft");
    assert.equal(cancels, 1, "and must not cancel a second time");
  });

  it("defers a blur that lands mid-composition and finalizes on compositionend", async () => {
    let commits = 0;
    const committed = [];
    const c = await render(
      h(EditableText, { value: "Tab", editing: true, onCommit: (v) => (commits += 1, committed.push(v)) }),
    );
    const input = editInput(c);
    await composition(input, "compositionstart");
    await type(input, "部分"); // in-flight composed text
    await blur(input); // blur arrives while still composing
    assert.equal(commits, 0, "blur mid-composition must not commit a partial IME draft");
    assert.ok(editInput(c), "the session stays live while composing");
    await composition(input, "compositionend"); // composition settles → deferred blur finalizes
    assert.equal(commits, 1, "the deferred blur commits exactly once when composition ends");
    assert.deepEqual(committed, ["部分"]);
  });

  it("commits the final composed text (not the stale draft) when the deferred blur finalizes", async () => {
    let commits = 0;
    const committed = [];
    const c = await render(
      h(EditableText, { value: "Tab", editing: true, onCommit: (v) => (commits += 1, committed.push(v)) }),
    );
    const input = editInput(c);
    await composition(input, "compositionstart");
    await type(input, "ぶ"); // a pre-final candidate syncs into draft
    await blur(input); // blur arrives mid-composition → deferred, draft still "ぶ"
    // The IME settles the FINAL text into the field, but the trailing `input` event
    // that would sync React's draft has not fired yet (Chrome fires it after
    // compositionend). The deferred blur must read this DOM value, not the draft.
    await setDomValue(input, "部分タブ");
    await composition(input, "compositionend");
    assert.equal(commits, 1, "the deferred blur commits exactly once");
    assert.deepEqual(committed, ["部分タブ"], "it commits the final composed text, not the pre-final draft");
  });

  it("keeps the session live when validation refuses, then commits a valid value", async () => {
    let commits = 0;
    const committed = [];
    const validate = (v) => v.trim().length >= 3;
    const c = await render(
      h(EditableText, {
        value: "Tab",
        editing: true,
        validate,
        onCommit: (v) => (commits += 1, committed.push(v)),
      }),
    );
    await type(editInput(c), "ab"); // too short
    await keydown(editInput(c), "Enter");
    assert.equal(commits, 0, "an invalid value does not commit");
    const stillEditing = editInput(c);
    assert.ok(stillEditing, "the session stays live after a refused commit");
    assert.equal(stillEditing.getAttribute("aria-invalid"), "true", "the invalid draft is flagged");
    await type(editInput(c), "abcd"); // now valid
    await keydown(editInput(c), "Enter");
    assert.equal(commits, 1, "a refusal does not poison the session — the valid value commits");
    assert.deepEqual(committed, ["abcd"]);
  });

  it("does not fire onCommit for an unchanged value but still ends the session", async () => {
    let commits = 0;
    const c = await render(h(EditableText, { value: "Tab", onCommit: () => (commits += 1) }));
    await keydown(readView(c), "Enter");
    await keydown(editInput(c), "Enter"); // commit the untouched draft
    assert.equal(commits, 0, "an unchanged value does not fire onCommit");
    assert.equal(editInput(c), null, "but the edit session still ends");
    assert.ok(readView(c), "and the read view returns");
  });

  it("does not fire onCommit for an emptied value but still ends the session", async () => {
    let commits = 0;
    const c = await render(h(EditableText, { value: "Tab", onCommit: () => (commits += 1) }));
    await keydown(readView(c), "Enter");
    await type(editInput(c), "");
    await keydown(editInput(c), "Enter");
    assert.equal(commits, 0, "an empty trimmed value does not fire onCommit");
    assert.equal(editInput(c), null, "but the edit session still ends");
  });

  it("cancels (never commits) on blur when commitOnBlur is false", async () => {
    let commits = 0;
    let cancels = 0;
    const c = await render(
      h(EditableText, {
        value: "Tab",
        editing: true,
        commitOnBlur: false,
        onCommit: () => (commits += 1),
        onCancel: () => (cancels += 1),
      }),
    );
    const input = editInput(c);
    await type(input, "Renamed");
    await blur(input);
    assert.equal(commits, 0, "commitOnBlur=false must not commit on blur");
    assert.equal(cancels, 1, "it cancels the session instead");
  });

  it("lets a subsequent editing session commit normally after a prior finalize", async () => {
    let commits = 0;
    const committed = [];
    const c = await render(
      h(EditableText, { value: "Tab", onCommit: (v) => (commits += 1, committed.push(v)) }),
    );
    // Session 1
    await keydown(readView(c), "Enter");
    await type(editInput(c), "First");
    await keydown(editInput(c), "Enter");
    assert.equal(commits, 1, "the first session commits");
    // Session 2 — the per-session finalize guard must reset
    await keydown(readView(c), "Enter");
    await type(editInput(c), "Second");
    await keydown(editInput(c), "Enter");
    assert.equal(commits, 2, "the next session commits too");
    assert.deepEqual(committed, ["First", "Second"]);
  });
});
