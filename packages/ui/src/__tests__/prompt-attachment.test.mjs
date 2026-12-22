// Behavioural tests for PromptInput's numbered / toned / openable attachments
// (packages/ui/src/ai.tsx). Same harness as confirm-chip.test.mjs: compile with
// esbuild (packages external → one shared React), drive with react-dom/client inside
// happy-dom under node --test. The stdin entry re-exports ONLY PromptInput so the
// Markdown engine is tree-shaken out.
//
//  r1  plain attachments keep the pre-change structure (span chip, no button body)
//  r2  number → .pl-prompt__chip-num is the chip's first child
//  r3  tone warning + status → modifier class, dot, visible status text
//  r4  onOpenAttachment → button.pl-prompt__chip-open named by label ?? name; click opens
//  r5  inert → no open button, ✕ still a focusable button
//  r6  Delete / Backspace on a chip control removes it; aria-keyshortcuts, not in the name
//  r7  focus after removal: next ✕ → previous ✕ → textarea
//  r8  new CSS is token-only; badge uses accent / fg-on-accent
//  r9  the "Numbered attachments" story ships

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));
const srcDir = resolve(__dirname, "..");

const window = new Window({ url: "https://ds.test/" });
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
globalThis.HTMLElement = window.HTMLElement;
globalThis.Node = window.Node;
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/prompt-attachment.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  stdin: { contents: `export { PromptInput } from "./ai";`, resolveDir: srcDir, loader: "ts" },
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act, useState } = await import("react");
const { createRoot } = await import("react-dom/client");
const { PromptInput } = await import(outfile);
const h = React.createElement;

