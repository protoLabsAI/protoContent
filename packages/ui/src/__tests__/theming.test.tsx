// Behavioral tests for the ThemePanel's WCAG contrast guardrails: the ratio math
// (culori luminance), the AAA / AA / AA-large / FAIL thresholds, and the advisory
// badges — live updates on edits and preset switches, warn treatment on failing
// pairs, accessible labels, and the never-blocks-a-pick contract. Same harness
// shape as overlays.test.mjs (react-dom/client inside happy-dom, node --test),
// except this suite is TSX, so the sibling theming.test.mjs shim esbuild-compiles
// it and imports the bundle; the describe/it blocks register against that runner.

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { act } from "react";
import { Window } from "happy-dom";

// ── DOM globals (must exist before react-dom/client loads, hence the dynamic
// imports below — static imports would hoist above this setup) ─────────────────
const win = new Window({ url: "https://ds.test/" });
const g = globalThis as any;
g.window = win;
g.document = win.document;
// Capture clipboard writes: the export buttons call navigator.clipboard.writeText.
// A proxy keeps win.navigator's real props but records what "Copy …" copies.
let clipboardText: string | null = null;
Object.defineProperty(globalThis, "navigator", {
  value: new Proxy(win.navigator, {
    get(target, prop) {
      if (prop === "clipboard") return { writeText: (t: string) => { clipboardText = t; } };
      return (target as any)[prop];
    },
  }),
  configurable: true,
});
g.HTMLElement = win.HTMLElement;
g.HTMLInputElement = win.HTMLInputElement;
g.HTMLSelectElement = win.HTMLSelectElement;
g.Event = win.Event;
g.MouseEvent = win.MouseEvent;
g.KeyboardEvent = win.KeyboardEvent;
g.localStorage = win.localStorage;
g.getComputedStyle = (win as any).getComputedStyle.bind(win);
g.IS_REACT_ACT_ENVIRONMENT = true;

const { createRoot } = await import("react-dom/client");
const { ThemePanel, BUILTIN_PRESETS, CONTRAST_PAIRS, contrastRatio, wcagLevel, themeToDtcg } = await import("../theming");

// ── Harness ────────────────────────────────────────────────────────────────────
type Root = ReturnType<typeof createRoot>;
let mounts: Array<{ root: Root; container: HTMLElement }> = [];

async function renderPanel(): Promise<HTMLElement> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(<ThemePanel />));
  mounts.push({ root, container });
  return container;
}

/** Set a controlled element's value through the PROTOTYPE setter — bypassing
 *  React's instance-level value tracker so the following event isn't deduped. */
function setNativeValue(el: Element, ctor: any, value: string) {
  Object.getOwnPropertyDescriptor(ctor.prototype, "value")!.set!.call(el, value);
}

async function typeInto(input: HTMLInputElement, value: string) {
  setNativeValue(input, (win as any).HTMLInputElement, value);
  await act(async () => {
    input.dispatchEvent(new (win as any).Event("input", { bubbles: true }));
  });
}

async function choosePreset(id: string) {
  const select = document.querySelector('select[aria-label="Apply preset"]');
  assert.ok(select, "preset select should render");
  setNativeValue(select as Element, (win as any).HTMLSelectElement, id);
  await act(async () => {
    (select as Element).dispatchEvent(new (win as any).Event("change", { bubbles: true }));
  });
}

function pairItem(id: string): HTMLElement {
  const li = document.querySelector(`[data-pair="${id}"]`);
  assert.ok(li, `contrast item for ${id} should render`);
  return li as HTMLElement;
}

function pairBadge(id: string): HTMLElement {
  const badge = pairItem(id).querySelector(".pl-badge");
  assert.ok(badge, `badge for ${id} should render`);
  return badge as HTMLElement;
}

function valueInputFor(cssVar: string): HTMLInputElement {
  const label = document.querySelector(`span[title="${cssVar}"]`)?.closest("label");
  const input = label?.querySelector("input.pl-theme-row__value");
  assert.ok(input, `value input for ${cssVar} should render`);
  return input as HTMLInputElement;
}

