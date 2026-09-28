// Behavioural test for CommandPalette's `align` / `scrim` presentation props
// (packages/ui/src/command-palette.tsx). Same harness as overlays.test.mjs: node --test
// can't parse TSX, so esbuild bundles src/command-palette.tsx (packages external → the
// suite shares one React instance) and react-dom/client drives it inside happy-dom. The
// palette portals its overlay to <body> after a mount effect, so a static render can't see
// it — we render for real under `act` and query the portaled overlay.
//
// What this pins (acceptance r1):
//  - defaults (align/scrim omitted) → overlay className is EXACTLY "pl-overlay pl-cmdk-overlay"
//    (byte-for-byte today; no new classes leak in)
//  - align="center" adds pl-cmdk-overlay--center (and nothing else)
//  - scrim={false} adds pl-cmdk-overlay--no-scrim
//  - the two compose, and neither touches the default top-anchored/dimmed rendering
//  - `className` still lands on the panel (the host's --pl-cmdk-list-* hook carrier)

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── DOM globals (must exist before react-dom/client + the component load) ──────
const window = new Window({ url: "https://ds.test/" });
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
globalThis.HTMLElement = window.HTMLElement;
globalThis.SVGElement = window.SVGElement; // framer-motion's projection layer probes `instanceof SVGElement`
globalThis.Element = window.Element;
globalThis.Node = window.Node;
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/command-palette.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../command-palette.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { CommandPalette, createPaletteRegistry } = await import(outfile);

const h = React.createElement;
const registry = createPaletteRegistry({
  commands: [{ id: "noop", label: "Do nothing", run: () => {} }],
});

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

async function render(props) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () =>
    root.render(h(CommandPalette, { open: true, onOpenChange: () => {}, registry, ...props })),
  );
  mounts.push({ root, container });
}

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("CommandPalette align / scrim presentation (DS-214)", () => {
  it("defaults (omitted) render the top-anchored, dimmed overlay — className byte-for-byte unchanged", async () => {
    await render({});
    const overlay = document.querySelector(".pl-cmdk-overlay");
    assert.ok(overlay, "overlay should portal to <body>");
    assert.equal(overlay.parentElement === document.body, true, "overlay should be a direct child of <body>");
    assert.equal(overlay.className, "pl-overlay pl-cmdk-overlay", "no presentation classes should leak in by default");
  });

  it('align="center" adds only pl-cmdk-overlay--center', async () => {
    await render({ align: "center" });
    const overlay = document.querySelector(".pl-cmdk-overlay");
    assert.equal(overlay.classList.contains("pl-cmdk-overlay--center"), true, "center must tag the overlay");
    assert.equal(overlay.classList.contains("pl-cmdk-overlay--no-scrim"), false, "center must not touch the scrim");
  });

  it('align="top" is identical to the default (no --center class)', async () => {
    await render({ align: "top" });
    const overlay = document.querySelector(".pl-cmdk-overlay");
    assert.equal(overlay.className, "pl-overlay pl-cmdk-overlay", "top is the default — no extra class");
  });

  it("scrim={false} adds only pl-cmdk-overlay--no-scrim", async () => {
    await render({ scrim: false });
    const overlay = document.querySelector(".pl-cmdk-overlay");
    assert.equal(overlay.classList.contains("pl-cmdk-overlay--no-scrim"), true, "scrim=false must tag the overlay");
    assert.equal(overlay.classList.contains("pl-cmdk-overlay--center"), false, "scrim=false must not touch alignment");
  });

  it("scrim={true} is identical to the default (no --no-scrim class)", async () => {
    await render({ scrim: true });
    const overlay = document.querySelector(".pl-cmdk-overlay");
    assert.equal(overlay.className, "pl-overlay pl-cmdk-overlay", "scrim on is the default — no extra class");
  });

  it("the launcher combo (center + no scrim) carries both classes", async () => {
    await render({ align: "center", scrim: false });
    const overlay = document.querySelector(".pl-cmdk-overlay");
    assert.equal(overlay.classList.contains("pl-cmdk-overlay--center"), true, "center class present");
    assert.equal(overlay.classList.contains("pl-cmdk-overlay--no-scrim"), true, "no-scrim class present");
  });

  it("passes `className` through to the panel (the host's --pl-cmdk-list-* hook carrier)", async () => {
    await render({ align: "center", scrim: false, className: "cmdk-launcher" });
    const panel = document.querySelector(".pl-cmdk__panel");
    assert.ok(panel, "panel should render");
    assert.equal(panel.classList.contains("cmdk-launcher"), true, "custom className must reach the panel");
  });
});
