// Behavioural tests for ImageDropzone (@protolabsai/ui/forms, #641).
// Same harness as thumbnails.test.mjs: esbuild bundles src/forms.tsx (packages
// external → one shared React), driven with react-dom/client inside happy-dom
// under node --test.
//
// What these pin:
//  - the drop target is a focusable role="button", named from `label`, with the
//    hidden <input type="file" accept> behind it
//  - click, Enter and Space all open the file browser (we spy on input.click)
//  - drop (dataTransfer.files) and paste (clipboardData.files) both read the file
//    to a data URL and call onFile(file, dataUrl)
//  - a file whose type doesn't match `accept` renders an error inside role="alert"
//    and never calls onFile
//  - dragover toggles the accent class; dragleave clears it
//  - the filled state (value set) shows the preview + a labelled Clear button that
//    calls onClear; compact reuses ImageThumb md
//  - no free-text media-reference field is ever rendered (the only input is the file one)
//  - the .pl-dropzone* CSS is tokens-only and carries the inset surface, dashed
//    border-strong, drag-over accent border and a focus-visible ring

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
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
globalThis.File = window.File;
globalThis.FileReader = window.FileReader;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/forms.dropzone.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../forms.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { ImageDropzone } = await import(outfile);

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

const target = (c) => c.querySelector('[role="button"]');
const fileInput = (c) => c.querySelector('input[type="file"]');

const pngFile = () => new window.File(["binary-bytes"], "photo.png", { type: "image/png" });
const txtFile = () => new window.File(["plain"], "notes.txt", { type: "text/plain" });

// Fire a bubbling keydown so it reaches React's root-delegated handler.
async function keydown(el, key) {
  await act(async () => {
    el.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  });
}

// Dispatch a drop/paste/drag event carrying files. React copies `dataTransfer` /
// `clipboardData` off the native event onto its synthetic event, so attaching them
// to a bubbling Event is enough to exercise the handlers.
async function fireWithFiles(el, type, file) {
  const ev = new window.Event(type, { bubbles: true, cancelable: true });
  const data = { files: file ? [file] : [] };
  Object.defineProperty(ev, type === "paste" ? "clipboardData" : "dataTransfer", {
    value: data,
    configurable: true,
  });
  await act(async () => {
    el.dispatchEvent(ev);
  });
}

// Let FileReader.onload (async) run, then flush any resulting React work.
async function flushReader() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
  });
}