async function clickButton(label: string) {
  const btn = [...document.querySelectorAll("button")].find((b) => (b.textContent ?? "").trim() === label);
  assert.ok(btn, `"${label}" button should render`);
  await act(async () => {
    (btn as Element).dispatchEvent(new (win as any).MouseEvent("click", { bubbles: true }));
  });
}

beforeEach(() => {
  mounts = [];
  clipboardText = null;
  win.localStorage.clear();
  document.documentElement.removeAttribute("style");
  document.documentElement.removeAttribute("data-theme");
});

afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

// ── Ratio computation ──────────────────────────────────────────────────────────
describe("contrastRatio — WCAG 2.x via culori luminance", () => {
  it("black on white is 21:1, and the ratio is symmetric", () => {
    assert.ok(Math.abs(contrastRatio("#000000", "#ffffff")! - 21) < 1e-6);
    assert.ok(Math.abs(contrastRatio("#ffffff", "#000000")! - 21) < 1e-6);
  });

  it("identical colors are 1:1", () => {
    assert.ok(Math.abs(contrastRatio("#9b87f2", "#9b87f2")! - 1) < 1e-9);
  });

  it("#767676 on white sits just above the 4.5 AA line", () => {
    const r = contrastRatio("#767676", "#ffffff")!;
    assert.ok(r >= 4.5 && r < 4.6, `expected ~4.54, got ${r}`);
  });

  it("reads any culori-parsable format, not just hex", () => {
    assert.ok(Math.abs(contrastRatio("oklch(1 0 0)", "oklch(0 0 0)")! - 21) < 1e-3);
    assert.ok(Math.abs(contrastRatio("rgb(0, 0, 0)", "#ffffff")! - 21) < 1e-6);
  });

  it("composites a translucent fg over the bg before measuring", () => {
    // Fully transparent white over black IS black — ratio 1, not 21.
    assert.ok(Math.abs(contrastRatio("rgba(255, 255, 255, 0)", "#000000")! - 1) < 1e-9);
    const half = contrastRatio("rgba(255, 255, 255, 0.5)", "#000000")!;
    assert.ok(half > 1 && half < 21, `half-transparent white on black should land between, got ${half}`);
  });

  it("returns null for values that don't parse (mid-edit states)", () => {
    assert.equal(contrastRatio("#0a", "#ffffff"), null);
    assert.equal(contrastRatio("#ffffff", "not-a-color"), null);
  });
});

// ── Thresholds ─────────────────────────────────────────────────────────────────
describe("wcagLevel — badge thresholds", () => {
  it("AAA at and above 7.0", () => {
    assert.equal(wcagLevel(21), "AAA");
    assert.equal(wcagLevel(7), "AAA");
  });

  it("AA from 4.5 up to (not including) 7.0", () => {
    assert.equal(wcagLevel(6.99), "AA");
    assert.equal(wcagLevel(4.5), "AA");
  });

  it("AA-large from 3.0 up to (not including) 4.5", () => {
    assert.equal(wcagLevel(4.49), "AA-large");
    assert.equal(wcagLevel(3), "AA-large");
  });

  it("FAIL below 3.0", () => {
    assert.equal(wcagLevel(2.99), "FAIL");
    assert.equal(wcagLevel(1), "FAIL");
  });
});

