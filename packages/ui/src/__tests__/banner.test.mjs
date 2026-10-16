// Behavioural tests for the Banner primitive (packages/ui/src/primitives.tsx) — the
// app-level status strip. Same harness shape as overlays.test.mjs: node --test can't
// parse TSX, so esbuild bundles src/primitives.tsx (packages external → the suite
// shares one React instance) and react-dom/client renders it into happy-dom under
// React's act(). A real render (not static markup) is used so the `role` attribute
// is observed on the live DOM node.
//
// What these pin (#601 — WCAG 4.1.3: visual tone must not choose live-region
// urgency):
//  - the rendered default is role="status" (a polite live region)
//  - an explicit role="alert" reaches the banner ROOT
//  - a red tone="error" banner with no role stays role="status" — tone does NOT
//    promote it to an assertive alert
//  - role is applied independently of tone, and the root class / DOM structure
//    are byte-for-byte what they were before the prop existed
//  - there is exactly one live region per banner and none nested inside it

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
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/banner.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../primitives.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Banner } = await import(outfile);

const h = React.createElement;

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

async function render(ui) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));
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

describe("Banner — live-region role (WCAG 4.1.3)", () => {
  it("defaults to role=status when no role is passed", async () => {
    await render(h(Banner, { tone: "info", title: "update ready" }, "A new build is available."));
    const banner = document.querySelector(".pl-banner");
    assert.ok(banner, "banner should render");
    assert.equal(banner.getAttribute("role"), "status", "default live region is polite status");
  });

  it("an explicit role=alert reaches the banner root", async () => {
    await render(h(Banner, { tone: "error", role: "alert", title: "connection lost" }, "Reconnecting…"));
    const banner = document.querySelector(".pl-banner");
    assert.equal(banner.getAttribute("role"), "alert", "role=alert must land on the root");
  });

  it("tone=error WITHOUT a role stays role=status — tone does not choose urgency", async () => {
    await render(h(Banner, { tone: "error", title: "gateway down" }, "The model gateway returned 503."));
    const banner = document.querySelector(".pl-banner");
    assert.equal(banner.getAttribute("role"), "status", "a red error banner is still polite unless role=alert is asked for");
    assert.equal(banner.classList.contains("pl-banner--error"), true, "the error tone class is unchanged");
  });

  it("an explicit role=status is honoured (no silent promotion)", async () => {
    await render(h(Banner, { tone: "error", role: "status", title: "quiet error" }, "Logged, not shouted."));
    const banner = document.querySelector(".pl-banner");
    assert.equal(banner.getAttribute("role"), "status", "explicit status is kept");
  });

  it("role is applied independently of tone (alert on a neutral banner)", async () => {
    await render(h(Banner, { tone: "neutral", role: "alert" }, "Urgent but tone-less."));
    const banner = document.querySelector(".pl-banner");
    assert.equal(banner.getAttribute("role"), "alert", "role is not gated on a non-neutral tone");
    assert.equal(banner.classList.contains("pl-banner--neutral"), false, "neutral tone adds no tone modifier");
  });

  it("exposes exactly one live region and nests none inside the banner", async () => {
    await render(
      h(
        Banner,
        {
          tone: "warning",
          role: "alert",
          title: "stale",
          icon: h("svg", null),
          action: h("button", null, "Refresh"),
          onDismiss: () => {},
        },
        "Showing a cached snapshot.",
      ),
    );
    const banner = document.querySelector(".pl-banner");
    // The root is the only live region; nothing inside re-declares status/alert.
    assert.equal(banner.querySelectorAll('[role="status"], [role="alert"]').length, 0, "no nested live region");
    assert.equal(
      document.querySelectorAll('[role="status"], [role="alert"]').length,
      1,
      "the banner root is the single live region in the document",
    );
  });
});

describe("Banner — classes / DOM structure unchanged by the role prop", () => {
  it("default banner keeps exactly `pl-banner pl-banner--<tone>` on the root", async () => {
    await render(h(Banner, { tone: "info" }, "body"));
    const banner = document.querySelector(".pl-banner");
    assert.equal(banner.className, "pl-banner pl-banner--info", "root carries only the base + tone class");
  });

  it("tone=neutral carries only the base class (no tone modifier)", async () => {
    await render(h(Banner, { tone: "neutral" }, "body"));
    const banner = document.querySelector(".pl-banner");
    assert.equal(banner.className, "pl-banner", "neutral adds no modifier");
  });

  it("a caller className is appended after the base + tone classes", async () => {
    await render(h(Banner, { tone: "success", className: "mine" }, "body"));
    const banner = document.querySelector(".pl-banner");
    assert.equal(banner.className, "pl-banner pl-banner--success mine", "className is appended, order unchanged");
  });

  it("renders the icon (aria-hidden), content, action, and dismiss structure", async () => {
    await render(
      h(
        Banner,
        {
          tone: "warning",
          title: "agent stopped",
          icon: h("svg", null),
          action: h("button", { type: "button" }, "Start"),
          onDismiss: () => {},
        },
        "Roxy isn’t running.",
      ),
    );
    const banner = document.querySelector(".pl-banner");
    const icon = banner.querySelector(".pl-banner__icon");
    assert.ok(icon, "icon slot renders");
    assert.equal(icon.getAttribute("aria-hidden"), "true", "icon is decorative");
    assert.ok(banner.querySelector(".pl-banner__title"), "title renders");
    assert.ok(banner.querySelector(".pl-banner__body"), "body renders");
    assert.ok(banner.querySelector(".pl-banner__action"), "action slot renders");
    const dismiss = banner.querySelector(".pl-banner__dismiss");
    assert.ok(dismiss, "dismiss control renders");
    assert.equal(dismiss.getAttribute("aria-label"), "Dismiss", "dismiss keeps its accessible name");
  });

  it("omits the dismiss control when onDismiss is not given", async () => {
    await render(h(Banner, { tone: "info", title: "note" }, "body"));
    const banner = document.querySelector(".pl-banner");
    assert.equal(banner.querySelector(".pl-banner__dismiss"), null, "no dismiss without onDismiss");
  });
});
