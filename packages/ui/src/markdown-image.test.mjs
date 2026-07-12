// Behavioral tests for the markdown kit's image renderer (MarkdownImage) — the
// component <Markdown> wires into streamdown via `components={{ img }}`. The package
// exports raw .tsx, so the test compiles src/markdown-image.tsx with esbuild
// (packages external — same react instance as the test) and drives it with
// react-dom/client inside a happy-dom document, all under the existing node --test
// runner. Covers: streamdown-parity rendering (stable data-streamdown hooks,
// load/error fallback), the action cluster (download / fullscreen / open-in-new-tab),
// imageControls gating, download semantics (blob save + window.open fallback), and
// the Lightbox portal landing on <body> (outside .pl-markdown).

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
globalThis.HTMLImageElement = window.HTMLImageElement;
globalThis.HTMLAnchorElement = window.HTMLAnchorElement;
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Deterministic <img> loading model: happy-dom doesn't fetch images, so pin
// `complete` false — load/error arrive only via events the tests dispatch.
Object.defineProperty(window.HTMLImageElement.prototype, "complete", {
  get: () => false,
  configurable: true,
});

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../node_modules/.cache/pl-ui-tests/markdown-image.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "markdown-image.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { MarkdownImage, ImageControlsContext } = await import(outfile);

const h = React.createElement;

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

async function render(ui) {
  const container = document.createElement("div");
  container.className = "pl-markdown"; // where the component really lives
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));
  mounts.push({ root, container });
  return container;
}

function renderImage(props = {}, controls) {
  const img = h(MarkdownImage, { src: "https://ds.test/pic.png", alt: "A chart", ...props });
  return render(controls === undefined ? img : h(ImageControlsContext.Provider, { value: controls }, img));
}

async function fire(el, event) {
  await act(async () => {
    el.dispatchEvent(event);
  });
}

const click = (el) => fire(el, new window.MouseEvent("click", { bubbles: true, cancelable: true }));
const load = (container) =>
  fire(container.querySelector('img[data-streamdown="image"]'), new window.Event("load"));

const realFetch = globalThis.fetch;
const realOpen = window.open;
const realCreateObjectURL = URL.createObjectURL;
const realRevokeObjectURL = URL.revokeObjectURL;

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
  globalThis.fetch = realFetch;
  window.open = realOpen;
  URL.createObjectURL = realCreateObjectURL;
  URL.revokeObjectURL = realRevokeObjectURL;
});