// ── Panel badges ───────────────────────────────────────────────────────────────
describe("ThemePanel contrast badges", () => {
  it("watches exactly the four required pairs", () => {
    assert.deepEqual(
      CONTRAST_PAIRS.map((p) => [p.fg, p.bg]),
      [
        ["--pl-color-fg", "--pl-color-bg"],
        ["--pl-color-fg-muted", "--pl-color-bg"],
        ["--pl-color-fg-on-accent", "--pl-color-accent"],
        ["--pl-color-fg", "--pl-color-bg-raised"],
      ],
    );
  });

  it("renders a badge per pair whose accessible label carries pair name, ratio, and level", async () => {
    await renderPanel();
    assert.equal(document.querySelectorAll("[data-pair]").length, CONTRAST_PAIRS.length);
    for (const p of CONTRAST_PAIRS) {
      const aria = pairItem(p.id).getAttribute("aria-label") ?? "";
      assert.ok(aria.startsWith(`${p.name}:`), `${p.id} aria-label names the pair, got "${aria}"`);
      assert.match(aria, /contrast \d+(\.\d+)? to 1/, `${p.id} aria-label carries the ratio`);
      assert.match(aria, /(AAA|AA|AA-large|FAIL)$/, `${p.id} aria-label carries the level`);
      // The badge agrees with the exported computation over the live token values.
      const expected = wcagLevel(contrastRatio(valueInputFor(p.fg).value, valueInputFor(p.bg).value)!);
      const text = pairBadge(p.id).textContent ?? "";
      assert.ok(text.startsWith(`${expected} `), `${p.id} badge should show ${expected}, got "${text}"`);
    }
    // The default dark theme's fg/bg pairing is comfortably AAA.
    assert.match(pairBadge("fg-bg").textContent ?? "", /^AAA /);
  });

  it("updates live as the operator edits, with warn treatment on a failing pair", async () => {
    await renderPanel();
    await typeInto(valueInputFor("--pl-color-fg"), "#0a0a0c"); // fg == default dark bg
    const badge = pairBadge("fg-bg");
    assert.equal(badge.textContent, "FAIL 1.00:1");
    assert.match(badge.className, /pl-badge--warning/, "failing pair gets the warning badge tone");
    assert.match(pairItem("fg-bg").className, /pl-theme-contrast--fail/);
    assert.match(pairItem("fg-bg").getAttribute("aria-label") ?? "", /FAIL$/);
    // The fg/bg-raised pair collapses too — near-identical darks.
    assert.match(pairBadge("fg-bg-raised").textContent ?? "", /^FAIL /);
  });

  it("never blocks the pick — a failing value still applies (advisory-only)", async () => {
    await renderPanel();
    const input = valueInputFor("--pl-color-fg");
    await typeInto(input, "#0a0a0c");
    assert.equal(input.disabled, false, "value input stays editable after a failing pick");
    assert.equal(input.value, "#0a0a0c", "the failing value is accepted, not reverted");
    assert.equal(
      document.documentElement.style.getPropertyValue("--pl-color-fg"),
      "#0a0a0c",
      "the failing value is painted onto the document",
    );
    for (const swatch of document.querySelectorAll("input[type=color]")) {
      assert.equal((swatch as HTMLInputElement).disabled, false, "no color picker is ever disabled");
    }
  });

  it("recomputes when a preset is applied", async () => {
    await renderPanel();
    const midnight = BUILTIN_PRESETS.find((p) => p.id === "midnight")!;
    const ratio = contrastRatio(midnight.overrides["--pl-color-fg"], midnight.overrides["--pl-color-bg"])!;
    await choosePreset("midnight");
    assert.equal(pairBadge("fg-bg").textContent, `${wcagLevel(ratio)} ${ratio.toFixed(2)}:1`);
  });

  it("shows a placeholder while a value is unparseable mid-edit", async () => {
    await renderPanel();
    await typeInto(valueInputFor("--pl-color-fg"), "#0a"); // half-typed hex
    assert.equal(pairBadge("fg-bg").textContent, "—");
    assert.match(pairItem("fg-bg").getAttribute("aria-label") ?? "", /not computable/);
  });
});

