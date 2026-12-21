// Empty `align` prop — Fixes protoContent#673 (React half; the CSS modifier
// .pl-empty--start shipped in slice 1, see empty-css.test.mjs). Pins that:
//   - the default / align="center" markup is byte-for-byte what Empty rendered
//     before the prop existed (slotted + bare forms), with no `align` attribute;
//   - align="start" appends .pl-empty--start (after --slotted, before a consumer
//     className) and never leaks `align` to the DOM;
//   - Empty.stories > StartAligned renders the start-aligned variant.
//
// Same harness as stories-523.test.mjs: esbuild-compile the sources (packages
// external — same react instance as the test), drive react-dom/client inside
// happy-dom, under the node --test runner.

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── DOM globals (must exist before react-dom/client + the sources load) ────────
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

function compile(entry, name) {
  const outfile = resolve(__dirname, `../../node_modules/.cache/pl-ui-tests/${name}.bundle.mjs`);
  mkdirSync(dirname(outfile), { recursive: true });
  buildSync({
    entryPoints: [resolve(__dirname, entry)],
    bundle: true,
    packages: "external",
    format: "esm",
    jsx: "automatic",
    outfile,
  });
  return outfile;
}

const primitivesOut = compile("../primitives.tsx", "primitives-empty-align");
const storiesOut = compile("../Empty.stories.tsx", "empty-stories-align");

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Empty } = await import(primitivesOut);
const { StartAligned } = await import(storiesOut);

const h = React.createElement;

let mounts = [];

async function render(element) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(element));
  mounts.push({ root, container });
  return container;
}

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root, container } of mounts) {
    await act(async () => root.unmount());
    container.remove();
  }
});

const SLOTTED_HTML =
  '<div class="pl-empty pl-empty--slotted"><div class="pl-empty__title">T</div><div class="pl-empty__desc">D</div></div>';
const BARE_HTML = '<div class="pl-empty">body</div>';

describe("Empty align — default markup unchanged", () => {
  it("slotted, no align: exact pre-existing outerHTML", async () => {
    const c = await render(h(Empty, { title: "T", description: "D" }));
    assert.equal(c.innerHTML, SLOTTED_HTML);
    assert.equal(c.firstElementChild.hasAttribute("align"), false);
  });

  it('slotted, align="center": identical to the default', async () => {
    const c = await render(h(Empty, { title: "T", description: "D", align: "center" }));
    assert.equal(c.innerHTML, SLOTTED_HTML);
  });

  it("bare children, no align: exact pre-existing outerHTML", async () => {
    const c = await render(h(Empty, null, "body"));
    assert.equal(c.innerHTML, BARE_HTML);
  });

  it('bare children, align="center": identical to the default', async () => {
    const c = await render(h(Empty, { align: "center" }, "body"));
    assert.equal(c.innerHTML, BARE_HTML);
  });

  it("icon stays aria-hidden", async () => {
    const c = await render(h(Empty, { icon: h("svg"), title: "T", align: "start" }));
    assert.equal(c.querySelector(".pl-empty__icon").getAttribute("aria-hidden"), "true");
  });
});

describe('Empty align="start"', () => {
  it("adds pl-empty--start after --slotted, no align attribute", async () => {
    const c = await render(h(Empty, { align: "start", title: "T" }));
    const root = c.firstElementChild;
    assert.equal(root.className, "pl-empty pl-empty--slotted pl-empty--start");
    for (const cls of ["pl-empty", "pl-empty--slotted", "pl-empty--start"]) {
      assert.ok(root.classList.contains(cls), `missing ${cls}`);
    }
    assert.equal(root.hasAttribute("align"), false);
  });

  it("puts a consumer className last", async () => {
    const c = await render(h(Empty, { align: "start", title: "T", className: "x" }));
    assert.equal(c.firstElementChild.className, "pl-empty pl-empty--slotted pl-empty--start x");
  });

  it("bare form gets the modifier without --slotted", async () => {
    const c = await render(h(Empty, { align: "start" }, "body"));
    assert.equal(c.innerHTML, '<div class="pl-empty pl-empty--start">body</div>');
  });
});

describe("Empty.stories > StartAligned", () => {
  it("renders the start-aligned variant in a list column", async () => {
    const c = await render(StartAligned.render());
    const empty = c.querySelector(".pl-empty--start");
    assert.ok(empty, "expected a .pl-empty--start element");
    assert.ok(empty.classList.contains("pl-empty--slotted"));
    assert.equal(empty.querySelector(".pl-empty__title").textContent, "No watches");
    assert.equal(
      empty.querySelector(".pl-empty__desc").textContent,
      "The agent sets one when it needs to wait for something.",
    );
    assert.ok(c.querySelector(".pl-eyebrow"), "expected a list heading above the empty state");
    assert.equal(empty.hasAttribute("align"), false);
  });

  it("sizes its column with --pl-measure-narrow, not a spacing calc (#706)", () => {
    const card = StartAligned.render();
    assert.equal(card.props.style.maxWidth, "var(--pl-measure-narrow)");
  });
});
