// Behavioural tests for InlineFrameCard (packages/ui/src/ai.tsx).
// Same harness as confirm-chip.test.mjs: compile the component with esbuild (packages
// external → one shared React instance), drive it with react-dom/client inside happy-dom
// under node --test. A `stdin` entry re-exports ONLY InlineFrameCard from ai.tsx so esbuild
// tree-shakes the Markdown/ToolCard/ConfirmChip re-exports (and streamdown's heavy engine)
// out of the bundle.
//
// What these pin — the acceptance criteria r1–r8:
//  r1  live/loading/building/resume share ONE root <section> and ONE body box whose inline
//      height is identical across all four → switching states causes no layout jump
//  r2  loading + building set aria-busy="true"; building shows a status line in an
//      aria-live="polite" region using the DS Skeleton, plus a DS Progress when progress is set
//  r3  resume renders the body as ONE keyboard-reachable <button> that calls onResume
//  r4  superseded is a compact chip reading "<title> · v<version> → superseded by v<supersededBy>"
//  r5  unavailable is an inert chip containing no button or link
//  r6  onOpen renders an Open action as a DS Button in the header; the icon is aria-hidden
//  r7  .pl-frame-card* / .pl-frame-chip* CSS is token-only (no literal colors)
//  r8  the Components/AI/InlineFrameCard stories ship, this file is registered, and the
//      ui+ui-css minor is queued as a changeset (pre-release) or consumed into both CHANGELOGs

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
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
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the card (bundle only our own src; packages stay external) ─────────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/inline-frame-card.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  stdin: {
    contents: `export { InlineFrameCard } from "./ai";`,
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
const { InlineFrameCard } = await import(outfile);

const h = React.createElement;

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

async function mount(ui) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));
  const rerender = async (next) => act(async () => root.render(next));
  mounts.push({ root });
  return { container, rerender };
}

async function click(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
}

const card = (c) => c.querySelector(".pl-frame-card");
const body = (c) => c.querySelector(".pl-frame-card__body");

beforeEach(() => {
  mounts = [];
});
afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

const base = (over = {}) => ({ title: "Q3 revenue dashboard", ...over });

// ── r1 ────────────────────────────────────────────────────────────────────────
describe("r1 — one root + one body box, no layout jump", () => {
  it("renders a <section> labelled by the title for every card state", async () => {
    for (const state of ["live", "loading", "building", "resume"]) {
      const { container } = await mount(h(InlineFrameCard, base({ state, height: 320 })));
      const root = card(container);
      assert.ok(root, `${state}: a .pl-frame-card renders`);
      assert.equal(root.tagName.toLowerCase(), "section", `${state}: root is a <section>`);
      assert.equal(root.getAttribute("aria-label"), "Q3 revenue dashboard", `${state}: labelled by the title`);
    }
  });

  it("carries the SAME inline body height across live/loading/building/resume", async () => {
    const heights = {};
    for (const state of ["live", "loading", "building", "resume"]) {
      const { container } = await mount(h(InlineFrameCard, base({ state, height: 320 })));
      heights[state] = body(container).style.height;
    }
    assert.equal(heights.live, "320px", "live body is 320px");
    assert.deepEqual(
      new Set(Object.values(heights)).size,
      1,
      `all four states share one body height (got ${JSON.stringify(heights)})`,
    );
  });

  it("keeps the live frame (children) mounted under the loading overlay", async () => {
    const frame = h("iframe", { title: "artifact", "data-testid": "frame" });
    const live = await mount(h(InlineFrameCard, base({ state: "live", height: 240 }), frame));
    assert.ok(live.container.querySelector('[data-testid="frame"]'), "live renders the frame child");
    const loading = await mount(h(InlineFrameCard, base({ state: "loading", height: 240 }), frame));
    assert.ok(loading.container.querySelector('[data-testid="frame"]'), "loading keeps the frame child mounted");
    assert.ok(loading.container.querySelector(".pl-frame-card__overlay .pl-skel"), "loading overlays a Skeleton");
    // building does NOT render the frame child.
    const building = await mount(h(InlineFrameCard, base({ state: "building", height: 240 }), frame));
    assert.equal(building.container.querySelector('[data-testid="frame"]'), null, "building drops the frame child");
  });
});

