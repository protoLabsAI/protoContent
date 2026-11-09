// Behavioural tests for ImageThumb + ThumbnailStrip (@protolabsai/ui/data, #640).
// Same harness as slider.test.mjs: esbuild bundles src/data.tsx (packages
// external → one shared React), driven with react-dom/client inside happy-dom
// under node --test.
//
// What these pin:
//  - ThumbnailStrip is a role="listbox" with an aria-label, aria-orientation and
//    a roving tabindex (exactly one option tabbable); it reuses the DS ScrollArea
//    (.pl-scroll) for horizontal overflow
//  - keyboard: ArrowRight/ArrowLeft (and Up/Down) + Home/End move focus;
//    Enter/Space select, set aria-selected and call onValueChange(id)
//  - ImageThumb standalone is a <button type=button> with aria-pressed; inside a
//    strip it is a role="option" with aria-selected
//  - every thumb has an accessible name; loading sets aria-busy + renders the DS
//    Spinner; pruned renders a placeholder (no <img>) and folds "pruned" into the
//    name; starred / branches add markers + name text; connectors are aria-hidden
//  - the .pl-thumb* / .pl-thumbstrip* CSS is tokens-only, sizes come off the space
//    scale, and the selected (accent) ring + focus-visible (focus) ring are both
//    present and distinct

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
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/data.thumbnails.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../data.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { ImageThumb, ThumbnailStrip } = await import(outfile);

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

// Fire a keydown that bubbles up to the listbox's handler (React root delegation).
async function keydown(el, key) {
  await act(async () => {
    el.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  });
}

const ITEMS = [
  { id: "a", alt: "resize at 10:00", src: "a.png" },
  { id: "b", alt: "crop at 10:05", src: "b.png", branches: 3 },
  { id: "c", alt: "export at 10:10", pruned: true },
];

