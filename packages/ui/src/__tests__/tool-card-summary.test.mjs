// Behavioural tests for ToolCardSummary (packages/ui/src/tool-card.tsx).
// Same harness as confirm-chip.test.mjs: compile the component with esbuild (packages
// external → one shared React instance), drive it with react-dom/client inside
// happy-dom under node --test. A `stdin` entry re-exports ONLY ToolCardSummary.
//
// What these pin: a folded chip with a failure colours ONLY the "· N failed" suffix
// red (a nested .pl-toolcard-summary__failed span), not the whole count — while the
// text span's textContent and the button's accessible name stay "17 tools · 1 failed".
//  r1  error + failedCount → textContent exact, exactly one __failed child "· 1 failed"
//  r2  no failedCount / failedCount=0 → "6 tools", no __failed element
//  r3  button text unchanged; no aria-label on the text span or the button
//  r4  error variant keeps the error StatusGlyph + the --error root class
//  r5  tool-card.css: old whole-text rule gone, __failed uses --pl-color-status-error, token-only
//  r6  dist/plugin-kit.css carries the new rule and not the old one
//  r7  this file is registered in the ui package test script

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));
const srcDir = resolve(__dirname, "..");

// ── DOM globals (must exist before react-dom/client + the component load) ──────
const window = new Window({ url: "https://ds.test/" });
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
globalThis.HTMLElement = window.HTMLElement;
globalThis.Node = window.Node;
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/tool-card-summary.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  stdin: {
    contents: `export { ToolCardSummary } from "./tool-card";`,
    resolveDir: srcDir,
    loader: "ts",
  },
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { ToolCardSummary } = await import(outfile);

const h = React.createElement;

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

async function mount(ui) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));
  mounts.push({ root });
  return { container };
}

async function click(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
}

const rootEl = (c) => c.querySelector(".pl-toolcard-summary");
const head = (c) => c.querySelector("button.pl-toolcard-summary__head");
const textEl = (c) => c.querySelector(".pl-toolcard-summary__text");
const failedEls = (c) => c.querySelectorAll(".pl-toolcard-summary__failed");

const failing = (over = {}) =>
  h(ToolCardSummary, { count: 17, label: "tools", status: "error", failedCount: 1, ...over }, h("i", { className: "folded" }, "cards"));

beforeEach(() => {
  mounts = [];
});
afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

// ── r1 ────────────────────────────────────────────────────────────────────────
describe("r1 — only the failed suffix is wrapped", () => {
  it('textContent is exactly "17 tools · 1 failed" with one __failed child "· 1 failed"', async () => {
    const { container } = await mount(failing());
    const text = textEl(container);
    assert.equal(text.textContent, "17 tools · 1 failed");
    const failed = failedEls(container);
    assert.equal(failed.length, 1, "exactly one failed span");
    assert.equal(failed[0].textContent, "· 1 failed");
    assert.equal(failed[0].parentElement, text, "the failed span is a child of __text (ellipsis still applies)");
    assert.equal(text.children.length, 1, "the count is plain text, not wrapped in an element");
  });

  it("reflects larger failure counts and a custom label", async () => {
    const { container } = await mount(failing({ count: 3, label: "calls", failedCount: 2 }));
    assert.equal(textEl(container).textContent, "3 calls · 2 failed");
    assert.equal(failedEls(container)[0].textContent, "· 2 failed");
  });
});

// ── r2 ────────────────────────────────────────────────────────────────────────
describe("r2 — no failures, no failed span", () => {
  it('renders "6 tools" with no __failed element when failedCount is omitted', async () => {
    const { container } = await mount(h(ToolCardSummary, { count: 6, status: "done" }, "cards"));
    assert.equal(textEl(container).textContent, "6 tools");
    assert.equal(failedEls(container).length, 0);
    assert.equal(textEl(container).children.length, 0);
  });

  it('renders "6 tools" with no __failed element when failedCount is 0', async () => {
    const { container } = await mount(h(ToolCardSummary, { count: 6, status: "done", failedCount: 0 }, "cards"));
    assert.equal(textEl(container).textContent, "6 tools");
    assert.equal(failedEls(container).length, 0);
  });
});