beforeEach(() => {
  mounts = [];
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("ImageDropzone — structure + accessible name", () => {
  it("is a focusable role=button named from label, over a hidden file input with accept", async () => {
    const c = await render(h(ImageDropzone, { label: "Upload image", accept: "image/*", onFile() {} }));
    const t = target(c);
    assert.ok(t, "renders a role=button target");
    assert.equal(t.getAttribute("aria-label"), "Upload image", "named from label");
    assert.equal(t.getAttribute("tabindex"), "0", "keyboard-focusable");
    const input = fileInput(c);
    assert.ok(input, "hidden file input present");
    assert.equal(input.getAttribute("accept"), "image/*", "accept forwarded to the input");
  });

  it("renders no free-text media-reference field (the only input is the file one)", async () => {
    const c = await render(h(ImageDropzone, { label: "Upload image", hint: "PNG or JPG", onFile() {} }));
    assert.equal(c.querySelector('input[type="text"]'), null, "no text field");
    assert.equal(c.querySelector("textarea"), null, "no textarea");
    assert.equal(c.querySelectorAll("input").length, 1, "exactly one input");
    assert.equal(fileInput(c).getAttribute("type"), "file", "…and it is the file input");
  });

  it("associates the hint via aria-describedby", async () => {
    const c = await render(h(ImageDropzone, { label: "Upload image", hint: "PNG or JPG", onFile() {} }));
    const t = target(c);
    const describedby = t.getAttribute("aria-describedby");
    assert.ok(describedby, "aria-describedby set when a hint is given");
    const hintEl = c.querySelector(`#${describedby}`);
    assert.ok(hintEl, "the described element exists");
    assert.equal(hintEl.textContent, "PNG or JPG");
  });
});

describe("ImageDropzone — open the browser (click / Enter / Space)", () => {
  // Spy on the hidden input's click: opening the browser == input.click().
  function renderWithSpy() {
    return render(h(ImageDropzone, { label: "Upload image", onFile() {} })).then((c) => {
      let opened = 0;
      fileInput(c).click = () => {
        opened += 1;
      };
      return { c, opens: () => opened };
    });
  }

  it("click opens the browser", async () => {
    const { c, opens } = await renderWithSpy();
    await act(async () => target(c).dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
    assert.equal(opens(), 1);
  });

  it("Enter opens the browser", async () => {
    const { c, opens } = await renderWithSpy();
    await keydown(target(c), "Enter");
    assert.equal(opens(), 1);
  });

  it("Space opens the browser", async () => {
    const { c, opens } = await renderWithSpy();
    await keydown(target(c), " ");
    assert.equal(opens(), 1);
  });

  it("a disabled dropzone is out of the tab order and does not open", async () => {
    const c = await render(h(ImageDropzone, { label: "Upload image", disabled: true, onFile() {} }));
    const t = target(c);
    assert.equal(t.getAttribute("tabindex"), "-1", "removed from the tab order");
    assert.equal(t.getAttribute("aria-disabled"), "true");
    let opened = 0;
    fileInput(c).click = () => (opened += 1);
    await keydown(t, "Enter");
    await act(async () => t.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
    assert.equal(opened, 0, "disabled never opens the browser");
  });
});

describe("ImageDropzone — drop + paste deliver a file", () => {
  it("drop reads the file to a data URL and calls onFile(file, dataUrl)", async () => {
    const calls = [];
    const c = await render(h(ImageDropzone, { label: "Upload image", onFile: (file, url) => calls.push({ file, url }) }));
    const file = pngFile();
    await fireWithFiles(target(c), "drop", file);
    await flushReader();
    assert.equal(calls.length, 1, "onFile called once");
    assert.equal(calls[0].file, file, "onFile receives the dropped file");
    assert.match(calls[0].url, /^data:image\/png/, "…and its data URL");
  });

  it("paste (clipboard files) also calls onFile", async () => {
    const calls = [];
    const c = await render(h(ImageDropzone, { label: "Upload image", onFile: (file, url) => calls.push({ file, url }) }));
    const file = pngFile();
    await fireWithFiles(target(c), "paste", file);
    await flushReader();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].file, file);
    assert.match(calls[0].url, /^data:/);
  });

  it("dragover sets the accent class; dragleave clears it", async () => {
    const c = await render(h(ImageDropzone, { label: "Upload image", onFile() {} }));
    const t = target(c);
    await fireWithFiles(t, "dragover", pngFile());
    assert.ok(t.classList.contains("pl-dropzone__target--dragover"), "drag-over accents the border");
    await act(async () => t.dispatchEvent(new window.Event("dragleave", { bubbles: true })));
    assert.ok(!t.classList.contains("pl-dropzone__target--dragover"), "dragleave clears it");
  });
});

describe("ImageDropzone — invalid type", () => {
  it("renders an error inside role=alert and does not call onFile", async () => {
    const calls = [];
    const c = await render(h(ImageDropzone, { label: "Upload image", accept: "image/*", onFile: () => calls.push(1) }));
    await fireWithFiles(target(c), "drop", txtFile());
    await flushReader();
    const alert = c.querySelector('[role="alert"]');
    assert.ok(alert, "an error is announced in a role=alert region");
    assert.ok(alert.querySelector(".pl-callout--error"), "rendered with the DS Callout error tone");
    assert.equal(calls.length, 0, "a rejected file never reaches onFile");
  });

  it("accepts a matching file even when accept is a .ext list", async () => {
    const calls = [];
    const c = await render(h(ImageDropzone, { label: "Logo", accept: ".png,.jpg", onFile: (f, u) => calls.push({ f, u }) }));
    await fireWithFiles(target(c), "drop", pngFile());
    await flushReader();
    assert.equal(calls.length, 1, "a .png matches the .ext filter");
    assert.equal(c.querySelector('[role="alert"]'), null, "no error for an accepted file");
  });
});

describe("ImageDropzone — filled state", () => {
  const DATA_URL = "data:image/png;base64,aGVsbG8=";

  it("shows the preview + a labelled Clear button that calls onClear", async () => {
    let cleared = 0;
    const c = await render(
      h(ImageDropzone, { label: "Upload image", value: DATA_URL, onClear: () => (cleared += 1), onFile() {} }),
    );
    const img = c.querySelector("img");
    assert.ok(img, "the preview image renders");
    assert.equal(img.getAttribute("src"), DATA_URL);
    assert.equal(c.querySelector('[role="button"]'), null, "no drop target in the filled state");
    const clear = [...c.querySelectorAll("button")].find((b) => b.textContent.trim() === "Clear");
    assert.ok(clear, "a Clear button labelled 'Clear' is present");
    await act(async () => clear.click());
    assert.equal(cleared, 1, "Clear calls onClear");
  });

  it("compact reuses ImageThumb md for the filled preview", async () => {
    const c = await render(h(ImageDropzone, { label: "Logo", value: DATA_URL, compact: true, onClear() {}, onFile() {} }));
    const thumb = c.querySelector(".pl-thumb");
    assert.ok(thumb, "the filled compact preview is an ImageThumb");
    assert.ok(thumb.classList.contains("pl-thumb--md"), "sized md");
    assert.ok([...c.querySelectorAll("button")].some((b) => b.textContent.trim() === "Clear"), "Clear button present");
  });

  it("compact empty renders a square thumb-sized slot (no free-text field)", async () => {
    const c = await render(h(ImageDropzone, { label: "Logo", compact: true, onFile() {} }));
    const t = target(c);
    assert.ok(t.classList.contains("pl-dropzone__target--compact"), "compact slot class applied");
    assert.equal(c.querySelector('input[type="text"]'), null, "no text field");
    assert.equal(c.querySelector("textarea"), null, "no textarea");
  });
});

describe("ImageDropzone — edge cases", () => {
  it("treats an empty-string value as 'no image' (stays on the drop target)", async () => {
    // The common `useState("")` state must show the picker, not a broken filled <img>.
    const c = await render(h(ImageDropzone, { label: "Upload image", value: "", onFile() {} }));
    assert.ok(target(c), "the drop target is still rendered");
    assert.equal(c.querySelector("img"), null, "no empty preview image");
    assert.ok(fileInput(c), "the file input is still available");
  });

  it("compact still has an accessible name when label is a non-string node", async () => {
    // A ReactNode label can't ride aria-label; the (visually-hidden) label text must
    // stay in the a11y tree so the thumb-sized role=button is still named.
    const c = await render(
      h(ImageDropzone, { label: h("span", null, "Brand logo"), compact: true, onFile() {} }),
    );
    const t = target(c);
    assert.equal(t.getAttribute("aria-label"), null, "no aria-label for a non-string label");
    const lbl = t.querySelector(".pl-dropzone__label");
    assert.ok(lbl, "the label element is rendered as the name source");
    assert.ok(lbl.classList.contains("pl-dropzone__label--sr"), "and visually hidden in compact");
    assert.equal(lbl.textContent, "Brand logo", "carrying the label text");
  });

  it("surfaces a FileReader error in role=alert and does not call onFile", async () => {
    const orig = globalThis.FileReader;
    class ErroringFileReader {
      readAsDataURL() {
        setTimeout(() => this.onerror && this.onerror(new window.Event("error")), 0);
      }
    }
    globalThis.FileReader = ErroringFileReader;
    try {
      const calls = [];
      const c = await render(h(ImageDropzone, { label: "Upload image", onFile: () => calls.push(1) }));
      await fireWithFiles(target(c), "drop", pngFile());
      await flushReader();
      const alert = c.querySelector('[role="alert"]');
      assert.ok(alert, "a read failure is announced in role=alert");
      assert.ok(alert.querySelector(".pl-callout--error"), "with the DS Callout error tone");
      assert.equal(calls.length, 0, "a failed read never reaches onFile");
    } finally {
      globalThis.FileReader = orig;
    }
  });
});

// Static CSS checks — happy-dom does no layout, so the tokens-only rule, the inset
// surface, the dashed border-strong, the drag-over accent and the focus ring are
// pinned by reading the stylesheet partial the component ships with.
describe("dropzone — .pl-dropzone* CSS (tokens, surface, border, rings)", () => {
  const cssPath = resolve(__dirname, "../../../ui-css/styles/forms.css");
  const css = readFileSync(cssPath, "utf8").replace(/\/\*[\s\S]*?\*\//g, ""); // strip comments
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selector: m[1].trim(),
    body: m[2],
  }));
  const dzRules = rules.filter((r) => r.selector.includes(".pl-dropzone"));
  const ruleFor = (sel) => dzRules.find((r) => r.selector === sel);

  it("defines .pl-dropzone rules", () => {
    assert.ok(dzRules.length > 0, "the dropzone partial is present in forms.css");
    assert.ok(ruleFor(".pl-dropzone__target"), ".pl-dropzone__target rule exists");
  });

  it("uses only var(--pl-*) tokens — no colour literals", () => {
    for (const r of dzRules) {
      assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(r.body), `no hex colour in ${r.selector}`);
      assert.ok(!/\b(rgb|rgba|hsl|hsla)\(/.test(r.body), `no rgb/hsl colour in ${r.selector}`);
    }
  });

  it("carries the inset surface + dashed border-strong, and accents on drag-over", () => {
    const base = ruleFor(".pl-dropzone__target");
    assert.match(base.body, /background:\s*var\(--pl-color-bg-inset\)/, "inset surface");
    assert.match(base.body, /border:[^;]*dashed[^;]*var\(--pl-color-border-strong\)/, "dashed border-strong");
    const drag = ruleFor(".pl-dropzone__target--dragover");
    assert.match(drag.body, /border-color:\s*var\(--pl-color-accent\)/, "drag-over uses the accent border");
  });

  it("has a focus-visible ring and a token radius", () => {
    const focus = dzRules.find((r) => r.selector.includes(".pl-dropzone__target") && r.selector.includes(":focus-visible"));
    assert.ok(focus, "a :focus-visible rule targets the drop target");
    assert.match(focus.body, /outline:\s*2px\s+solid\s+var\(--pl-color-focus\)/, "focus ring uses the focus token");
    assert.match(ruleFor(".pl-dropzone__target").body, /border-radius:\s*var\(--pl-radius-/, "radius from a --pl-radius token");
  });
});
