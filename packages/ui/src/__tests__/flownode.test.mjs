// Behavioural + CSS tests for FlowNode / FlowPort (@protolabsai/ui/data).
// Same harness as thumbnails.test.mjs: esbuild bundles src/data.tsx (packages
// external → one shared React), driven with react-dom/client inside happy-dom
// under node --test.
//
// What these pin:
//  - FlowNode is a role="group" <div> by default and a native <button type=button>
//    with aria-pressed when onClick is passed; both carry the accessible name
//    "<title>, <kind> step[, human gate][, <status>]"
//  - header (kind tag text, title, gate mark, StatusDot), meta (mono for code /
//    condition), ports (JSX or props array), footer ({ text, timing } or a node)
//  - FlowPort exposes [data-port-anchor] with the port's name / side / type
//  - the .pl-flownode* / .pl-flowport* CSS: every status border, skipped is dashed
//    and not error-coloured, port types differ by SHAPE, focus ring uses
//    --pl-color-focus, and the partial is tokens-only (no literal colours, spacing,
//    radii or font sizes) — in the partial AND the generated plugin-kit.css

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));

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

const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/data.flownode.bundle.mjs");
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
const { FlowNode, FlowPort, flowNodeLabel } = await import(outfile);

const h = React.createElement;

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

const STATUSES = ["queued", "running", "done", "failed", "gated", "cancelled", "skipped"];

describe("FlowNode — root element + accessible name", () => {
  it("is a <div role=group> named '<title>, <kind> step' without onClick", async () => {
    const c = await render(h(FlowNode, { title: "Draft", kind: "agent" }));
    const root = c.firstElementChild;
    assert.equal(root.tagName, "DIV");
    assert.equal(root.getAttribute("role"), "group");
    assert.equal(root.getAttribute("aria-label"), "Draft, agent step");
    assert.equal(c.querySelector("button"), null, "no button without onClick");
    assert.equal(root.getAttribute("aria-pressed"), null);
  });

  it("with onClick it is a native <button type=button> with aria-pressed + the full label", async () => {
    let clicks = 0;
    const c = await render(
      h(FlowNode, { title: "Gate it", kind: "condition", gated: true, status: "gated", selected: true, onClick: () => (clicks += 1) }),
    );
    const btn = c.firstElementChild;
    assert.equal(btn.tagName, "BUTTON");
    assert.equal(btn.getAttribute("type"), "button");
    assert.equal(btn.getAttribute("aria-pressed"), "true");
    assert.equal(btn.getAttribute("aria-label"), "Gate it, condition step, human gate, gated");
    await act(async () => btn.click());
    assert.equal(clicks, 1);
  });

  it("aria-pressed is false when not selected", async () => {
    const c = await render(h(FlowNode, { title: "T", kind: "code", onClick: () => {} }));
    assert.equal(c.querySelector("button").getAttribute("aria-pressed"), "false");
  });

  it("flowNodeLabel composes the optional segments in order", () => {
    assert.equal(flowNodeLabel({ title: "A", kind: "agent" }), "A, agent step");
    assert.equal(flowNodeLabel({ title: "A", kind: "agent", status: "running" }), "A, agent step, running");
    assert.equal(flowNodeLabel({ title: "A", kind: "x", gated: true }), "A, x step, human gate");
  });

  it("the button contains only phrasing content (no block elements)", async () => {
    const c = await render(
      h(FlowNode, {
        title: "T",
        kind: "agent",
        meta: "m",
        onClick: () => {},
        ports: [{ side: "in", name: "a" }],
        footer: { text: "ok", timing: "1s" },
      }),
    );
    const blocks = c.querySelectorAll("button div, button ul, button li, button p");
    assert.equal(blocks.length, 0);
  });
});