let mounts = [];
async function mount(ui) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));
  mounts.push(root);
  return container;
}
async function click(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
}
async function press(el, key) {
  await act(async () => el.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
}
beforeEach(() => {
  mounts = [];
});
afterEach(async () => {
  for (const root of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

const noop = () => {};
const props = (over = {}) => ({ value: "", onChange: noop, onSubmit: noop, ...over });
const chips = (c) => [...c.querySelectorAll(".pl-prompt__chip")];

/** A host that actually removes chips from state, as a real composer does. */
function Host({ initial, onOpen, onRemoved }) {
  const [list, setList] = useState(initial);
  return h(PromptInput, props({
    attachments: list,
    onOpenAttachment: onOpen,
    onRemoveAttachment: (id) => {
      onRemoved?.(id);
      setList((l) => l.filter((x) => x.id !== id));
    },
  }));
}

const picks = () => [
  { id: "p1", number: 1, name: "Button", meta: "Hero.tsx:42", label: "Pick 1, Button, Hero.tsx line 42. Opens in Code." },
  { id: "p2", number: 2, name: "Heading", meta: "Hero.tsx:~9", tone: "info", status: "approx" },
  { id: "p3", number: 3, name: "div", tone: "warning", status: "source unknown", inert: true },
];

describe("r1 — plain attachments keep today's markup", () => {
  it("renders span.pl-prompt__chip with icon, name, size — no button body, no new parts", async () => {
    const c = await mount(h(PromptInput, props({
      attachments: [
        { id: "a", name: "spec.pdf", kind: "file", size: "84 KB" },
        { id: "b", name: "shot.png", kind: "image", thumbnail: "data:image/png;base64,AA==" },
      ],
    })));
    const [a, b] = chips(c);
    assert.equal(a.tagName, "SPAN");
    assert.equal(a.className, "pl-prompt__chip");
    assert.equal(a.getAttribute("title"), "spec.pdf");
    assert.equal(a.getAttribute("role"), null);
    assert.deepEqual([...a.children].map((e) => e.className), ["pl-prompt__chip-icon", "pl-prompt__chip-name", "pl-prompt__chip-size"]);
    assert.deepEqual([...b.children].map((e) => e.className), ["pl-prompt__chip-thumb", "pl-prompt__chip-name"]);
    assert.equal(c.querySelector(".pl-prompt__chip button"), null, "no button inside a read-only chip");
    for (const cls of ["num", "meta", "dot", "open"]) assert.equal(c.querySelector(`.pl-prompt__chip-${cls}`), null);
  });

  it("with onRemoveAttachment the only chip button is the ✕ (same name as before)", async () => {
    const c = await mount(h(PromptInput, props({ attachments: [{ id: "a", name: "spec.pdf" }], onRemoveAttachment: noop })));
    const btns = [...chips(c)[0].querySelectorAll("button")];
    assert.equal(btns.length, 1);
    assert.equal(btns[0].className, "pl-iconbtn pl-prompt__chip-remove");
    assert.equal(btns[0].getAttribute("aria-label"), "Remove spec.pdf");
  });
});

describe("r2 — number badge", () => {
  it("renders .pl-prompt__chip-num with the number as the chip's first child", async () => {
    const c = await mount(h(PromptInput, props({ attachments: [{ id: "a", number: 2, name: "Heading" }] })));
    const first = chips(c)[0].firstElementChild;
    assert.ok(first.classList.contains("pl-prompt__chip-num"));
    assert.equal(first.textContent, "2");
  });
});

describe("r3 — tone + status", () => {
  it("warning adds the modifier, a dot and the visible status text", async () => {
    const c = await mount(h(PromptInput, props({ attachments: [{ id: "a", number: 3, name: "div", tone: "warning", status: "source unknown" }] })));
    const chip = chips(c)[0];
    assert.ok(chip.classList.contains("pl-prompt__chip--warning"));
    const dot = chip.querySelector(".pl-prompt__chip-dot");
    assert.ok(dot, "a dot renders");
    assert.equal(dot.getAttribute("aria-hidden"), "true");
    assert.match(chip.textContent, /source unknown/);
    assert.equal(chip.querySelector(".pl-prompt__chip-meta").textContent, "source unknown");
  });

  it("status and meta are separated by an aria-hidden ' · '", async () => {
    const c = await mount(h(PromptInput, props({ attachments: [{ id: "a", name: "Heading", meta: "Hero.tsx:~9", tone: "info", status: "approx" }] })));
    const meta = c.querySelector(".pl-prompt__chip-meta");
    assert.equal(meta.textContent, "approx · Hero.tsx:~9");
    assert.equal(meta.querySelector('[aria-hidden="true"]').textContent, " · ");
    assert.ok(chips(c)[0].classList.contains("pl-prompt__chip--info"));
  });
});

describe("r4 — openable chips", () => {
  it("renders button.pl-prompt__chip-open named by label, and clicking opens with the id", async () => {
    const opened = [];
    const c = await mount(h(PromptInput, props({ attachments: picks(), onOpenAttachment: (id) => opened.push(id) })));
    const open = chips(c)[0].querySelector("button.pl-prompt__chip-open");
    assert.ok(open);
    assert.equal(open.getAttribute("type"), "button");
    assert.equal(open.getAttribute("aria-label"), "Pick 1, Button, Hero.tsx line 42. Opens in Code.");
    assert.ok(open.querySelector(".pl-prompt__chip-num") && open.querySelector(".pl-prompt__chip-name") && open.querySelector(".pl-prompt__chip-meta"));
    await click(open);
    assert.deepEqual(opened, ["p1"]);
  });

  it("falls back to the name when no label is given; ✕ is a sibling, never nested", async () => {
    const c = await mount(h(PromptInput, props({ attachments: picks(), onOpenAttachment: noop, onRemoveAttachment: noop })));
    const chip = chips(c)[1];
    const open = chip.querySelector(".pl-prompt__chip-open");
    assert.equal(open.getAttribute("aria-label"), "Heading");
    assert.equal(open.querySelector("button"), null);
    assert.equal(chip.querySelector(".pl-prompt__chip-remove").parentElement, chip);
  });
});

describe("r5 — inert attachments", () => {
  it("renders no open button, and its ✕ stays a focusable button", async () => {
    const c = await mount(h(PromptInput, props({ attachments: picks(), onOpenAttachment: noop, onRemoveAttachment: noop })));
    const chip = chips(c)[2];
    assert.equal(chip.querySelector(".pl-prompt__chip-open"), null);
    const x = chip.querySelector(".pl-prompt__chip-remove");
    assert.equal(x.tagName, "BUTTON");
    assert.equal(x.disabled, false);
    x.focus();
    assert.equal(document.activeElement, x);
  });
});

describe("r6 — keyboard removal", () => {
  for (const key of ["Delete", "Backspace"]) {
    it(`${key} on the open button and on the ✕ calls onRemoveAttachment with the id`, async () => {
      const removed = [];
      const c = await mount(h(PromptInput, props({ attachments: picks(), onOpenAttachment: noop, onRemoveAttachment: (id) => removed.push(id) })));
      await press(chips(c)[0].querySelector(".pl-prompt__chip-open"), key);
      await press(chips(c)[2].querySelector(".pl-prompt__chip-remove"), key);
      assert.deepEqual(removed, ["p1", "p3"]);
    });
  }

  it("controls advertise aria-keyshortcuts; the accessible name has no 'Delete'", async () => {
    const c = await mount(h(PromptInput, props({ attachments: picks(), onOpenAttachment: noop, onRemoveAttachment: noop })));
    const controls = c.querySelectorAll(".pl-prompt__chip-open, .pl-prompt__chip-remove");
    assert.equal(controls.length, 5);
    for (const el of controls) {
      assert.equal(el.getAttribute("aria-keyshortcuts"), "Delete Backspace");
      assert.doesNotMatch(el.getAttribute("aria-label"), /Delete|Backspace/);
    }
  });

  it("without onRemoveAttachment, keys do nothing and no shortcut is advertised", async () => {
    const opened = [];
    const c = await mount(h(PromptInput, props({ attachments: picks(), onOpenAttachment: (id) => opened.push(id) })));
    const open = c.querySelector(".pl-prompt__chip-open");
    assert.equal(open.getAttribute("aria-keyshortcuts"), null);
    await press(open, "Delete");
    assert.equal(chips(c).length, 3);
  });
});

describe("r7 — focus after removal", () => {
  it("moves focus to the next chip's ✕", async () => {
    const c = await mount(h(Host, { initial: picks(), onOpen: noop }));
    const open = chips(c)[0].querySelector(".pl-prompt__chip-open");
    open.focus();
    await press(open, "Delete");
    assert.equal(chips(c).length, 2);
    const nextX = chips(c)[0].querySelector(".pl-prompt__chip-remove");
    assert.equal(nextX.getAttribute("aria-label"), "Remove Heading");
    assert.equal(document.activeElement, nextX);
  });

  it("moves focus to the previous chip's ✕ when the last chip is removed (✕ click)", async () => {
    const c = await mount(h(Host, { initial: picks() }));
    const lastX = chips(c)[2].querySelector(".pl-prompt__chip-remove");
    lastX.focus();
    await click(lastX);
    assert.equal(chips(c).length, 2);
    assert.equal(document.activeElement, chips(c)[1].querySelector(".pl-prompt__chip-remove"));
    assert.equal(document.activeElement.getAttribute("aria-label"), "Remove Heading");
  });

  it("moves focus to the textarea when no chips remain", async () => {
    const c = await mount(h(Host, { initial: [{ id: "only", name: "spec.pdf" }] }));
    const x = c.querySelector(".pl-prompt__chip-remove");
    x.focus();
    await press(x, "Backspace");
    assert.equal(chips(c).length, 0);
    assert.equal(document.activeElement, c.querySelector("textarea.pl-prompt__field"));
    assert.notEqual(document.activeElement, document.body);
  });

  it("leaves focus alone when the host declines the removal", async () => {
    const c = await mount(h(PromptInput, props({ attachments: picks(), onRemoveAttachment: noop })));
    const x = chips(c)[0].querySelector(".pl-prompt__chip-remove");
    x.focus();
    await click(x);
    assert.equal(document.activeElement, x);
  });
});

describe("r8 — CSS is token-only", () => {
  const css = readFileSync(resolve(srcDir, "../../ui-css/styles/ai.css"), "utf8");
  const rule = (sel) => {
    const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = css.match(new RegExp(`(^|\\n)${esc}\\s*\\{([^}]*)\\}`));
    assert.ok(m, `${sel} rule exists`);
    return m[2];
  };
  it("new classes use no hex/rgb/hsl literals", () => {
    for (const sel of [
      ".pl-prompt__chip-num", ".pl-prompt__chip-meta", ".pl-prompt__chip-dot",
      ".pl-prompt__chip--info", ".pl-prompt__chip--warning", ".pl-prompt__chip-open",
      ".pl-prompt__chip-open:focus-visible",
    ]) {
      assert.doesNotMatch(rule(sel), /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i, sel);
    }
  });
  it("badge uses accent fill + fg-on-accent text; meta uses fg-muted", () => {
    const num = rule(".pl-prompt__chip-num");
    assert.match(num, /background:\s*var\(--pl-color-accent\)/);
    assert.match(num, /color:\s*var\(--pl-color-fg-on-accent\)/);
    assert.match(num, /border-radius:\s*var\(--pl-radius\)/);
    assert.match(rule(".pl-prompt__chip-meta"), /color:\s*var\(--pl-color-fg-muted\)/);
    assert.match(rule(".pl-prompt__chip--info"), /--pl-color-status-info/);
    assert.match(rule(".pl-prompt__chip--warning"), /--pl-color-status-warning/);
  });
});

describe("r9 — story", () => {
  it('AI.stories.tsx ships "Numbered attachments" with the three chip states', () => {
    const src = readFileSync(resolve(srcDir, "AI.stories.tsx"), "utf8");
    assert.match(src, /export const NumberedAttachments/);
    assert.match(src, /name: "Numbered attachments"/);
    assert.match(src, /meta: "Hero\.tsx:42"/);
    assert.match(src, /tone: "info", status: "approx"/);
    assert.match(src, /tone: "warning", status: "source unknown", inert: true/);
    assert.match(src, /onOpenAttachment=/);
  });
});