// ── Tests ──────────────────────────────────────────────────────────────────────
describe("MarkdownImage — rendering parity with streamdown", () => {
  it("renders wrapper/image with the stable data-streamdown hooks and passthrough attrs", async () => {
    const c = await renderImage({ className: "from-md" });
    const wrapper = c.querySelector('[data-streamdown="image-wrapper"]');
    assert.ok(wrapper, "wrapper with data-streamdown=image-wrapper");
    const img = wrapper.querySelector('img[data-streamdown="image"]');
    assert.ok(img, "img with data-streamdown=image");
    assert.equal(img.getAttribute("src"), "https://ds.test/pic.png");
    assert.equal(img.getAttribute("alt"), "A chart");
    assert.equal(img.getAttribute("class"), "from-md");
  });

  it("renders nothing without a src", async () => {
    const c = await render(h(MarkdownImage, { alt: "no src" }));
    assert.equal(c.innerHTML, "");
  });

  it("holds the action cluster until the image loads, then shows all three buttons", async () => {
    const c = await renderImage();
    assert.equal(c.querySelector(".pl-md-img-actions"), null, "no cluster pre-load");
    await load(c);
    const cluster = c.querySelector(".pl-md-img-actions");
    assert.ok(cluster, "cluster after load");
    const labels = [...cluster.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"));
    assert.deepEqual(labels, ["Download image", "View fullscreen", "Open in new tab"]);
  });

  it("shows the cluster pre-load when explicit dimensions make layout stable", async () => {
    const c = await renderImage({ width: 640, height: 200 });
    assert.ok(c.querySelector(".pl-md-img-actions"), "cluster with width/height, no load event");
  });

  it("swaps in the fallback (and drops the chrome) when the image errors", async () => {
    const c = await renderImage();
    await load(c); // cluster visible…
    await fire(c.querySelector('img[data-streamdown="image"]'), new window.Event("error"));
    const fallback = c.querySelector('[data-streamdown="image-fallback"]');
    assert.ok(fallback, "fallback element present");
    assert.match(fallback.textContent, /Image not available/);
    assert.equal(c.querySelector('img[data-streamdown="image"]').style.display, "none", "img hidden");
    assert.equal(c.querySelector(".pl-md-img-actions"), null, "no cluster on a broken image");
  });
});

describe("MarkdownImage — imageControls gating", () => {
  it("drops individual buttons when their flag is false", async () => {
    const c = await renderImage({}, { download: false, openInNewTab: false });
    await load(c);
    const labels = [...c.querySelectorAll(".pl-md-img-actions button")].map((b) =>
      b.getAttribute("aria-label"),
    );
    assert.deepEqual(labels, ["View fullscreen"]);
  });

  it("renders no cluster at all when every control is off", async () => {
    const c = await renderImage({}, { download: false, fullscreen: false, openInNewTab: false });
    await load(c);
    assert.equal(c.querySelector(".pl-md-img-actions"), null);
  });
});

describe("MarkdownImage — actions", () => {
  it("open-in-new-tab calls window.open with noopener", async () => {
    const calls = [];
    window.open = (...args) => void calls.push(args);
    const c = await renderImage();
    await load(c);
    await click(c.querySelector('button[aria-label="Open in new tab"]'));
    assert.deepEqual(calls, [["https://ds.test/pic.png", "_blank", "noopener"]]);
  });

  it("download saves the fetched blob via an anchor (URL path extension wins)", async () => {
    globalThis.fetch = async () => ({ blob: async () => new Blob(["x"], { type: "image/png" }) });
    const objectUrls = [];
    URL.createObjectURL = (blob) => {
      objectUrls.push(blob);
      return "blob:ds-test";
    };
    URL.revokeObjectURL = () => {};
    const anchors = [];
    const anchorClick = window.HTMLAnchorElement.prototype.click;
    window.HTMLAnchorElement.prototype.click = function () {
      anchors.push({ href: this.getAttribute("href"), download: this.getAttribute("download") });
    };
    try {
      const c = await renderImage(); // src ends in /pic.png → usable path extension
      await load(c);
      await click(c.querySelector('button[aria-label="Download image"]'));
      await act(async () => {}); // flush the async handler
      assert.equal(objectUrls.length, 1, "blob object URL created");
      assert.deepEqual(anchors, [{ href: "blob:ds-test", download: "pic.png" }]);
    } finally {
      window.HTMLAnchorElement.prototype.click = anchorClick;
    }
  });

  it("download infers the extension from the blob MIME when the URL has none", async () => {
    globalThis.fetch = async () => ({ blob: async () => new Blob(["x"], { type: "image/webp" }) });
    URL.createObjectURL = () => "blob:ds-test";
    URL.revokeObjectURL = () => {};
    const anchors = [];
    const anchorClick = window.HTMLAnchorElement.prototype.click;
    window.HTMLAnchorElement.prototype.click = function () {
      anchors.push(this.getAttribute("download"));
    };
    try {
      const c = await renderImage({ src: "https://ds.test/render", alt: "A chart" });
      await load(c);
      await click(c.querySelector('button[aria-label="Download image"]'));
      await act(async () => {});
      assert.deepEqual(anchors, ["A chart.webp"]);
    } finally {
      window.HTMLAnchorElement.prototype.click = anchorClick;
    }
  });

  it("download falls back to window.open when the fetch fails", async () => {
    globalThis.fetch = async () => {
      throw new Error("network down");
    };
    const calls = [];
    window.open = (...args) => void calls.push(args);
    const c = await renderImage();
    await load(c);
    await click(c.querySelector('button[aria-label="Download image"]'));
    await act(async () => {});
    assert.deepEqual(calls, [["https://ds.test/pic.png", "_blank"]]);
  });
});

describe("MarkdownImage — Lightbox (fullscreen)", () => {
  it("opens a body-portaled lightbox outside .pl-markdown and closes on Escape", async () => {
    const c = await renderImage();
    await load(c);
    await click(c.querySelector('button[aria-label="View fullscreen"]'));

    const overlay = document.querySelector(".pl-overlay--lightbox");
    assert.ok(overlay, "lightbox overlay rendered");
    assert.equal(overlay.parentElement, document.body, "portals to <body>");
    assert.equal(overlay.closest(".pl-markdown"), null, "lands OUTSIDE the .pl-markdown scope");
    const img = overlay.querySelector("img.pl-lightbox__img");
    assert.equal(img.getAttribute("src"), "https://ds.test/pic.png");
    assert.ok(overlay.querySelector('button[aria-label="Close"]'), "close button");

    await fire(document, new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    assert.equal(document.querySelector(".pl-overlay--lightbox"), null, "Escape closes");
  });
});