// ── r2 ────────────────────────────────────────────────────────────────────────
describe("r2 — aria-busy + building status/skeleton/progress", () => {
  it("sets aria-busy=true only for loading and building", async () => {
    const busyStates = { loading: true, building: true, live: false, resume: false };
    for (const [state, busy] of Object.entries(busyStates)) {
      const { container } = await mount(h(InlineFrameCard, base({ state, height: 200 })));
      assert.equal(card(container).getAttribute("aria-busy"), busy ? "true" : null, `${state} aria-busy`);
    }
  });

  it("building shows a DS Skeleton and a status line in an aria-live=polite region", async () => {
    const { container } = await mount(
      h(InlineFrameCard, base({ state: "building", height: 200, status: "Rendering chart…" })),
    );
    assert.ok(container.querySelector(".pl-frame-card__body .pl-skel"), "building uses the DS Skeleton");
    const status = container.querySelector(".pl-frame-card__status");
    assert.ok(status, "a status line renders");
    assert.equal(status.getAttribute("aria-live"), "polite", "status is an aria-live=polite region");
    assert.match(status.textContent, /Rendering chart…/);
  });

  it("renders a DS Progress only when progress is set", async () => {
    const without = await mount(h(InlineFrameCard, base({ state: "building", height: 200, status: "…" })));
    assert.equal(without.container.querySelector(".pl-progress"), null, "no Progress without the prop");

    const withP = await mount(
      h(InlineFrameCard, base({ state: "building", height: 200, status: "…", progress: 0.5 })),
    );
    const bar = withP.container.querySelector(".pl-progress [role='progressbar']");
    assert.ok(bar, "a DS Progress bar renders when progress is set");
    assert.equal(bar.getAttribute("aria-valuenow"), "0.5", "the determinate value is passed through (max=1)");
  });
});

// ── r3 ────────────────────────────────────────────────────────────────────────
describe("r3 — resume is one keyboard-reachable button", () => {
  it("renders the body as a single <button> that calls onResume", async () => {
    let resumed = 0;
    const { container } = await mount(
      h(InlineFrameCard, base({ state: "resume", height: 300, onResume: () => (resumed += 1) })),
    );
    const btn = body(container);
    assert.equal(btn.tagName.toLowerCase(), "button", "the body box IS a button");
    assert.equal(btn.getAttribute("type"), "button", "it is type=button (keyboard-reachable, not a submit)");
    assert.equal(btn.style.height, "300px", "the resume button keeps the body height");
    await click(btn);
    assert.equal(resumed, 1, "activating it calls onResume");
  });
});

