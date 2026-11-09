// Story-render tests for the ImageThumb + ThumbnailStrip stories added to
// Data.stories.tsx (#640 2/2). These pin that the four showcase stories render on
// the REAL components with the contract each one demonstrates:
//   - Strip renders a role="listbox" "Edit history" of five options with four
//     decorative connectors and a controlled selection (s3) that follows clicks.
//   - StripWithBranch renders a single option carrying the branch chip, with the
//     count folded into its accessible name.
//   - Grid renders the auto-fill layout Grid (.pl-grid--auto) of six standalone
//     aria-pressed ImageThumb toggles whose pressed state follows clicks.
//   - LoadingAndPruned renders a loading tile (aria-busy + DS Spinner), a pruned
//     placeholder tile (no <img>), and a starred + badged tile that stays
//     selectable.
//
// Same harness shape as forms-slider-stories.test.mjs / thumbnails.test.mjs:
// compile Data.stories.tsx with esbuild (packages external — one shared React),
// drive it with react-dom/client inside happy-dom, under node --test.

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
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/data-thumbnail-stories.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../Data.stories.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Strip, StripWithBranch, Grid, LoadingAndPruned } = await import(outfile);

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

async function click(el) {
  await act(async () => el.click());
}

const options = (c) => [...c.querySelectorAll('[role="option"]')];
const tabbable = (opts) => opts.filter((o) => o.getAttribute("tabindex") === "0");

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("Data.stories > Strip — connected filmstrip with controlled selection", () => {
  it("renders a labelled listbox of five options with four connectors", async () => {
    const c = await renderStory(Strip);
    const lb = c.querySelector('[role="listbox"]');
    assert.ok(lb, "renders a listbox");
    assert.equal(lb.getAttribute("aria-label"), "Edit history");
    assert.ok(lb.classList.contains("pl-scroll"), "reuses the DS ScrollArea");
    const opts = options(c);
    assert.equal(opts.length, 5, "five frames");
    assert.equal(c.querySelectorAll(".pl-thumbstrip__connector").length, 4, "a connector between each pair");
    for (const x of c.querySelectorAll(".pl-thumbstrip__connector")) {
      assert.equal(x.getAttribute("aria-hidden"), "true", "connectors are decorative");
    }
  });

  it("starts with s3 selected and the only tabbable option, then follows clicks", async () => {
    const c = await renderStory(Strip);
    let opts = options(c);
    assert.equal(opts[2].getAttribute("aria-selected"), "true", "s3 selected initially");
    assert.equal(tabbable(opts).length, 1, "exactly one tabbable");
    assert.equal(tabbable(opts)[0], opts[2], "the selected item is the tabbable one");

    await click(opts[0]);
    opts = options(c);
    assert.equal(opts[0].getAttribute("aria-selected"), "true", "clicking selects s1");
    assert.equal(opts[2].getAttribute("aria-selected"), "false", "previous selection cleared");
  });
});

describe("Data.stories > StripWithBranch — a single forked frame", () => {
  it("renders one option with the branch chip and folds the count into its name", async () => {
    const c = await renderStory(StripWithBranch);
    const opts = options(c);
    assert.equal(opts.length, 1, "a single frame");
    assert.ok(opts[0].querySelector(".pl-thumb__branches"), "the branch chip renders");
    const name = opts[0].getAttribute("aria-label") ?? "";
    assert.match(name, /fork · 15:30/, "keeps the op · time name");
    assert.match(name, /2 branches/, "folds the branch count into the accessible name");
  });
});

describe("Data.stories > Grid — auto-fill grid of aria-pressed toggles", () => {
  it("renders the auto-fill layout Grid of six standalone pressable thumbs", async () => {
    const c = await renderStory(Grid);
    const grid = c.querySelector(".pl-grid");
    assert.ok(grid, "the layout Grid renders");
    assert.ok(grid.classList.contains("pl-grid--auto"), "uses the auto-fill (min) variant");
    const btns = [...c.querySelectorAll("button")];
    assert.equal(btns.length, 6, "six standalone thumbs");
    for (const b of btns) {
      assert.equal(b.getAttribute("type"), "button", "standalone thumbs are buttons");
      assert.ok(b.hasAttribute("aria-pressed"), "each exposes a toggle state");
    }
    assert.ok(btns.every((b) => b.classList.contains("pl-thumb--md")), "all render at md size");
  });

  it("starts with g2 pressed and toggles pressed state on click", async () => {
    const c = await renderStory(Grid);
    let btns = [...c.querySelectorAll("button")];
    assert.equal(btns[1].getAttribute("aria-pressed"), "true", "g2 pressed initially");
    assert.equal(btns[0].getAttribute("aria-pressed"), "false", "others start unpressed");

    await click(btns[0]);
    btns = [...c.querySelectorAll("button")];
    assert.equal(btns[0].getAttribute("aria-pressed"), "true", "clicking adds g1 to the selection");
    assert.equal(btns[1].getAttribute("aria-pressed"), "true", "g2 stays selected (multi-select)");

    await click(btns[1]);
    btns = [...c.querySelectorAll("button")];
    assert.equal(btns[1].getAttribute("aria-pressed"), "false", "clicking again removes g2");
  });
});

describe("Data.stories > LoadingAndPruned — the transient tile states", () => {
  it("renders a loading tile, a pruned placeholder tile, and a starred + badged selectable tile", async () => {
    const c = await renderStory(LoadingAndPruned);
    const btns = [...c.querySelectorAll("button")];
    assert.equal(btns.length, 3, "three state tiles");

    // loading
    assert.equal(btns[0].getAttribute("aria-busy"), "true", "the first tile is busy");
    assert.ok(btns[0].querySelector(".pl-spinner"), "the DS Spinner renders while loading");

    // pruned
    assert.ok(btns[1].querySelector(".pl-thumb__placeholder"), "the pruned tile shows the placeholder");
    assert.equal(btns[1].querySelector("img"), null, "the pruned tile renders no <img>");
    assert.match(btns[1].getAttribute("aria-label") ?? "", /pruned/, "'pruned' is folded into the name");

    // starred + badged + selectable
    assert.ok(btns[2].querySelector(".pl-thumb__star"), "the star marker renders");
    assert.ok(btns[2].querySelector(".pl-thumb__badge"), "the badge slot renders");
    assert.match(btns[2].getAttribute("aria-label") ?? "", /starred/, "'starred' is folded into the name");
    assert.equal(btns[2].getAttribute("aria-pressed"), "true", "starts selected");
    await click(btns[2]);
    assert.equal(
      c.querySelectorAll("button")[2].getAttribute("aria-pressed"),
      "false",
      "clicking toggles the selection off",
    );
  });
});
