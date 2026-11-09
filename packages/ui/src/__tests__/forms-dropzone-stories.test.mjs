// Story-render tests for the ImageDropzone stories added to Forms.stories.tsx
// (#641 2/2). These pin that the five showcase stories render on the REAL
// ImageDropzone with the state each one demonstrates:
//   - Empty renders the focusable role="button" drop target named from `label`,
//     over the hidden <input type="file" accept>, with the hint associated.
//   - DragOver forces the drag-over accent class (the story fires a real dragover
//     at the target after mount — the component has no prop for it).
//   - Filled shows the preview <img> + a labelled Clear button whose useState
//     reset returns the control to the empty drop target.
//   - CompactSet renders three compact slots in a row — two filled (ImageThumb md)
//     and one empty thumb-sized slot — a multi-reference input.
//   - Error surfaces the invalid-file-type error in a role="alert" DS Callout
//     (the story drops a text/plain file at an image-only target) and never fills.
//
// Same harness shape as forms-slider-stories.test.mjs / dropzone.test.mjs: compile
// Forms.stories.tsx with esbuild (packages external — one shared React), drive it
// with react-dom/client inside happy-dom, under the node --test runner.

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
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
// The DragOver / Error stories construct a File and dispatch drag/drop events from
// a mount effect — both the constructor and the event type must be globals.
globalThis.File = window.File;
globalThis.FileReader = window.FileReader;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the stories (bundle only our own src; packages stay external) ──────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/forms-dropzone-stories.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../Forms.stories.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Empty, DragOver, Filled, CompactSet, Error: ErrorStory } = await import(outfile);

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

/** Render a story's render() output into a fresh container appended to <body>. */
async function renderStory(story) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(story.render()));
  mounts.push({ root, container });
  return container;
}

/** Flush any state updates a mount effect (dragover / drop dispatch) scheduled. */
async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

const target = (c) => c.querySelector('[role="button"]');
const fileInput = (c) => c.querySelector('input[type="file"]');

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("Forms.stories > Empty — label + hint over a hidden file input", () => {
  it("renders a focusable role=button target named from label, with the hint associated", async () => {
    const c = await renderStory(Empty);
    const t = target(c);
    assert.ok(t, "a role=button drop target renders");
    assert.equal(t.getAttribute("aria-label"), "Upload image", "named from label");
    assert.equal(t.getAttribute("tabindex"), "0", "keyboard-focusable");
    const input = fileInput(c);
    assert.ok(input, "the hidden file input is present");
    assert.equal(input.getAttribute("accept"), "image/*", "defaults to image/*");
    const describedby = t.getAttribute("aria-describedby");
    assert.ok(describedby, "the hint is associated via aria-describedby");
    assert.ok(c.querySelector(`#${describedby}`), "…and the described hint element exists");
    assert.equal(c.querySelector("img"), null, "nothing is filled in the empty state");
  });
});

describe("Forms.stories > DragOver — forced drag-over visual", () => {
  it("accents the target with the drag-over class after mount", async () => {
    const c = await renderStory(DragOver);
    await flush();
    const t = target(c);
    assert.ok(t, "the drop target renders");
    assert.ok(
      t.classList.contains("pl-dropzone__target--dragover"),
      "the forced dragover sets the accent class",
    );
  });
});

describe("Forms.stories > Filled — preview + Clear resets to the empty target", () => {
  it("shows the preview image and a labelled Clear button; Clear returns to the drop target", async () => {
    const c = await renderStory(Filled);
    const img = c.querySelector("img");
    assert.ok(img, "the preview image renders");
    assert.match(img.getAttribute("src"), /^data:image\/svg\+xml/, "previewing the inline data-URI");
    assert.equal(target(c), null, "no drop target while filled");
    const clear = [...c.querySelectorAll("button")].find((b) => b.textContent.trim() === "Clear");
    assert.ok(clear, "a Clear button labelled 'Clear' is present");
    await act(async () => clear.click());
    assert.equal(c.querySelector("img"), null, "Clear empties the value");
    assert.ok(target(c), "…and returns the control to the empty drop target");
  });
});

describe("Forms.stories > CompactSet — three compact slots in a row", () => {
  it("renders two filled ImageThumb md previews and one empty compact slot", async () => {
    const c = await renderStory(CompactSet);
    const zones = [...c.querySelectorAll(".pl-dropzone")];
    assert.equal(zones.length, 3, "three dropzones, one per reference");
    const thumbs = c.querySelectorAll(".pl-thumb--md");
    assert.equal(thumbs.length, 2, "the two filled slots reuse ImageThumb md");
    const emptySlots = c.querySelectorAll(".pl-dropzone__target--compact");
    assert.equal(emptySlots.length, 1, "the remaining slot is an empty compact target");
    assert.equal(c.querySelector('input[type="text"]'), null, "no free-text reference field");
  });

  it("clearing a filled slot returns it to an empty compact target", async () => {
    const c = await renderStory(CompactSet);
    const firstZone = c.querySelector(".pl-dropzone");
    const clear = [...firstZone.querySelectorAll("button")].find((b) => b.textContent.trim() === "Clear");
    assert.ok(clear, "the first (filled) slot has a Clear button");
    await act(async () => clear.click());
    assert.equal(c.querySelectorAll(".pl-thumb--md").length, 1, "one fewer filled thumb after Clear");
    assert.equal(c.querySelectorAll(".pl-dropzone__target--compact").length, 2, "two empty compact slots now");
  });
});

describe("Forms.stories > Error — invalid file type surfaces a role=alert Callout", () => {
  it("shows the DS Callout error in a role=alert region and never fills", async () => {
    const c = await renderStory(ErrorStory);
    await flush();
    const alert = c.querySelector('[role="alert"]');
    assert.ok(alert, "the rejected file is announced in a role=alert region");
    assert.ok(alert.querySelector(".pl-callout--error"), "rendered with the DS Callout error tone");
    assert.equal(c.querySelector("img"), null, "a rejected file never fills the preview");
    assert.ok(target(c), "the drop target is still shown for a retry");
  });
});