// ── r4 ────────────────────────────────────────────────────────────────────────
describe("r4 — superseded chip", () => {
  it("is a compact chip reading '<title> · v<version> → superseded by v<supersededBy>'", async () => {
    const { container } = await mount(
      h(InlineFrameCard, base({ state: "superseded", version: 2, supersededBy: 6 })),
    );
    assert.equal(card(container), null, "superseded is NOT the card");
    const chip = container.querySelector(".pl-frame-chip--superseded");
    assert.ok(chip, "a compact superseded chip renders");
    assert.ok(
      chip.textContent.includes("Q3 revenue dashboard · v2 → superseded by v6"),
      `exact text format (got "${chip.textContent}")`,
    );
  });

  // Guard against "vundefined": each number renders only when it's set.
  it("renders ' → superseded by v6' when only supersededBy is set", async () => {
    const { container } = await mount(
      h(InlineFrameCard, base({ state: "superseded", supersededBy: 6 })),
    );
    const chip = container.querySelector(".pl-frame-chip--superseded");
    assert.ok(
      chip.textContent.includes("Q3 revenue dashboard → superseded by v6"),
      `no leading version (got "${chip.textContent}")`,
    );
    assert.doesNotMatch(chip.textContent, /vundefined/, "no vundefined leaks");
  });

  it("renders ' · v2 · superseded' when only version is set", async () => {
    const { container } = await mount(
      h(InlineFrameCard, base({ state: "superseded", version: 2 })),
    );
    const chip = container.querySelector(".pl-frame-chip--superseded");
    assert.ok(
      chip.textContent.includes("Q3 revenue dashboard · v2 · superseded"),
      `version then superseded (got "${chip.textContent}")`,
    );
    assert.doesNotMatch(chip.textContent, /vundefined/, "no vundefined leaks");
  });

  it("renders ' · superseded' when neither number is set", async () => {
    const { container } = await mount(h(InlineFrameCard, base({ state: "superseded" })));
    const chip = container.querySelector(".pl-frame-chip--superseded");
    assert.ok(
      chip.textContent.includes("Q3 revenue dashboard · superseded"),
      `bare superseded (got "${chip.textContent}")`,
    );
    assert.doesNotMatch(chip.textContent, /vundefined/, "no vundefined leaks");
  });
});

// ── r5 ────────────────────────────────────────────────────────────────────────
describe("r5 — unavailable is inert", () => {
  it("is a chip with no button and no link, carrying the unavailable label", async () => {
    const { container } = await mount(h(InlineFrameCard, base({ state: "unavailable" })));
    assert.equal(card(container), null, "unavailable is NOT the card");
    const chip = container.querySelector(".pl-frame-chip--unavailable");
    assert.ok(chip, "a compact unavailable chip renders");
    assert.equal(chip.querySelectorAll("button, a").length, 0, "nothing interactive inside");
    assert.match(chip.textContent, /Artifact no longer available/, "default unavailable label");
  });

  it("honours a custom unavailableLabel", async () => {
    const { container } = await mount(
      h(InlineFrameCard, base({ state: "unavailable", unavailableLabel: "Removed by the author" })),
    );
    assert.match(container.querySelector(".pl-frame-chip--unavailable").textContent, /Removed by the author/);
  });
});

// ── r6 ────────────────────────────────────────────────────────────────────────
describe("r6 — header Open action + aria-hidden icon", () => {
  it("renders the Open action as a DS Button only when onOpen is set, and fires it", async () => {
    let opened = 0;
    const { container } = await mount(
      h(InlineFrameCard, base({ state: "live", height: 200, onOpen: () => (opened += 1), openLabel: "Open in panel" })),
    );
    const open = container.querySelector(".pl-frame-card__open");
    assert.ok(open, "an Open action renders");
    assert.equal(open.tagName.toLowerCase(), "button", "it is a real button");
    assert.ok(open.classList.contains("pl-btn"), "it is the DS Button (.pl-btn)");
    assert.match(open.textContent, /Open in panel/);
    await click(open);
    assert.equal(opened, 1, "clicking it calls onOpen");
  });

  it("omits the Open action when onOpen is absent", async () => {
    const { container } = await mount(h(InlineFrameCard, base({ state: "live", height: 200 })));
    assert.equal(container.querySelector(".pl-frame-card__open"), null, "no Open action without onOpen");
  });

  it("renders the icon inside an aria-hidden wrapper", async () => {
    const icon = h("svg", { "data-testid": "icon" });
    const { container } = await mount(h(InlineFrameCard, base({ state: "live", height: 200, icon })));
    const wrap = container.querySelector(".pl-frame-card__icon");
    assert.ok(wrap, "the icon wrapper renders");
    assert.equal(wrap.getAttribute("aria-hidden"), "true", "the icon is aria-hidden");
    assert.ok(wrap.querySelector('[data-testid="icon"]'), "the provided icon is inside it");
  });
});