describe("FlowNode — header, meta, ports, footer", () => {
  it("renders kind tag text (kindLabel overrides), ellipsised title, gate mark", async () => {
    const c = await render(h(FlowNode, { title: "Check", kind: "condition", kindLabel: "if", gated: true }));
    assert.equal(c.querySelector(".pl-flownode__kind").textContent, "if");
    assert.equal(c.querySelector(".pl-flownode__title").textContent, "Check");
    assert.equal(c.querySelector(".pl-flownode__title").getAttribute("title"), "Check");
    assert.equal(c.querySelector(".pl-flownode__gate").textContent, "gate");
    assert.ok(c.firstElementChild.classList.contains("pl-flownode--kind-condition"));

    const plain = await render(h(FlowNode, { title: "P", kind: "agent" }));
    assert.equal(plain.querySelector(".pl-flownode__kind").textContent, "agent", "kind text by default");
    assert.equal(plain.querySelector(".pl-flownode__gate"), null);
  });

  it("StatusDot renders only when status is set; running pulses", async () => {
    const none = await render(h(FlowNode, { title: "T", kind: "agent" }));
    assert.equal(none.querySelector(".pl-dot"), null);

    const run = await render(h(FlowNode, { title: "T", kind: "agent", status: "running" }));
    const dot = run.querySelector(".pl-dot");
    assert.ok(dot.classList.contains("pl-dot--info"));
    assert.ok(dot.classList.contains("pl-dot--pulse"));

    const done = await render(h(FlowNode, { title: "T", kind: "agent", status: "done" }));
    assert.ok(done.querySelector(".pl-dot--success"));
    assert.equal(done.querySelector(".pl-dot--pulse"), null, "only running pulses");
  });

  it("every status adds its modifier class + data-status", async () => {
    for (const status of STATUSES) {
      const c = await render(h(FlowNode, { title: "T", kind: "agent", status }));
      const root = c.firstElementChild;
      assert.ok(root.classList.contains(`pl-flownode--${status}`), status);
      assert.equal(root.getAttribute("data-status"), status);
    }
  });

  it("meta is mono for code/condition by default, overridable via metaMono", async () => {
    const code = await render(h(FlowNode, { title: "T", kind: "code", meta: "x()" }));
    assert.ok(code.querySelector(".pl-flownode__meta--mono"));
    const agent = await render(h(FlowNode, { title: "T", kind: "agent", meta: "model" }));
    assert.equal(agent.querySelector(".pl-flownode__meta--mono"), null);
    const forced = await render(h(FlowNode, { title: "T", kind: "agent", meta: "a.b", metaMono: true }));
    assert.ok(forced.querySelector(".pl-flownode__meta--mono"));
    const off = await render(h(FlowNode, { title: "T", kind: "agent" }));
    assert.equal(off.querySelector(".pl-flownode__meta"), null, "no meta line without meta");
  });

  it("ports accept JSX children or a props array", async () => {
    const jsx = await render(
      h(FlowNode, { title: "T", kind: "agent", ports: h(FlowPort, { side: "in", name: "prompt", type: "text" }) }),
    );
    assert.equal(jsx.querySelectorAll(".pl-flowport").length, 1);

    const arr = await render(
      h(FlowNode, {
        title: "T",
        kind: "condition",
        ports: [
          { side: "in", name: "entries", type: "json" },
          { side: "out", name: "yes", type: "branch" },
          { side: "out", name: "no", type: "branch" },
        ],
      }),
    );
    const anchors = [...arr.querySelectorAll("[data-port-anchor]")];
    assert.deepEqual(anchors.map((a) => a.getAttribute("data-port-anchor")), ["entries", "yes", "no"]);

    const empty = await render(h(FlowNode, { title: "T", kind: "agent", ports: [] }));
    assert.equal(empty.querySelector(".pl-flownode__ports"), null, "an empty port list renders no section");
  });

  it("footer accepts { text, timing } or a free node", async () => {
    const obj = await render(h(FlowNode, { title: "T", kind: "agent", footer: { text: "done", timing: "1.2s" } }));
    assert.equal(obj.querySelector(".pl-flownode__footer-text").textContent, "done");
    assert.equal(obj.querySelector(".pl-flownode__timing").textContent, "1.2s");

    const node = await render(h(FlowNode, { title: "T", kind: "agent", footer: h("em", null, "custom") }));
    assert.equal(node.querySelector(".pl-flownode__footer em").textContent, "custom");

    const none = await render(h(FlowNode, { title: "T", kind: "agent" }));
    assert.equal(none.querySelector(".pl-flownode__footer"), null);
  });

  it("passes style through so --pl-flownode-width can be overridden", async () => {
    const c = await render(h(FlowNode, { title: "T", kind: "agent", style: { "--pl-flownode-width": "240px" } }));
    assert.equal(c.firstElementChild.style.getPropertyValue("--pl-flownode-width"), "240px");
  });
});

describe("FlowPort", () => {
  it("exposes data-port-anchor with name, side and type, and a decorative anchor", async () => {
    const c = await render(h(FlowPort, { side: "out", name: "draft", type: "json" }));
    const anchor = c.querySelector("[data-port-anchor]");
    assert.equal(anchor.getAttribute("data-port-anchor"), "draft");
    assert.equal(anchor.getAttribute("data-port-side"), "out");
    assert.equal(anchor.getAttribute("data-port-type"), "json");
    assert.equal(anchor.getAttribute("aria-hidden"), "true");
    assert.ok(anchor.classList.contains("pl-flowport__anchor--json"));
    assert.ok(c.querySelector(".pl-flowport--out"));
    assert.equal(c.querySelector(".pl-flowport__name").textContent, "draft");
  });

  it("defaults to text; control adds the dashed modifier and a 'control' type label", async () => {
    const t = await render(h(FlowPort, { side: "in", name: "a" }));
    assert.ok(t.querySelector(".pl-flowport__anchor--text"));
    const ctl = await render(h(FlowPort, { side: "in", name: "go", control: true }));
    assert.ok(ctl.querySelector(".pl-flowport__anchor--control"));
    assert.equal(ctl.querySelector("[data-port-anchor]").getAttribute("data-port-control"), "");
    assert.equal(ctl.querySelector(".pl-flowport__type").textContent, "control");
  });
});

