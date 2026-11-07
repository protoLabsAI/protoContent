// Behavioral tests for the markdown kit's blockquote renderer (MarkdownBlockquote) —
// the component <Markdown> wires into streamdown via `components={{ blockquote }}`.
// These drive the *whole* <Markdown> (not the renderer in isolation) so the hast
// `node` plumbing, the streamdown pipeline and the DS wiring are all exercised: the
// package ships raw .tsx, so the test compiles src/markdown.tsx with esbuild (packages
// external — same react instance as the test) and renders it with react-dom/client
// inside a happy-dom document, under the existing node --test runner.
//
// The build wraps streamdown's <Streamdown> with a spy (an esbuild plugin aliasing the
// "streamdown" import to a logging shim) so a test can assert the exact `controls`
// object handed down — proving the DS-only `blockquote` key is stripped before it
// reaches the peer dep. Covers: the default quote copy button (reusing streamdown's
// CodeBlockCopyButton + its data hook), the copied plain text (formatting dropped,
// paragraphs blank-line-joined), outermost-only button on nested quotes, the
// `controls` opt-out matrix, the code-fence copy-button regression, and a consumer
// `components.blockquote` override.

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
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

// ── Compile <Markdown> (bundle only our own src; peer deps stay external) ──────
// A spy plugin aliases the "streamdown" import to a shim that wraps <Streamdown>,
// logging the `controls` it receives to a global, and re-exports everything else.
const controlsLog = [];
globalThis.__sdControlsLog = controlsLog;
const spyPlugin = {
  name: "streamdown-controls-spy",
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /^streamdown$/ }, (args) => {
      if (args.namespace === "sd-spy") return null; // the shim's own import → external bare
      return { path: "streamdown", namespace: "sd-spy" };
    });
    pluginBuild.onLoad({ filter: /.*/, namespace: "sd-spy" }, () => ({
      loader: "js",
      resolveDir: __dirname,
      contents: `
        export { defaultRehypePlugins, defaultRemarkPlugins, CodeBlockCopyButton } from "streamdown";
        import { Streamdown as __Real } from "streamdown";
        import { createElement as __h } from "react";
        export function Streamdown(props) {
          globalThis.__sdControlsLog.push(props.controls);
          return __h(__Real, props);
        }
      `,
    }));
  },
};

const outfile = resolve(__dirname, "../node_modules/.cache/pl-ui-tests/markdown-blockquote.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
await build({
  entryPoints: [resolve(__dirname, "markdown.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
  plugins: [spyPlugin],
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Markdown } = await import(outfile);

const h = React.createElement;

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

async function render(ui) {
  const container = document.createElement("div");
  container.className = "pl-markdown"; // where <Markdown> really lives
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));
  await act(async () => {}); // flush effects / lazy bodies
  mounts.push({ root, container });
  return container;
}

const renderMd = (children, props = {}) => render(h(Markdown, { ...props, children }));

async function click(el) {
  await act(async () => {
    el.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
  });
  await act(async () => {}); // flush the async copy handler
}

const quoteButtons = (c) => [...c.querySelectorAll('button[aria-label="Copy quote"]')];

beforeEach(() => {
  mounts = [];
  clipboardWrites = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

// ── Tests ──────────────────────────────────────────────────────────────────────
describe("MarkdownBlockquote — default copy button", () => {
  it("renders one quote copy button carrying streamdown's copy-button hook", async () => {
    const c = await renderMd("> a");
    const bq = c.querySelector('[data-streamdown="blockquote"]');
    assert.ok(bq, "blockquote with the data-streamdown hook the CSS matches");
    const buttons = quoteButtons(c);
    assert.equal(buttons.length, 1, "exactly one quote copy button");
    assert.equal(buttons[0].getAttribute("aria-label"), "Copy quote");
    assert.equal(buttons[0].getAttribute("data-streamdown"), "code-block-copy-button");
    // The button lives in the DS actions wrapper.
    assert.ok(buttons[0].closest(".pl-md-quote-actions"), "button wrapped in .pl-md-quote-actions");
  });

  it("copies the quote as plain text — formatting dropped, paragraphs blank-line-joined", async () => {
    const c = await renderMd("> Para **one** with [link](https://x.y)\n>\n> Para *two*");
    await click(quoteButtons(c)[0]);
    assert.deepEqual(clipboardWrites, ["Para one with link\n\nPara two"]);
  });
});

describe("MarkdownBlockquote — nested quotes", () => {
  it("renders the button on the outermost quote only, and copies the nested text too", async () => {
    const c = await renderMd("> outer\n> > inner");
    const buttons = quoteButtons(c);
    assert.equal(buttons.length, 1, "only the outer quote gets a button");
    await click(buttons[0]);
    assert.equal(clipboardWrites.length, 1);
    const copied = clipboardWrites[0];
    assert.match(copied, /outer/);
    assert.match(copied, /inner/);
    assert.ok(copied.includes("\n\n"), "outer and inner separated by a blank line");
    assert.ok(copied.indexOf("outer") < copied.indexOf("inner"), "outer before inner");
  });
});

describe("MarkdownBlockquote — controls opt-out matrix", () => {
  const renders = [
    ["controls={false}", false, 0],
    ["controls={{ blockquote: false }}", { blockquote: false }, 0],
    ["controls={{ blockquote: { copy: false } }}", { blockquote: { copy: false } }, 0],
    ["controls={true}", true, 1],
    ["controls={{}} (no blockquote key)", {}, 1],
  ];
  for (const [label, controls, expected] of renders) {
    it(`${label} → ${expected} quote button(s)`, async () => {
      const c = await renderMd("> hi", { controls });
      assert.equal(quoteButtons(c).length, expected);
    });
  }
});

describe("MarkdownBlockquote — streamdown receives no blockquote key", () => {
  it("strips `blockquote` from controls and still renders a fenced code copy button", async () => {
    controlsLog.length = 0;
    const c = await renderMd("```js\nconst a = 1;\n```\n\n> quoted");
    const passed = controlsLog.at(-1);
    assert.ok(passed && typeof passed === "object", "controls handed to Streamdown is an object");
    assert.ok(!("blockquote" in passed), "no `blockquote` key reaches streamdown");
    // Regression: the code fence still gets streamdown's own copy button (default props).
    const codeCopy = c.querySelector(
      '[data-streamdown="code-block-copy-button"]:not([aria-label="Copy quote"])',
    );
    assert.ok(codeCopy, "fenced code block still renders its copy button");
    // And the quote button is present alongside it.
    assert.equal(quoteButtons(c).length, 1, "the quote still gets its own button");
  });
});

describe("MarkdownBlockquote — consumer override", () => {
  it("lets a consumer `components.blockquote` replace the DS renderer", async () => {
    const CustomQuote = ({ children }) => h("blockquote", { "data-custom-quote": "yes" }, children);
    const c = await renderMd("> replace me", { components: { blockquote: CustomQuote } });
    assert.ok(c.querySelector('[data-custom-quote="yes"]'), "consumer renderer wins");
    assert.equal(quoteButtons(c).length, 0, "no DS quote button when overridden");
  });
});