// ── r7 ────────────────────────────────────────────────────────────────────────
describe("r7 — token-only CSS", () => {
  const css = readFileSync(resolve(srcDir, "../../ui-css/styles/ai.css"), "utf8");
  // The InlineFrameCard section runs from its banner comment to the end of the file.
  const section = css.slice(css.indexOf("/* ── InlineFrameCard"));

  it("has an InlineFrameCard CSS section", () => {
    assert.ok(section.length > 0 && section.includes(".pl-frame-card"), "frame-card rules exist");
    assert.ok(section.includes(".pl-frame-chip"), "frame-chip rules exist");
  });

  it("uses no literal colors — only var(--pl-*) tokens", () => {
    assert.doesNotMatch(section, /#[0-9a-fA-F]{3,8}\b/, "no hex colors");
    assert.doesNotMatch(section, /\brgba?\(/, "no rgb()/rgba() literals");
    assert.doesNotMatch(section, /\b(?:hsla?|oklch|oklab)\(/, "no hsl/oklch/oklab literals");
  });

  it("references the expected design tokens", () => {
    for (const tok of [
      "--pl-color-bg-raised",
      "--pl-color-bg-inset",
      "--pl-color-border",
      "--pl-radius-lg",
      "--pl-color-fg",
      "--pl-color-fg-muted",
      "--pl-space-",
      "--pl-font-size-",
    ]) {
      assert.ok(section.includes(`var(${tok}`), `uses ${tok}`);
    }
  });
});

// ── r8 ────────────────────────────────────────────────────────────────────────
describe("r8 — stories + registration + changeset", () => {
  it("ships the Components/AI/InlineFrameCard stories (one per state, StateCycler, DarkAndLight)", () => {
    const stories = readFileSync(resolve(srcDir, "InlineFrameCard.stories.tsx"), "utf8");
    assert.match(stories, /title:\s*"Components\/AI\/InlineFrameCard"/);
    for (const name of [
      "Live",
      "Loading",
      "Building",
      "Resume",
      "Superseded",
      "Unavailable",
      "StateCycler",
      "DarkAndLight",
    ]) {
      assert.match(stories, new RegExp(`export const ${name}\\b`), `exports ${name}`);
    }
  });

  it("is registered in the ui package test script", () => {
    const pkg = readFileSync(resolve(srcDir, "../package.json"), "utf8");
    assert.match(pkg, /__tests__\/inline-frame-card\.test\.mjs/, "the test script runs this file");
  });

  it("ships a changeset with a minor bump for both packages (or has released one)", () => {
    const changesetPath = resolve(srcDir, "../../../.changeset/inline-frame-card.md");
    const uiChangelog = resolve(srcDir, "../CHANGELOG.md");
    const cssChangelog = resolve(srcDir, "../../ui-css/CHANGELOG.md");

    if (existsSync(changesetPath)) {
      // Pre-release: the changeset is still queued — assert it bumps both minor.
      const cs = readFileSync(changesetPath, "utf8");
      assert.match(cs, /"@protolabsai\/ui":\s*minor/, "@protolabsai/ui minor");
      assert.match(cs, /"@protolabsai\/ui-css":\s*minor/, "@protolabsai/ui-css minor");
      return;
    }

    // Post-release: the changesets action consumed the changeset into CHANGELOG entries. Assert
    // each CHANGELOG carries a `## <version>` block with both "### Minor Changes" and "InlineFrameCard".
    const releasedMinor = (changelogPath) =>
      readFileSync(changelogPath, "utf8")
        .split(/\n(?=## )/)
        .some((block) => block.includes("### Minor Changes") && block.includes("InlineFrameCard"));

    assert.ok(
      releasedMinor(uiChangelog) && releasedMinor(cssChangelog),
      `InlineFrameCard is neither queued nor released as a minor change: no changeset at ${changesetPath}, ` +
        `and no "### Minor Changes" block mentioning InlineFrameCard in ${uiChangelog} or ${cssChangelog}`,
    );
  });
});
