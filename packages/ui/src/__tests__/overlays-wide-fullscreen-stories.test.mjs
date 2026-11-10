// Story-render tests for the two Overlays stories added for Work view B3/B4
// (protoAgent#4955 — Dialog size="wide" / Drawer fullScreen). These pin that both
// showcase stories render on the REAL components with the contract each feature exposes:
//   - DialogWideFill opens the real Dialog carrying BOTH pl-dialog--wide and
//     pl-dialog--fill on the root, with the flex-filling body (pl-dialog__body--fill)
//     and a pinned footer.
//   - DrawerFullScreenSheet opens the real bottom sheet carrying pl-drawer--bottom and
//     pl-drawer--full, with NO inline extent (the CSS 100dvh / env-inset rule sizes it),
//     and a title that supplies the close (×) button since there is no backdrop to tap.
//
// Same harness shape as stories-523.test.mjs / forms-dropzone-stories.test.mjs: compile
// Overlays.stories.tsx with esbuild (packages external — one shared React), drive it with
// react-dom/client inside happy-dom, under the node --test runner. The `import type` from
// @storybook/react is erased, so only the story render() fns survive.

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
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/overlays-wide-fullscreen-stories.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../Overlays.stories.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { DialogWideFill, DrawerFullScreenSheet } = await import(outfile);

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

describe("Overlays.stories > DialogWideFill — the real Dialog with size=wide + height=fill", () => {
  it("opens by default carrying both the --wide and --fill root modifiers", async () => {
    await renderStory(DialogWideFill);
    // The Dialog portals to <body>, so query the document, not the story container.
    const dialog = document.querySelector(".pl-dialog");
    assert.ok(dialog, "the story opens the Dialog by default, so it renders");
    assert.equal(dialog.classList.contains("pl-dialog--wide"), true, 'size="wide" adds --wide');
    assert.equal(dialog.classList.contains("pl-dialog--fill"), true, 'height="fill" adds --fill');
  });

  it("gives the body the flex-filling --fill modifier and pins a footer", async () => {
    await renderStory(DialogWideFill);
    const body = document.querySelector(".pl-dialog__body");
    assert.ok(body, "the dialog body renders");
    assert.equal(body.classList.contains("pl-dialog__body--fill"), true, "the body flex-fills and scrolls");
    assert.ok(document.querySelector(".pl-dialog__foot"), "the footer is pinned to the dialog foot");
  });
});

describe("Overlays.stories > DrawerFullScreenSheet — the real bottom sheet with fullScreen", () => {
  it("opens by default carrying both pl-drawer--bottom and pl-drawer--full", async () => {
    await renderStory(DrawerFullScreenSheet);
    const sheet = document.querySelector(".pl-drawer");
    assert.ok(sheet, "the story opens the Drawer by default, so it renders");
    assert.equal(sheet.classList.contains("pl-drawer--bottom"), true, 'side="bottom" rides the sheet');
    assert.equal(sheet.classList.contains("pl-drawer--full"), true, "fullScreen adds the --full modifier");
  });

  it("drops the inline extent — the CSS rule sizes a full-screen sheet", async () => {
    await renderStory(DrawerFullScreenSheet);
    const sheet = document.querySelector(".pl-drawer");
    assert.equal(sheet.style.height, "", "fullScreen pins no inline height");
    assert.equal(sheet.style.width, "", "fullScreen pins no inline width");
  });

  it("the title supplies the close (×) button — the only exit besides Esc", async () => {
    await renderStory(DrawerFullScreenSheet);
    assert.ok(document.querySelector(".pl-drawer__title"), "the title renders in the sheet head");
    const close = document.querySelector('.pl-drawer__head button[aria-label="Close"]');
    assert.ok(close, "a full-screen sheet with a title renders the close button");
    assert.ok(document.querySelector(".pl-drawer__foot"), "the footer is pinned to the sheet foot");
  });
});