// ── DTCG (W3C Design Tokens) serialization ───────────────────────────────────────
describe("themeToDtcg — effective theme → DTCG document", () => {
  it("emits role-grouped color tokens with $value + $type, bare leaf names", () => {
    const doc = themeToDtcg() as any;
    // The canonical known token: color.brand.lavender, resolved value + color type.
    assert.deepEqual(doc.color.brand.lavender, { $value: "#9b87f2", $type: "color" });
    // Every semantic role group nests under its own key.
    for (const key of ["brand", "accent", "surfaces", "text", "status", "borders"]) {
      assert.ok(doc.color[key], `color.${key} group should be present`);
    }
    // Bare names are kept (no "--pl-color-…" prefixes leak into the tree).
    assert.ok(doc.color.brand["lavender-deep"], "named tokens keep bare names");
    assert.equal(JSON.stringify(doc).includes("--pl-"), false, "no CSS var names in the DTCG tree");
  });

  it("tags shape tokens as dimension under a 'dimension' group", () => {
    const doc = themeToDtcg() as any;
    assert.deepEqual(doc.dimension.radius, { $value: "4px", $type: "dimension" });
    assert.deepEqual(doc.dimension["border-width"], { $value: "1px", $type: "dimension" });
  });

  it("puts dark effective values at the root and light under a 'light' key tagged mode:light", () => {
    const doc = themeToDtcg() as any;
    // Accent differs between modes in the base theme: dark #9b87f2 vs light #6366f1.
    assert.equal(doc.color.accent.accent.$value, "#9b87f2");
    assert.deepEqual(doc.light.color.accent.accent, {
      $value: "#6366f1",
      $type: "color",
      $extensions: { mode: "light" },
    });
    // The light subtree mirrors the same role groups + dimension group.
    assert.ok(doc.light.color.brand.lavender);
    assert.equal(doc.light.dimension.radius.$extensions.mode, "light");
    // Dark tokens do NOT carry the light extension.
    assert.equal(doc.color.brand.lavender.$extensions, undefined);
  });

  it("lets an active override win over the base value in BOTH modes", () => {
    const doc = themeToDtcg({ "--pl-color-accent": "#ff0000" }) as any;
    assert.equal(doc.color.accent.accent.$value, "#ff0000");
    assert.equal(doc.light.color.accent.accent.$value, "#ff0000");
    // Untouched tokens keep their per-mode base values.
    assert.equal(doc.color.brand.lavender.$value, "#9b87f2");
  });
});

// ── Copy DTCG button wiring (Copy CSS / Copy JSON untouched) ─────────────────────
describe("ThemePanel export buttons", () => {
  it("Copy DTCG copies a valid DTCG document from the effective theme, even when clean", async () => {
    await renderPanel();
    await clickButton("Copy DTCG");
    assert.ok(clipboardText, "clipboard should receive text");
    const doc = JSON.parse(clipboardText!);
    assert.deepEqual(doc.color.brand.lavender, { $value: "#9b87f2", $type: "color" });
    assert.equal(doc.dimension.radius.$type, "dimension");
    assert.equal(doc.light.color.brand.lavender.$extensions.mode, "light");
  });

  it("Copy DTCG reflects a live override", async () => {
    await renderPanel();
    await typeInto(valueInputFor("--pl-color-accent"), "#ff0000");
    await clickButton("Copy DTCG");
    const doc = JSON.parse(clipboardText!);
    assert.equal(doc.color.accent.accent.$value, "#ff0000");
    assert.equal(doc.light.color.accent.accent.$value, "#ff0000");
  });

  it("Copy CSS still emits only the :root override diff", async () => {
    await renderPanel();
    await typeInto(valueInputFor("--pl-color-accent"), "#ff0000");
    await clickButton("Copy CSS");
    assert.equal(clipboardText, ":root {\n  --pl-color-accent: #ff0000;\n}");
  });

  it("Copy JSON still emits { mode, overrides }", async () => {
    await renderPanel();
    await typeInto(valueInputFor("--pl-color-accent"), "#ff0000");
    await clickButton("Copy JSON");
    assert.deepEqual(JSON.parse(clipboardText!), { mode: "dark", overrides: { "--pl-color-accent": "#ff0000" } });
  });
});