// ── Static CSS checks (happy-dom does no layout) ────────────────────────────────
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
function flowRules(css) {
  return [...strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map((m) => ({ sel: m[1].trim(), body: m[2] }))
    .filter((r) => /\.pl-flow(node|port)/.test(r.sel));
}
function body(rules, selector) {
  const r = rules.find((x) => x.sel === selector);
  return r ? r.body : null;
}

const CSS_FILES = [
  { name: "@protolabsai/ui-css/styles/data.css", css: readFileSync(resolve(__dirname, "../../../ui-css/styles/data.css"), "utf8") },
  { name: "@protolabsai/ui/dist/plugin-kit.css", css: readFileSync(resolve(__dirname, "../../dist/plugin-kit.css"), "utf8") },
];

for (const { name, css } of CSS_FILES) {
  describe(`FlowNode CSS — ${name}`, () => {
    const rules = flowRules(css);

    it("the partial is present", () => {
      assert.ok(body(rules, ".pl-flownode"), ".pl-flownode rule");
      assert.ok(body(rules, ".pl-flowport"), ".pl-flowport rule");
    });

    it("status borders: running/gated/failed/done mapped to status tokens", () => {
      assert.match(body(rules, ".pl-flownode--running"), /var\(--pl-color-status-info\)/);
      assert.match(body(rules, ".pl-flownode--gated"), /var\(--pl-color-status-warning\)/);
      assert.match(body(rules, ".pl-flownode--failed"), /var\(--pl-color-status-error\)/);
      assert.match(body(rules, ".pl-flownode--done"), /color-mix\([^)]*var\(--pl-color-status-success\)\s*55%/);
    });

    it("skipped is dashed on bg with a muted title, and never error-coloured", () => {
      const sk = body(rules, ".pl-flownode--skipped");
      assert.match(sk, /border-style:\s*dashed/);
      assert.match(sk, /background:\s*var\(--pl-color-bg\)/);
      assert.match(body(rules, ".pl-flownode--skipped .pl-flownode__title"), /var\(--pl-color-fg-muted\)/);
      const skippedText = rules.filter((r) => r.sel.includes("--skipped")).map((r) => r.body).join("");
      assert.doesNotMatch(skippedText, /status-error/);
    });

    it("queued / cancelled keep the default border (no modifier rule)", () => {
      assert.equal(body(rules, ".pl-flownode--queued"), null);
      assert.equal(body(rules, ".pl-flownode--cancelled"), null);
      assert.match(body(rules, ".pl-flownode"), /border:\s*var\(--pl-border-width\) solid var\(--pl-flownode-border\)/);
    });

    it("selected = accent border + 1px accent ring; focus-visible uses --pl-color-focus", () => {
      const sel = body(rules, ".pl-flownode--selected");
      assert.match(sel, /--pl-flownode-border:\s*var\(--pl-color-accent\)/);
      assert.match(sel, /box-shadow:\s*0 0 0 var\(--pl-border-width\) var\(--pl-color-accent\)/);
      assert.match(body(rules, ".pl-flownode--interactive:focus-visible"), /outline:\s*2px solid var\(--pl-color-focus\)/);
    });

    it("port types differ by shape: hollow circle / rotated filled diamond / triangle / dashed circle", () => {
      const text = body(rules, ".pl-flowport__anchor--text");
      assert.match(text, /border-radius:\s*50%/);
      assert.match(text, /border:[^;]*solid/);
      const json = body(rules, ".pl-flowport__anchor--json");
      assert.match(json, /rotate\(45deg\)/);
      assert.doesNotMatch(json, /border-radius/);
      assert.match(body(rules, ".pl-flowport__anchor--branch"), /clip-path:\s*polygon/);
      const ctl = body(rules, ".pl-flowport__anchor--control");
      assert.match(ctl, /border:[^;]*dashed/);
      assert.match(ctl, /border-radius:\s*50%/);
    });

    it("width defaults to 184px via an overridable --pl-flownode-width", () => {
      const root = body(rules, ".pl-flownode");
      assert.match(root, /--pl-flownode-width:\s*calc\(var\(--pl-space-2\) \* 23\)/);
      assert.match(root, /width:\s*var\(--pl-flownode-width\)/);
    });

    it("tokens only: no literal colours, and spacing/size/radius/font-size come from tokens", () => {
      const all = rules.map((r) => r.body).join("\n");
      assert.doesNotMatch(all, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(\s*\d/i, "no literal colours");
      const decls = all
        .split(";")
        .map((d) => d.match(/^\s*([a-z-]+)\s*:\s*([\s\S]+)$/))
        .filter(Boolean)
        .map((m) => ({ prop: m[1], value: m[2].trim() }));
      const SCALE = /^(padding|margin|gap|width|height|font-size|border-radius|line-height|top|left|right|bottom)/;
      for (const { prop, value } of decls) {
        if (!SCALE.test(prop)) continue;
        // Every px literal must sit inside a token: no bare "12px", only var()/calc(var()*n)/0/%.
        assert.doesNotMatch(value, /\b\d+(\.\d+)?(px|rem|em)\b/, `${prop}: ${value}`);
      }
    });
  });
}