// ── r3 ────────────────────────────────────────────────────────────────────────
describe("r3 — accessible name unchanged", () => {
  it("the button text contains the full label and nothing carries an aria-label override", async () => {
    const { container } = await mount(failing());
    const btn = head(container);
    assert.ok(btn.textContent.includes("17 tools · 1 failed"), "button text keeps the full label");
    assert.equal(btn.hasAttribute("aria-label"), false, "no aria-label on the button");
    assert.equal(textEl(container).hasAttribute("aria-label"), false, "no aria-label on the text span");
    assert.equal(failedEls(container)[0].hasAttribute("aria-label"), false, "no aria-label on the failed span");
    assert.equal(failedEls(container)[0].hasAttribute("aria-hidden"), false, "the suffix is not hidden from AT");
  });
});

// ── r4 ────────────────────────────────────────────────────────────────────────
describe("r4 — error variant glyph + class, disclosure intact", () => {
  it("keeps the --error root class and the error StatusGlyph", async () => {
    const { container } = await mount(failing());
    assert.ok(rootEl(container).classList.contains("pl-toolcard-summary--error"));
    const glyph = head(container).querySelector(".pl-toolcard__status");
    assert.ok(glyph.classList.contains("pl-toolcard__status--error"), "error glyph renders");
    assert.equal(glyph.getAttribute("aria-label"), "error");
  });

  it("a done chip keeps the done glyph and --done class", async () => {
    const { container } = await mount(h(ToolCardSummary, { count: 6 }, "cards"));
    assert.ok(rootEl(container).classList.contains("pl-toolcard-summary--done"));
    assert.ok(head(container).querySelector(".pl-toolcard__status--done"));
  });

  it("still starts collapsed and expands to reveal the folded cards", async () => {
    const { container } = await mount(failing());
    assert.equal(head(container).getAttribute("aria-expanded"), "false");
    assert.equal(container.querySelector(".folded"), null);
    await click(head(container));
    assert.equal(head(container).getAttribute("aria-expanded"), "true");
    assert.ok(container.querySelector(".pl-toolcard-summary__body .folded"));
    assert.equal(textEl(container).textContent, "17 tools · 1 failed", "label is stable across expand");
  });
});

// ── r5 / r6 ───────────────────────────────────────────────────────────────────
const OLD_SELECTOR = ".pl-toolcard-summary--error .pl-toolcard-summary__text";
const failedRule = (css) => css.match(/\.pl-toolcard-summary__failed\s*\{([^}]*)\}/);

describe("r5 — tool-card.css colours only the suffix, tokens only", () => {
  const css = readFileSync(resolve(srcDir, "../../ui-css/styles/tool-card.css"), "utf8");

  it("drops the whole-text error rule", () => {
    assert.ok(!css.includes(OLD_SELECTOR), "the old selector is gone");
  });

  it(".pl-toolcard-summary__failed uses --pl-color-status-error and no literal colour", () => {
    const rule = failedRule(css);
    assert.ok(rule, "a .pl-toolcard-summary__failed rule exists");
    assert.match(rule[1], /color:\s*var\(--pl-color-status-error\)/);
    assert.doesNotMatch(rule[1], /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\(/, "no literal colours");
  });

  it("__text itself sets no colour (inherits the head's muted / hover colour) and still truncates", () => {
    const text = css.match(/\.pl-toolcard-summary__text\s*\{([^}]*)\}/);
    assert.ok(text, "the __text rule exists");
    assert.doesNotMatch(text[1], /(^|[;\s])color\s*:/, "__text does not set color");
    assert.match(text[1], /text-overflow:\s*ellipsis/);
    assert.match(text[1], /white-space:\s*nowrap/);
    assert.match(text[1], /overflow:\s*hidden/);
  });
});

describe("r6 — plugin-kit.css is regenerated", () => {
  const kit = readFileSync(resolve(srcDir, "../dist/plugin-kit.css"), "utf8");
  it("carries the new rule and not the old one", () => {
    assert.ok(!kit.includes(OLD_SELECTOR), "the old selector is gone from the bundle");
    const rule = failedRule(kit);
    assert.ok(rule, "the bundle has .pl-toolcard-summary__failed");
    assert.match(rule[1], /color:\s*var\(--pl-color-status-error\)/);
  });
});

// ── r7 ────────────────────────────────────────────────────────────────────────
describe("r7 — registration", () => {
  it("is registered in the ui package test script", () => {
    const pkg = readFileSync(resolve(srcDir, "../package.json"), "utf8");
    assert.match(pkg, /__tests__\/tool-card-summary\.test\.mjs/, "the test script runs this file");
  });
});
