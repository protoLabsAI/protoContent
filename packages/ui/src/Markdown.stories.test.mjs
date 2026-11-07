// Story-render test for Markdown.stories > BlockquoteCopy. Pins that the story
// demonstrates the DS blockquote copy button on the REAL <Markdown> across its three
// cases: the default multi-paragraph quote (one button, copies plain text — no `>`,
// no formatting), the nested quote (only the outermost quote gets a button), and the
// `controls={{ blockquote: false }}` opt-out (no button at all).
//
// Same harness shape as foundations.stories.test.mjs / stories-523.test.mjs (compile
// the .stories.tsx with esbuild, packages external — same react instance as the test,
// then drive it with react-dom/client inside happy-dom under node --test) plus the
// markdown-blockquote.test.mjs DOM extras: a clipboard spy (what the copy button
// calls) and an IntersectionObserver stub (streamdown lazy-reveals blocks). A tiny
// esbuild plugin stubs the story's `katex/dist/katex.min.css` import so node never
// tries to load CSS.

import { describe, it, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── DOM globals (must exist before react-dom/client + the stories load) ────────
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
// streamdown lazy-reveals some blocks via IntersectionObserver; happy-dom has none.
globalThis.IntersectionObserver ||= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
};

// Capture every argument passed to `navigator.clipboard.writeText` (what the copy
// button calls); reset per test.
let clipboardWrites = [];
Object.defineProperty(window.navigator, "clipboard", {
  value: { writeText: async (text) => void clipboardWrites.push(text) },
  configurable: true,
});

// ── Compile the stories (bundle only our own src; packages stay external) ──────
// A tiny plugin stubs every `*.css` import (the story pulls katex's stylesheet) to an
// empty module so node never attempts to load CSS from the bundle.
const cssStub = {
  name: "css-stub",
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /\.css$/ }, (args) => ({ path: args.path, namespace: "css-stub" }));
    pluginBuild.onLoad({ filter: /.*/, namespace: "css-stub" }, () => ({ loader: "js", contents: "" }));
  },
};

const outfile = resolve(__dirname, "../node_modules/.cache/pl-ui-tests/markdown.stories.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
await build({
  entryPoints: [resolve(__dirname, "Markdown.stories.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
  plugins: [cssStub],
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { BlockquoteCopy } = await import(outfile);

// ── Harness ────────────────────────────────────────────────────────────────────
let root;
let container;

before(async () => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => root.render(BlockquoteCopy.render()));
  await act(async () => {}); // flush effects / lazy bodies
});

after(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
});

beforeEach(() => {
  clipboardWrites = [];
});

afterEach(() => {});

const quoteButtons = (el) => [...el.querySelectorAll('button[aria-label="Copy quote"]')];

async function click(el) {
  await act(async () => {
    el.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
  });
  await act(async () => {}); // flush the async copy handler
}

describe("Markdown.stories > BlockquoteCopy", () => {
  it("renders the three-case grid: three <Markdown> instances", () => {
    const instances = container.querySelectorAll(".pl-markdown");
    assert.equal(instances.length, 3, "default, nested and opt-out cases each render a <Markdown>");
  });

  it("the default case shows exactly one quote copy button over a formatted multi-paragraph quote", () => {
    const first = container.querySelectorAll(".pl-markdown")[0];
    assert.equal(quoteButtons(first).length, 1, "the default quote gets one copy button");
    const quote = first.querySelector('[data-streamdown="blockquote"]');
    assert.ok(quote, "the quote renders with streamdown's blockquote hook");
    // The quote carries the bold / italic / link the story documents (streamdown
    // renders strong as a data-streamdown="strong" span and normalises the href).
    assert.ok(quote.querySelector('[data-streamdown="strong"]'), "renders the **bold** run");
    assert.ok(quote.querySelector("em"), "renders the *italic* run");
    assert.ok(quote.querySelector('a[href^="https://example.com"]'), "renders the link");
  });

  it("the default button copies plain text — no `>`, no formatting, paragraphs blank-line-joined", async () => {
    const first = container.querySelectorAll(".pl-markdown")[0];
    await click(quoteButtons(first)[0]);
    assert.equal(clipboardWrites.length, 1, "one clipboard write");
    const copied = clipboardWrites[0];
    assert.ok(!copied.includes(">"), "no quote markers in the copied text");
    assert.ok(!copied.includes("**"), "bold markers stripped");
    assert.ok(!copied.includes("]("), "markdown link syntax stripped");
    assert.ok(!copied.includes("https://"), "the link flattens to its label, not its href");
    assert.match(copied, /plain text/, "keeps the bold run's text");
    assert.match(copied, /second paragraph/, "keeps the second paragraph");
    assert.ok(copied.includes("\n\n"), "the two paragraphs are blank-line separated");
  });

  it("the nested case renders a button on the outermost quote only", () => {
    const second = container.querySelectorAll(".pl-markdown")[1];
    const quotes = second.querySelectorAll('[data-streamdown="blockquote"]');
    assert.equal(quotes.length, 2, "an outer and an inner quote render");
    assert.equal(quoteButtons(second).length, 1, "only the outer quote gets a button");
  });

  it("the controls={{ blockquote: false }} case renders no button", () => {
    const third = container.querySelectorAll(".pl-markdown")[2];
    assert.ok(third.querySelector('[data-streamdown="blockquote"]'), "the quote still renders");
    assert.equal(quoteButtons(third).length, 0, "opting out drops the copy button");
  });
});
