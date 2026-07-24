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
Object.defineProperty(globalThis, "navigator", { value: win.navigator, configurable: true });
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
const { ThemePanel, BUILTIN_PRESETS, CONTRAST_PAIRS, contrastRatio, wcagLevel } = await import("../theming");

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

beforeEach(() => {
  mounts = [];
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