// Controlled host: mirrors ThumbnailStrip's value and records every onValueChange.
function ControlledStrip({ calls, initialValue, ...rest }) {
  const [value, setValue] = React.useState(initialValue);
  return h(ThumbnailStrip, {
    ...rest,
    value,
    onValueChange: (id) => {
      calls.push(id);
      setValue(id);
    },
  });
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

describe("ThumbnailStrip — listbox structure", () => {
  it("is a role=listbox with aria-label, aria-orientation and reuses .pl-scroll", async () => {
    const c = await render(h(ThumbnailStrip, { items: ITEMS, ariaLabel: "History" }));
    const lb = c.querySelector('[role="listbox"]');
    assert.ok(lb, "renders a listbox");
    assert.equal(lb.getAttribute("aria-label"), "History");
    assert.equal(lb.getAttribute("aria-orientation"), "horizontal");
    assert.ok(lb.classList.contains("pl-scroll"), "reuses the DS ScrollArea class");
  });

  it("renders one option per item, each with a non-empty accessible name", async () => {
    const c = await render(h(ThumbnailStrip, { items: ITEMS, ariaLabel: "History" }));
    const opts = options(c);
    assert.equal(opts.length, ITEMS.length);
    for (const o of opts) assert.ok(o.getAttribute("aria-label"), "every option is named");
  });

  it("keeps exactly one option tabbable (roving tabindex), defaulting to the first", async () => {
    const c = await render(h(ThumbnailStrip, { items: ITEMS, ariaLabel: "History" }));
    const opts = options(c);
    assert.equal(tabbable(opts).length, 1, "exactly one tabbable");
    assert.equal(tabbable(opts)[0], opts[0], "first item is tabbable by default");
  });

  it("makes the selected item the tabbable one and marks aria-selected", async () => {
    const c = await render(h(ThumbnailStrip, { items: ITEMS, ariaLabel: "History", value: "b" }));
    const opts = options(c);
    assert.equal(tabbable(opts).length, 1);
    assert.equal(tabbable(opts)[0], opts[1], "selected item is the tabbable one");
    assert.equal(opts[1].getAttribute("aria-selected"), "true");
    assert.equal(opts[0].getAttribute("aria-selected"), "false");
  });
});

describe("ThumbnailStrip — keyboard (roving focus + selection)", () => {
  it("ArrowRight / ArrowLeft move focus and the roving tabindex", async () => {
    const c = await render(h(ThumbnailStrip, { items: ITEMS, ariaLabel: "History" }));
    const opts = options(c);
    opts[0].focus();
    await keydown(opts[0], "ArrowRight");
    assert.equal(document.activeElement, opts[1], "focus moved to the next item");
    assert.equal(opts[1].getAttribute("tabindex"), "0");
    assert.equal(opts[0].getAttribute("tabindex"), "-1");
    assert.equal(tabbable(opts).length, 1, "still exactly one tabbable");

    await keydown(opts[1], "ArrowLeft");
    assert.equal(document.activeElement, opts[0], "focus moved back");
  });

  it("Home / End jump to the first / last item", async () => {
    const c = await render(h(ThumbnailStrip, { items: ITEMS, ariaLabel: "History" }));
    const opts = options(c);
    opts[0].focus();
    await keydown(opts[0], "End");
    assert.equal(document.activeElement, opts[opts.length - 1], "End → last");
    await keydown(document.activeElement, "Home");
    assert.equal(document.activeElement, opts[0], "Home → first");
  });

  it("Enter selects the focused item: aria-selected + onValueChange(id)", async () => {
    const calls = [];
    const c = await render(h(ControlledStrip, { items: ITEMS, ariaLabel: "History", calls }));
    const opts = options(c);
    opts[0].focus();
    await keydown(opts[0], "ArrowRight"); // focus "b"
    await keydown(document.activeElement, "Enter");
    assert.deepEqual(calls, ["b"], "onValueChange called with the focused id");
    assert.equal(options(c)[1].getAttribute("aria-selected"), "true", "selection reflected");
  });

  it("Space also selects the focused item", async () => {
    const calls = [];
    const c = await render(h(ControlledStrip, { items: ITEMS, ariaLabel: "History", calls }));
    const opts = options(c);
    opts[0].focus();
    await keydown(opts[0], " ");
    assert.deepEqual(calls, ["a"]);
  });

  it("clicking an option selects it", async () => {
    const calls = [];
    const c = await render(h(ControlledStrip, { items: ITEMS, ariaLabel: "History", calls }));
    const opts = options(c);
    await act(async () => opts[2].click());
    assert.deepEqual(calls, ["c"]);
  });
});

describe("ThumbnailStrip — connectors + branches", () => {
  it("connectors render a decorative (aria-hidden) marker between items, off by default", async () => {
    const off = await render(h(ThumbnailStrip, { items: ITEMS, ariaLabel: "History" }));
    assert.equal(off.querySelectorAll(".pl-thumbstrip__connector").length, 0, "no connectors by default");

    const on = await render(h(ThumbnailStrip, { items: ITEMS, ariaLabel: "History", connectors: true }));
    const conns = [...on.querySelectorAll(".pl-thumbstrip__connector")];
    assert.equal(conns.length, ITEMS.length - 1, "one connector between each pair");
    for (const x of conns) assert.equal(x.getAttribute("aria-hidden"), "true", "connectors are decorative");
  });

  it("branches>0 renders a chip and folds the count into the option's name", async () => {
    const c = await render(h(ThumbnailStrip, { items: ITEMS, ariaLabel: "History" }));
    const opts = options(c);
    assert.ok(opts[1].querySelector(".pl-thumb__branches"), "branch chip renders");
    assert.match(opts[1].getAttribute("aria-label"), /3/, "count is in the accessible name");
    assert.equal(opts[0].querySelector(".pl-thumb__branches"), null, "no chip without branches");
  });
});

describe("ImageThumb — standalone element + states", () => {
  it("is a <button type=button> with aria-pressed and an aria-label from alt", async () => {
    const c = await render(h(ImageThumb, { alt: "resize at 10:00", src: "a.png", selected: true }));
    const btn = c.querySelector("button");
    assert.ok(btn, "renders a button");
    assert.equal(btn.getAttribute("type"), "button");
    assert.equal(btn.getAttribute("aria-pressed"), "true");
    assert.equal(btn.getAttribute("aria-label"), "resize at 10:00");
    assert.equal(btn.querySelector("img").getAttribute("alt"), "", "the image is decorative (name is on the button)");
  });

  it("calls onSelect when activated", async () => {
    let clicks = 0;
    const c = await render(h(ImageThumb, { alt: "t", onSelect: () => (clicks += 1) }));
    await act(async () => c.querySelector("button").click());
    assert.equal(clicks, 1);
  });

  it("loading sets aria-busy and renders the DS Spinner; absent otherwise", async () => {
    const busy = await render(h(ImageThumb, { alt: "t", loading: true }));
    assert.equal(busy.querySelector("button").getAttribute("aria-busy"), "true");
    assert.ok(busy.querySelector(".pl-spinner"), "the DS Spinner renders while loading");

    const idle = await render(h(ImageThumb, { alt: "t", src: "a.png" }));
    assert.equal(idle.querySelector("button").getAttribute("aria-busy"), null, "no aria-busy when idle");
  });

  it("pruned renders a placeholder (no image) and folds 'pruned' into the name", async () => {
    const c = await render(h(ImageThumb, { alt: "frame 7", pruned: true, src: "ignored.png" }));
    assert.match(c.querySelector("button").getAttribute("aria-label"), /pruned/);
    assert.ok(c.querySelector(".pl-thumb__placeholder"), "placeholder renders");
    assert.equal(c.querySelector("img"), null, "pruned renders no <img>");
  });

  it("starred renders a marker and folds 'starred' into the name", async () => {
    const c = await render(h(ImageThumb, { alt: "frame 7", starred: true, src: "a.png" }));
    assert.match(c.querySelector("button").getAttribute("aria-label"), /starred/);
    assert.ok(c.querySelector(".pl-thumb__star"), "star marker renders");
  });

  it("renders a badge in a corner slot", async () => {
    const c = await render(h(ImageThumb, { alt: "t", src: "a.png", badge: h("span", null, "NEW") }));
    const badge = c.querySelector(".pl-thumb__badge");
    assert.ok(badge, "badge slot renders");
    assert.equal(badge.textContent, "NEW");
  });
});

// Static CSS checks — happy-dom does no layout, so the tokens-only rule, the space
// scale sizing, and the two rings are pinned by reading the stylesheet partial the
// component ships with.
describe("thumbnails — .pl-thumb* CSS (tokens, sizes, rings)", () => {
  const cssPath = resolve(__dirname, "../../../ui-css/styles/data.css");
  const css = readFileSync(cssPath, "utf8").replace(/\/\*[\s\S]*?\*\//g, ""); // strip comments
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selector: m[1].trim(),
    body: m[2],
  }));
  const thumbRules = rules.filter(
    (r) => r.selector.includes(".pl-thumb") || r.selector.includes(".pl-thumbstrip"),
  );
  const ruleFor = (sel) => thumbRules.find((r) => r.selector === sel);

  it("defines .pl-thumb / .pl-thumbstrip rules", () => {
    assert.ok(thumbRules.length > 0, "the thumbnail partial is present in data.css");
    assert.ok(ruleFor(".pl-thumb"), ".pl-thumb rule exists");
    assert.ok(ruleFor(".pl-thumbstrip"), ".pl-thumbstrip rule exists");
  });

  it("uses only var(--pl-*) tokens — no colour literals", () => {
    for (const r of thumbRules) {
      assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(r.body), `no hex colour in ${r.selector}`);
      assert.ok(!/\b(rgb|rgba|hsl|hsla)\(/.test(r.body), `no rgb/hsl colour in ${r.selector}`);
    }
  });

  it("sizes both sm and md off the space scale", () => {
    const sm = ruleFor(".pl-thumb--sm");
    const md = ruleFor(".pl-thumb--md");
    assert.ok(sm && /--pl-thumb-size:\s*[^;]*var\(--pl-space-/.test(sm.body), "sm size from the space scale");
    assert.ok(md && /--pl-thumb-size:\s*[^;]*var\(--pl-space-/.test(md.body), "md size from the space scale");
  });

  it("shows a selected ring (accent) distinct from the focus-visible ring (focus)", () => {
    const selected = ruleFor(".pl-thumb--selected");
    assert.ok(selected, ".pl-thumb--selected rule exists");
    assert.match(selected.body, /box-shadow:[^;]*var\(--pl-color-accent\)/, "selected uses a 2px accent ring");
    assert.match(selected.body, /0 0 0 2px/, "the selected ring is 2px");

    const focus = thumbRules.find(
      (r) => r.selector.includes(".pl-thumb") && r.selector.includes(":focus-visible"),
    );
    assert.ok(focus, "a :focus-visible rule targets the thumb");
    assert.match(focus.body, /outline:\s*2px\s+solid\s+var\(--pl-color-focus\)/, "focus ring uses the focus token");
  });
});
