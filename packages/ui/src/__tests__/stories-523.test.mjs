// Story-render tests for protoContent#523 part 3 — the closing stories card.
// These pin that the two showcase stories render on the REAL components with the
// contract the features expose:
//   - Tabs.stories > Attached renders an `attached` (fused) column NEXT TO an
//     unattached default column for comparison — one .pl-tabs--attached strip and
//     one plain .pl-tabs strip, the attached one followed by its panel sibling.
//   - Overlays.stories > the three Dialog padding stories each open the real Dialog
//     with the body-modifier class its padding maps to (default → base only,
//     roomy → --roomy, none → --flush).
//
// Same harness shape as foundations.stories.test.mjs / overlays.test.mjs: compile the
// .stories.tsx with esbuild (packages external — same react instance as the test),
// drive it with react-dom/client inside happy-dom, under the node --test runner. The
// `import type` from @storybook/react is erased, so only the story render() fns survive.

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
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the stories (bundle only our own src; packages stay external) ──────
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

const tabsOut = compile("../Tabs.stories.tsx", "tabs-stories-523");
const overlaysOut = compile("../Overlays.stories.tsx", "overlays-stories-523");

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Attached } = await import(tabsOut);
const { DialogPaddingDefault, DialogPaddingRoomy, DialogPaddingNone } = await import(overlaysOut);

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

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("Tabs.stories > Attached — fused column next to the unattached default", () => {
  it("renders one attached strip and one plain default strip", async () => {
    const el = await renderStory(Attached);
    const strips = [...el.querySelectorAll(".pl-tabs")];
    assert.equal(strips.length, 2, "two Tabs strips render: attached + default");
    assert.equal(
      strips.filter((s) => s.classList.contains("pl-tabs--attached")).length,
      1,
      "exactly one strip carries pl-tabs--attached",
    );
    assert.equal(
      strips.filter((s) => !s.classList.contains("pl-tabs--attached")).length,
      1,
      "the other strip is the unattached default (no --attached modifier)",
    );
  });

  it("the attached strip is immediately followed by its panel (what `.pl-tabs--attached + *` fuses)", async () => {
    const el = await renderStory(Attached);
    const attached = el.querySelector(".pl-tabs--attached");
    assert.ok(attached, "an attached strip renders");
    assert.ok(attached.nextElementSibling, "the attached strip has a next sibling — the panel it fuses to");
  });
});

describe("Overlays.stories > Dialog padding stories open the real Dialog with the mapped body class", () => {
  for (const [story, label, modifier] of [
    [DialogPaddingDefault, "default", null],
    [DialogPaddingRoomy, "roomy", "pl-dialog__body--roomy"],
    [DialogPaddingNone, "none", "pl-dialog__body--flush"],
  ]) {
    it(`padding="${label}" → body carries ${modifier ?? "only the base class"}`, async () => {
      await renderStory(story);
      // The Dialog portals to <body>, so query the document, not the story container.
      const body = document.querySelector(".pl-dialog__body");
      assert.ok(body, "the story opens the Dialog by default, so its body renders");
      if (modifier) {
        assert.equal(body.classList.contains(modifier), true, `padding="${label}" should add ${modifier}`);
      } else {
        assert.equal(body.className, "pl-dialog__body", 'padding="default" carries only the base class');
      }
      // Never both modifiers at once.
      if (label !== "roomy") assert.equal(body.classList.contains("pl-dialog__body--roomy"), false, "no stray --roomy");
      if (label !== "none") assert.equal(body.classList.contains("pl-dialog__body--flush"), false, "no stray --flush");
    });
  }
});
