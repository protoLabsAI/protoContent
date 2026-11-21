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

import type { StoredTheme, ThemePreset } from "../theming";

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
g.HTMLTextAreaElement = win.HTMLTextAreaElement;
g.Event = win.Event;
g.MouseEvent = win.MouseEvent;
g.KeyboardEvent = win.KeyboardEvent;
g.localStorage = win.localStorage;
g.getComputedStyle = (win as any).getComputedStyle.bind(win);
g.IS_REACT_ACT_ENVIRONMENT = true;
// happy-dom reports a LIGHT OS by default; the panel follows the OS scheme when nothing
// is stored, so pin a dark OS (the suite's baseline) — individual tests override it.
(win as any).matchMedia = (q: string) => ({ matches: q.includes("dark"), media: q, addEventListener() {}, removeEventListener() {} });

const { createRoot } = await import("react-dom/client");
const { baseFor } = await import("../themes/base");
const { FAMILY_VALUES_0_61 } = await import("../themes/legacy");
const {
  ThemePanel,
  BUILTIN_PRESETS,
  CONTRAST_PAIRS,
  THEME_FAMILIES,
  THEME_FAMILY_GROUPS,
  auditThemeFamily,
  auditThemeVariant,
  contrastRatio,
  themeFamilyBlob,
  wcagLevel,
  parseImportedPalette,
} = await import("../theming");

// ── Harness ────────────────────────────────────────────────────────────────────
type Root = ReturnType<typeof createRoot>;
let mounts: Array<{ root: Root; container: HTMLElement }> = [];

/** Mount the panel. It opens on the preset gallery; `customize` switches to the
 *  token rows first, for tests that read or edit individual values. */
async function renderPanel(
  opts: { customize?: boolean; presets?: ThemePreset[]; onChange?: (theme: StoredTheme) => void } = {},
): Promise<HTMLElement> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(<ThemePanel presets={opts.presets} onChange={opts.onChange} />));
  mounts.push({ root, container });
  if (opts.customize) await click(buttonByText("customize"));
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

async function typeIntoArea(el: HTMLTextAreaElement, value: string) {
  setNativeValue(el, (win as any).HTMLTextAreaElement, value);
  await act(async () => {
    el.dispatchEvent(new (win as any).Event("input", { bubbles: true }));
  });
}

async function click(el: Element) {
  await act(async () => {
    el.dispatchEvent(new (win as any).MouseEvent("click", { bubbles: true }));
  });
}

function buttonByText(text: string): HTMLButtonElement {
  const btn = Array.from(document.querySelectorAll("button")).find((b) => (b.textContent ?? "").trim() === text);
  assert.ok(btn, `button "${text}" should render`);
  return btn as HTMLButtonElement;
}

function importTextarea(): HTMLTextAreaElement {
  const ta = document.querySelector("textarea.pl-theme-import__textarea");
  assert.ok(ta, "import textarea should render");
  return ta as HTMLTextAreaElement;
}

function importPair(container: HTMLElement, id: string): HTMLElement {
  const li = container.querySelector(`[data-import-pair="${id}"]`);
  assert.ok(li, `imported contrast pair ${id} should render`);
  return li as HTMLElement;
}

function familyTile(id: string): HTMLButtonElement {
  const tile = document.querySelector(`button[data-family="${id}"]`);
  assert.ok(tile, `gallery tile for ${id} should render`);
  return tile as HTMLButtonElement;
}

async function chooseFamily(id: string) {
  await click(familyTile(id));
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
    await renderPanel({ customize: true });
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
    await renderPanel({ customize: true });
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
    await renderPanel({ customize: true });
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

  it("recomputes when a theme family is applied", async () => {
    await renderPanel();
    const midnight = THEME_FAMILIES.find((f) => f.id === "midnight")!;
    const ratio = contrastRatio(midnight.dark["--pl-color-fg"], midnight.dark["--pl-color-bg"])!;
    await chooseFamily("midnight");
    assert.equal(pairBadge("fg-bg").textContent, `${wcagLevel(ratio)} ${ratio.toFixed(2)}:1`);
  });

  it("shows a placeholder while a value is unparseable mid-edit", async () => {
    await renderPanel({ customize: true });
    await typeInto(valueInputFor("--pl-color-fg"), "#0a"); // half-typed hex
    assert.equal(pairBadge("fg-bg").textContent, "—");
    assert.match(pairItem("fg-bg").getAttribute("aria-label") ?? "", /not computable/);
  });
});

// ── Import validator (parse, never throws) ───────────────────────────────────────
describe("parseImportedPalette", () => {
  it("accepts a well-formed {mode, overrides} blob", () => {
    const res = parseImportedPalette(
      JSON.stringify({ mode: "light", overrides: { "--pl-color-accent": "#fff", "--pl-radius": "8px" } }),
    );
    assert.equal(res.ok, true);
    assert.deepEqual(res.value, { mode: "light", overrides: { "--pl-color-accent": "#fff", "--pl-radius": "8px" } });
  });

  it("rejects — never throws — malformed JSON, a bad mode, a non-`--pl-` key, and a non-string value", () => {
    for (const bad of [
      "{ not json",
      JSON.stringify({ mode: "sepia", overrides: {} }),
      JSON.stringify({ mode: "dark", overrides: { "color-accent": "#fff" } }),
      JSON.stringify({ mode: "dark", overrides: { "--pl-color-accent": 12 } }),
      JSON.stringify(["dark", {}]),
      JSON.stringify({ mode: "dark", overrides: ["#fff"] }),
    ]) {
      const res = parseImportedPalette(bad);
      assert.equal(res.ok, false, `should reject: ${bad}`);
      assert.ok((res as { error: string }).error.length > 0, "carries a legible message");
    }
  });
});

// ── Import palette (paste → preview → apply) ─────────────────────────────────────
describe("parseImportedPalette — family fields", () => {
  it("accepts an optional preset and edits, and rejects malformed ones", () => {
    const base = { mode: "dark", overrides: { "--pl-color-accent": "#fff" } };
    const ok = parseImportedPalette(JSON.stringify({ ...base, preset: "nord", edits: ["--pl-color-accent"] }));
    assert.deepEqual(ok, { ok: true, value: { ...base, preset: "nord", edits: ["--pl-color-accent"] } });
    assert.equal(parseImportedPalette(JSON.stringify({ ...base, preset: 3 })).ok, false);
    assert.equal(parseImportedPalette(JSON.stringify({ ...base, edits: ["accent"] })).ok, false);
    assert.equal(parseImportedPalette(JSON.stringify({ ...base, edits: "--pl-color-accent" })).ok, false);
  });
});

describe("ThemePanel import palette", () => {
  async function openImport() {
    await click(buttonByText("Import"));
  }

  it("previews a valid blob (swatches + badges) then applies it, writing + persisting", async () => {
    const container = await renderPanel();
    await openImport();
    const overrides = { "--pl-color-accent": "#f59e0b", "--pl-color-bg": "#101014" };
    await typeIntoArea(importTextarea(), JSON.stringify({ mode: "dark", overrides }));

    // Before Preview: no preview surface, Apply gated off.
    assert.equal(container.querySelector(".pl-theme-import__preview"), null);
    assert.equal(buttonByText("Apply").disabled, true);

    await click(buttonByText("Preview"));

    // A swatch per color override and the four contrast badges.
    assert.equal(container.querySelectorAll("[data-import-swatch]").length, 2);
    assert.equal(container.querySelectorAll("[data-import-pair]").length, CONTRAST_PAIRS.length);

    // Preview mutated NEITHER the document NOR persistence.
    assert.equal(document.documentElement.style.getPropertyValue("--pl-color-accent"), "");
    assert.equal(document.documentElement.style.getPropertyValue("--pl-color-bg"), "");
    assert.equal(win.localStorage.getItem("pl-theme"), null);

    // Apply is now enabled; committing writes to the document + persists.
    assert.equal(buttonByText("Apply").disabled, false);
    await click(buttonByText("Apply"));

    assert.equal(document.documentElement.getAttribute("data-theme"), "dark");
    assert.equal(document.documentElement.style.getPropertyValue("--pl-color-accent"), "#f59e0b");
    assert.equal(document.documentElement.style.getPropertyValue("--pl-color-bg"), "#101014");
    assert.deepEqual(JSON.parse(win.localStorage.getItem("pl-theme")!), { mode: "dark", overrides });

    // The import surface closes on a successful apply.
    assert.equal(container.querySelector(".pl-theme-import"), null);
  });

  it("swatch and badge labels are accessible (pair/value, and pair name + ratio + level)", async () => {
    const container = await renderPanel();
    await openImport();
    await typeIntoArea(importTextarea(), JSON.stringify({ mode: "dark", overrides: { "--pl-color-accent": "#f59e0b" } }));
    await click(buttonByText("Preview"));

    const swatch = container.querySelector("[data-import-swatch]")!;
    assert.equal(swatch.getAttribute("aria-label"), "--pl-color-accent: #f59e0b");
    for (const p of CONTRAST_PAIRS) {
      const aria = importPair(container, p.id).getAttribute("aria-label") ?? "";
      assert.ok(aria.startsWith(`${p.name}:`), `${p.id} names the pair, got "${aria}"`);
      assert.match(aria, /(contrast \d+(\.\d+)? to 1|not computable) — (AAA|AA|AA-large|FAIL|no rating)$/);
    }
  });

  const INVALID: Array<{ name: string; text: string }> = [
    { name: "malformed JSON", text: "{ mode: dark }" },
    { name: "a non-`--pl-` key", text: JSON.stringify({ mode: "dark", overrides: { "color-accent": "#fff" } }) },
    { name: "a non-string value", text: JSON.stringify({ mode: "dark", overrides: { "--pl-color-accent": 12 } }) },
    { name: "an invalid mode", text: JSON.stringify({ mode: "sepia", overrides: {} }) },
  ];
  for (const c of INVALID) {
    it(`surfaces an inline error for ${c.name} — no preview, no mutation`, async () => {
      const container = await renderPanel();
      await openImport();
      await typeIntoArea(importTextarea(), c.text);
      await click(buttonByText("Preview"));

      // Legible, associated, announced error.
      const err = container.querySelector(".pl-theme-import__error");
      assert.ok(err, "inline error should render");
      assert.equal(err!.getAttribute("role"), "alert");
      assert.equal(err!.getAttribute("aria-live"), "polite");
      assert.ok((err!.textContent ?? "").trim().length > 0, "error message is legible");
      assert.equal(importTextarea().getAttribute("aria-describedby"), err!.getAttribute("id"));

      // No preview, Apply stays gated, and neither the document nor storage changed.
      assert.equal(container.querySelector(".pl-theme-import__preview"), null);
      assert.equal(buttonByText("Apply").disabled, true);
      assert.equal(document.documentElement.style.getPropertyValue("--pl-color-accent"), "");
      assert.equal(document.documentElement.getAttribute("data-theme"), null);
      assert.equal(win.localStorage.getItem("pl-theme"), null);
    });
  }

  it("preview badges reflect the INCOMING palette (overrides layered on the incoming base), not the live document", async () => {
    const container = await renderPanel({ customize: true });
    // The live default-dark fg/bg pairing is comfortably AAA.
    assert.match(pairBadge("fg-bg").textContent ?? "", /^AAA /);

    await openImport();

    // (1) Full override: incoming fg == bg collapses the pair to FAIL — a value that
    // is impossible to read off the live AAA document, proving resolution against
    // the blob's own overrides.
    await typeIntoArea(
      importTextarea(),
      JSON.stringify({ mode: "dark", overrides: { "--pl-color-fg": "#0a0a0c", "--pl-color-bg": "#0a0a0c" } }),
    );
    await click(buttonByText("Preview"));
    assert.equal(importPair(container, "fg-bg").querySelector(".pl-badge")!.textContent, "FAIL 1.00:1");
    assert.match(importPair(container, "fg-bg").getAttribute("aria-label") ?? "", /contrast 1\.00 to 1 — FAIL$/);

    // (2) Partial override: only bg is set, so fg is layered from the incoming DARK
    // base (equal to the live dark fg) — proving base-layering, not a document read.
    const darkFg = valueInputFor("--pl-color-fg").value;
    const bg2 = "#3a3a3a";
    await typeIntoArea(importTextarea(), JSON.stringify({ mode: "dark", overrides: { "--pl-color-bg": bg2 } }));
    await click(buttonByText("Preview"));
    const ratio2 = contrastRatio(darkFg, bg2)!;
    assert.equal(
      importPair(container, "fg-bg").querySelector(".pl-badge")!.textContent,
      `${wcagLevel(ratio2)} ${ratio2.toFixed(2)}:1`,
    );

    // Throughout, the live document badge is untouched — still AAA.
    assert.match(pairBadge("fg-bg").textContent ?? "", /^AAA /);
    assert.equal(document.documentElement.style.getPropertyValue("--pl-color-bg"), "");
  });

  it("gates Apply on a valid preview and re-gates when the text is edited", async () => {
    const container = await renderPanel();
    await openImport();

    // Nothing pasted → Apply disabled.
    assert.equal(buttonByText("Apply").disabled, true);

    // Invalid → error, Apply stays disabled.
    await typeIntoArea(importTextarea(), "not json");
    await click(buttonByText("Preview"));
    assert.ok(container.querySelector(".pl-theme-import__error"));
    assert.equal(buttonByText("Apply").disabled, true);

    // Valid → preview → Apply enabled.
    await typeIntoArea(importTextarea(), JSON.stringify({ mode: "light", overrides: { "--pl-color-accent": "#fff" } }));
    await click(buttonByText("Preview"));
    assert.equal(buttonByText("Apply").disabled, false);

    // Editing the text invalidates the stale preview → Apply disabled again.
    await typeIntoArea(importTextarea(), JSON.stringify({ mode: "light", overrides: { "--pl-color-accent": "#eee" } }));
    assert.equal(buttonByText("Apply").disabled, true);
    assert.equal(container.querySelector(".pl-theme-import__preview"), null);
  });

  it("Cancel clears the textarea, error, and preview without touching the document", async () => {
    const container = await renderPanel();
    await openImport();
    await typeIntoArea(importTextarea(), JSON.stringify({ mode: "dark", overrides: { "--pl-color-accent": "#f59e0b" } }));
    await click(buttonByText("Preview"));
    assert.ok(container.querySelector(".pl-theme-import__preview"));

    await click(buttonByText("Cancel"));
    assert.equal(container.querySelector(".pl-theme-import"), null);
    assert.equal(document.documentElement.style.getPropertyValue("--pl-color-accent"), "");
    assert.equal(win.localStorage.getItem("pl-theme"), null);

    // Reopening starts fresh — the textarea is empty.
    await openImport();
    assert.equal(importTextarea().value, "");
  });
});

// ── Theme families ───────────────────────────────────────────────────────────────

describe("theme family registry", () => {
  it("has unique ids and a non-empty gallery group for every declared group", () => {
    const ids = THEME_FAMILIES.map((f) => f.id);
    assert.equal(new Set(ids).size, ids.length, "family ids are unique");
    for (const group of THEME_FAMILY_GROUPS) {
      assert.ok(THEME_FAMILIES.some((f) => f.group === group), `group ${group} has families`);
    }
    for (const f of THEME_FAMILIES) assert.ok(THEME_FAMILY_GROUPS.includes(f.group), `${f.id} is in a listed group`);
  });

  for (const family of THEME_FAMILIES) {
    it(`${family.id} clears the shipping bar in both modes`, () => {
      assert.deepEqual(auditThemeFamily(family), []);
    });
  }

  // A host that merges a saved blob token-by-token (protoAgent's boot merge) would leak
  // a token only one variant sets into the other mode after a toggle + reload.
  it("every family's dark and light variants override the same tokens", () => {
    for (const f of THEME_FAMILIES) {
      assert.deepEqual(Object.keys(f.light).sort(), Object.keys(f.dark).sort(), `${f.id} token sets match`);
    }
  });

  it("the stock dark base clears the bar", () => {
    assert.deepEqual(auditThemeVariant("dark", {}), []);
  });

  it("the stock light base clears the bar", () => {
    assert.deepEqual(auditThemeVariant("light", {}), []);
  });

  it("flags what it claims to — contrast, completeness, ramp, collisions, unknown tokens", () => {
    const messages = (mode: "dark" | "light", o: Record<string, string>) => auditThemeVariant(mode, o).map((i) => i.message);
    assert.ok(messages("dark", { "--pl-color-fg": "#0a0a0c" }).includes("fg/bg 1.00 < 4.5"));
    assert.deepEqual(messages("dark", { "--pl-color-nope": "#fff" }), ["unknown token --pl-color-nope"]);

    const partial = messages("dark", { "--pl-color-accent": "#b8a6f5" });
    for (const k of ["accent-hover", "accent-fg", "focus", "fg-on-accent"]) {
      assert.ok(partial.includes(`accent set but --pl-color-${k} missing`), `flags missing ${k}`);
    }
    assert.ok(partial.some((m) => m.includes("--pl-gradient-brand missing")));
    assert.ok(partial.some((m) => m.includes("chart-series1 missing")));

    const sunkenHover = messages("dark", {
      "--pl-color-bg": "#101012",
      "--pl-color-bg-inset": "#08080a",
      "--pl-color-bg-raised": "#202024",
      "--pl-color-bg-hover": "#18181b",
      "--pl-color-bg-subtle": "#28282d",
    });
    assert.ok(sunkenHover.some((m) => m.startsWith("dark ramp: bg-hover must be lighter than bg-raised")));

    const warning = "oklch(0.78 0.12 75)"; // the stock dark warning
    const collide = messages("dark", {
      "--pl-color-accent": warning,
      "--pl-color-accent-hover": "oklch(0.84 0.11 75)",
      "--pl-color-accent-fg": "oklch(0.84 0.11 75)",
      "--pl-color-focus": warning,
      "--pl-color-fg-on-accent": "#0a0a0c",
      "--pl-color-chart-series1": warning,
      "--pl-gradient-brand": "linear-gradient(135deg, #fff 0%, #eee 50%, #ddd 100%)",
    });
    assert.ok(collide.some((m) => m.startsWith("accent collides with status-warning")));
  });

  it("flags the follow-up rules — muted on subtle/inset, borders, look-alikes, translucency", () => {
    const messages = (mode: "dark" | "light", o: Record<string, string>) => auditThemeVariant(mode, o).map((i) => i.message);
    assert.ok(messages("dark", { "--pl-color-fg-muted": "#3a3a40" }).some((m) => m.startsWith("muted/subtle ")));
    assert.ok(messages("dark", { "--pl-color-fg-muted": "#3a3a40" }).some((m) => m.startsWith("muted/inset ")));

    const inverted = messages("dark", { "--pl-color-border": "rgba(255, 255, 255, 0.30)", "--pl-color-border-strong": "rgba(255, 255, 255, 0.12)" });
    assert.ok(inverted.some((m) => m.startsWith("border-strong/bg ") && m.includes("< 1.4")));
    assert.ok(inverted.some((m) => m.includes("is not stronger than border")));
    assert.ok(messages("dark", { "--pl-color-border": "#0a0a0c" }).some((m) => m.startsWith("border/bg 1.00")));

    // A near-gray accent identical to a near-gray info: no hue to separate them.
    const gray = "oklch(0.72 0.04 250)";
    const lookAlike = messages("dark", { "--pl-color-accent": gray, "--pl-color-status-info": gray });
    assert.ok(lookAlike.some((m) => m.startsWith("accent is a look-alike of status-info")));
    const twins = messages("dark", { "--pl-color-status-success": "oklch(0.75 0.01 150)", "--pl-color-status-error": "oklch(0.75 0.01 30)" });
    assert.ok(twins.some((m) => m.startsWith("status-success and status-error are look-alikes")));

    // A translucent hover is measured over the page ground, not as if opaque.
    const seeThrough = messages("light", {
      "--pl-color-accent-hover": "oklch(0.35 0.2 275 / 12%)",
    });
    assert.ok(seeThrough.some((m) => m.startsWith("onAccent/accentHover ")), "white text on a 12% wash fails");
    assert.ok(messages("dark", { "--pl-color-bg": "rgba(10, 10, 12, 0.5)" }).includes("bg must be opaque"));
  });

  it("flags collapsed text tiers, and measures ramps / statuses / look-alikes as painted", () => {
    const messages = (mode: "dark" | "light", o: Record<string, string>) => auditThemeVariant(mode, o).map((i) => i.message);
    assert.ok(messages("dark", { "--pl-color-fg-muted": "#d8d8d8" }).some((m) => m.startsWith("fg/muted tiers ")));
    assert.ok(messages("dark", { "--pl-color-fg-subtle": "#9d9da6" }).some((m) => m.startsWith("muted/faint tiers ")));

    // Borders on cards: strong must beat soft on bg-raised too, and equal doesn't count.
    const cardOnly = messages("dark", { "--pl-color-border": "rgba(255, 255, 255, 0.16)", "--pl-color-border-strong": "rgba(255, 255, 255, 0.16)" });
    assert.ok(cardOnly.some((m) => m.startsWith("border-strong/bg-raised") && m.includes("is not stronger than border")));
    const faintBorder = auditThemeVariant("dark", { "--pl-color-border": "rgba(255, 255, 255, 0.02)" }).find((i) => i.message.startsWith("border/bg-raised "));
    assert.ok(faintBorder?.vars.includes("--pl-color-bg-raised"), "a card-border issue involves bg-raised");
    assert.ok(messages("dark", { "--pl-color-border": "rgba(255, 255, 255, 0.02)" }).some((m) => m.startsWith("border/bg ")));

    // Translucent surfaces that paint in the right order are NOT a ramp violation.
    const washes = messages("dark", {
      "--pl-color-bg": "#0a0a0c",
      "--pl-color-bg-inset": "#060608",
      "--pl-color-bg-raised": "rgba(255, 255, 255, 0.06)",
      "--pl-color-bg-hover": "rgba(255, 255, 255, 0.10)",
      "--pl-color-bg-subtle": "rgba(255, 255, 255, 0.12)",
    });
    assert.ok(!washes.some((m) => m.includes("ramp")), `no ramp issue for ordered washes: ${washes.join(" | ")}`);

    // Muted and faint just over 1 apart are too close; the floor is 1.3, not merely "different".
    assert.ok(messages("dark", { "--pl-color-fg-subtle": "#8e8e96" }).some((m) => m.startsWith("muted/faint tiers ")));

    // A status on a translucent card is measured over the composited card.
    const darkWashCard = messages("dark", { "--pl-color-bg-raised": "rgba(255, 255, 255, 0.04)", "--pl-color-bg-hover": "rgba(255, 255, 255, 0.07)", "--pl-color-bg-subtle": "rgba(255, 255, 255, 0.10)" });
    assert.ok(!darkWashCard.some((m) => m.startsWith("status-")), `statuses read on a dark wash card: ${darkWashCard.join(" | ")}`);

    // A translucent status is measured as painted.
    assert.ok(messages("dark", { "--pl-color-status-success": "oklch(0.72 0.13 145 / 25%)" }).some((m) => m.startsWith("status-success/bg ")));

    // Out-of-gamut twins that paint the same red are look-alikes.
    const twins = messages("dark", { "--pl-color-status-success": "oklch(0.7 0.37 20)", "--pl-color-status-info": "oklch(0.7 0.37 50)" });
    assert.ok(twins.some((m) => m.startsWith("status-success and status-info are look-alikes")), twins.join(" | "));
  });

  it("a pair over a translucent fill implicates bg too, so a family repainting bg answers for it", () => {
    // White text on a 35% indigo wash: readable over the near-black stock bg (the wash
    // composites dark), unreadable once a family repaints bg light.
    const seeThroughAccent = { "--pl-color-accent": "rgba(99, 102, 241, 0.35)", "--pl-color-fg-on-accent": "#ffffff" };
    const baseOf = (mode: "dark" | "light") => ({ ...baseFor(mode), ...seeThroughAccent });
    assert.ok(!auditThemeVariant("dark", {}, baseOf("dark")).some((i) => i.message.startsWith("onAccent/accent ")), "passes over the stock bg");
    const family = (dark: Record<string, string>) => ({ id: "probe", name: "Probe", group: "Moods" as const, blurb: "x", dark, light: {} });
    const surfaces = {
      "--pl-color-bg": "#f0f0f4",
      "--pl-color-bg-inset": "#e8e8ee",
      "--pl-color-bg-raised": "#f4f4f8",
      "--pl-color-bg-hover": "#f7f7fa",
      "--pl-color-bg-subtle": "#fafafc",
    };
    assert.ok(auditThemeFamily(family(surfaces), baseOf).some((m) => m.startsWith("dark: onAccent/accent ")));
  });

  it("holds a family accountable only for pairs it overrides", () => {
    // A probe base with debt of its own: a 2:1 warning and a 4:1 button label.
    const debt = { "--pl-color-status-warning": "oklch(0.80 0.16 92)", "--pl-color-fg-on-accent": "#d8d8ff" };
    const baseOf = (mode: "dark" | "light") => (mode === "light" ? { ...baseFor("light"), ...debt } : baseFor("dark"));
    assert.ok(auditThemeVariant("light", {}, baseOf("light")).length > 0, "the probe base really has debt");

    const family = (light: Record<string, string>) => ({ id: "probe", name: "Probe", group: "Moods" as const, blurb: "x", dark: {}, light });
    assert.deepEqual(auditThemeFamily(family({}), baseOf), [], "base debt alone is not the family's");
    const repaintedBg = auditThemeFamily(
      family({
        "--pl-color-bg": "#f6f7f9",
        "--pl-color-bg-raised": "#ffffff",
        "--pl-color-bg-subtle": "#eceef2",
        "--pl-color-bg-hover": "#e4e7ec",
        "--pl-color-bg-inset": "#eef0f4",
      }),
      baseOf,
    );
    assert.ok(repaintedBg.some((m) => m.startsWith("light: status-warning/bg ")), "repainting bg makes warning/bg its own");
    assert.ok(!repaintedBg.some((m) => m.includes("onAccent/accent")), "untouched accent pair stays inherited");
  });

  it("derives two single-mode BUILTIN_PRESETS per family, with unique ids", () => {
    assert.equal(BUILTIN_PRESETS.length, THEME_FAMILIES.length * 2);
    assert.equal(new Set(BUILTIN_PRESETS.map((p) => p.id)).size, BUILTIN_PRESETS.length);
    const family = THEME_FAMILIES.find((f) => f.id === "claudia")!;
    const light = BUILTIN_PRESETS.find((p) => p.id === "claudia-light")!;
    assert.equal(light.mode, "light");
    assert.deepEqual(light.overrides, family.light);
  });

  it("keeps every pre-family preset id resolvable, on the variant it became", () => {
    const expected: Array<[string, string, "dark" | "light"]> = [
      ["pl-dark", "protolabs", "dark"],
      ["pl-light", "protolabs", "light"],
      ["steel", "steel", "dark"],
      ["walnut", "walnut", "dark"],
      ["stone-light", "walnut", "light"],
      ["midnight", "midnight", "dark"],
      ["amber", "amber", "dark"],
      ["teal", "teal", "dark"],
      ["rose", "rose", "dark"],
      ["ocean", "ocean", "dark"],
      ["claudia", "claudia", "dark"],
    ];
    for (const [id, familyId, mode] of expected) {
      const preset = BUILTIN_PRESETS.find((p) => p.id === id);
      assert.ok(preset, `legacy preset id ${id} resolves`);
      assert.equal(preset!.mode, mode);
      assert.deepEqual(preset!.overrides, THEME_FAMILIES.find((f) => f.id === familyId)![mode]);
    }
  });

  it("themeFamilyBlob builds the persisted blob for a variant, null for an unknown id", () => {
    const f = THEME_FAMILIES.find((x) => x.id === "midnight")!;
    assert.deepEqual(themeFamilyBlob("midnight", "light"), { mode: "light", overrides: f.light, preset: "midnight", edits: [] });
    assert.equal(themeFamilyBlob("no-such-family", "dark"), null);
  });
});

describe("ThemePanel preset gallery", () => {
  const styleOf = (cssVar: string) => document.documentElement.style.getPropertyValue(cssVar);
  const stored = () => JSON.parse(win.localStorage.getItem("pl-theme")!);

  it("renders a tile per family under its group, none active by default", async () => {
    const container = await renderPanel();
    assert.equal(container.querySelectorAll("button[data-family]").length, THEME_FAMILIES.length);
    for (const group of THEME_FAMILY_GROUPS) {
      const section = container.querySelector(`section[aria-label="${group} themes"]`);
      assert.ok(section, `${group} section renders`);
      const expected = THEME_FAMILIES.filter((f) => f.group === group).length;
      assert.equal(section!.querySelectorAll("button[data-family]").length, expected);
    }
    assert.equal(container.querySelectorAll('button[data-family][aria-pressed="true"]').length, 0);
  });

  it("applying a family paints its current-mode variant and persists the family id", async () => {
    await renderPanel();
    const f = THEME_FAMILIES.find((x) => x.id === "claudia")!;
    await chooseFamily("claudia");
    for (const [k, v] of Object.entries(f.dark)) assert.equal(styleOf(k), v, `${k} painted`);
    assert.deepEqual(stored(), { mode: "dark", overrides: f.dark, preset: "claudia", edits: [] });
    assert.equal(familyTile("claudia").getAttribute("aria-pressed"), "true");
  });

  it("the mode toggle moves to the family's other variant — no dark-tuned values left behind", async () => {
    await renderPanel();
    const f = THEME_FAMILIES.find((x) => x.id === "amber")!;
    await chooseFamily("amber");
    await click(buttonByText("light"));

    assert.equal(document.documentElement.getAttribute("data-theme"), "light");
    assert.deepEqual(stored(), { mode: "light", overrides: f.light, preset: "amber", edits: [] });
    for (const [k, v] of Object.entries(f.light)) assert.equal(styleOf(k), v, `${k} is the light value`);
    for (const k of Object.keys(f.dark)) {
      if (!(k in f.light)) assert.equal(styleOf(k), "", `${k} (dark-only) is cleared`);
    }
    assert.equal(familyTile("amber").getAttribute("aria-pressed"), "true");
  });

  it("applies the light variant when the panel is in light mode, not edited until a token changes", async () => {
    const container = await renderPanel();
    await click(buttonByText("light"));
    const f = THEME_FAMILIES.find((x) => x.id === "nord")!;
    await chooseFamily("nord");
    assert.deepEqual(stored(), { mode: "light", overrides: f.light, preset: "nord", edits: [] });
    assert.equal(styleOf("--pl-color-bg"), f.light["--pl-color-bg"]);
    assert.doesNotMatch(container.querySelector('button[data-family="nord"]')!.textContent ?? "", /edited/);
  });

  it("carries an edit to a token the family itself sets", async () => {
    await renderPanel();
    const f = THEME_FAMILIES.find((x) => x.id === "amber")!;
    await chooseFamily("amber");
    await click(buttonByText("customize"));
    await typeInto(valueInputFor("--pl-color-accent"), "#123456");
    await click(buttonByText("light"));
    assert.deepEqual(stored(), {
      mode: "light",
      overrides: { ...f.light, "--pl-color-accent": "#123456" },
      preset: "amber",
      edits: ["--pl-color-accent"],
    });
  });

  it("with nothing stored and no data-theme, starts in the OS color scheme", async () => {
    const w = win as any;
    const original = w.matchMedia;
    w.matchMedia = (q: string) => ({ matches: q.includes("light"), media: q, addEventListener() {}, removeEventListener() {} });
    try {
      await renderPanel();
      assert.equal(buttonByText("light").getAttribute("aria-pressed"), "true");
      await chooseFamily("nord");
      assert.equal(stored().mode, "light");
      assert.equal(document.documentElement.getAttribute("data-theme"), "light");
    } finally {
      w.matchMedia = original;
    }
  });

  it("carries the user's own edits across the toggle and marks the tile edited", async () => {
    const container = await renderPanel();
    const f = THEME_FAMILIES.find((x) => x.id === "midnight")!;
    await chooseFamily("midnight");
    await click(buttonByText("customize"));
    await typeInto(valueInputFor("--pl-color-accent"), "#ff00aa");
    await click(buttonByText("light"));

    assert.deepEqual(stored(), {
      mode: "light",
      overrides: { ...f.light, "--pl-color-accent": "#ff00aa" },
      preset: "midnight",
      edits: ["--pl-color-accent"],
    });
    assert.equal(styleOf("--pl-color-bg"), f.light["--pl-color-bg"]);
    assert.equal(styleOf("--pl-color-accent"), "#ff00aa");
    await click(buttonByText("presets"));
    assert.match(container.querySelector('button[data-family="midnight"]')!.textContent ?? "", /edited/);
  });

  it("without a family (an imported palette), the toggle keeps the overrides and flips only the base", async () => {
    await renderPanel();
    await click(buttonByText("Import"));
    const overrides = { "--pl-color-accent": "#f59e0b" };
    await typeIntoArea(importTextarea(), JSON.stringify({ mode: "dark", overrides }));
    await click(buttonByText("Preview"));
    await click(buttonByText("Apply"));
    await click(buttonByText("light"));
    assert.deepEqual(stored(), { mode: "light", overrides });
    assert.equal(styleOf("--pl-color-accent"), "#f59e0b");
  });

  it("Reset clears the family and every override", async () => {
    await renderPanel();
    await chooseFamily("steel");
    await click(buttonByText(`Reset (${Object.keys(THEME_FAMILIES.find((x) => x.id === "steel")!.dark).length})`));
    assert.deepEqual(stored(), { mode: "dark", overrides: {} });
    assert.equal(styleOf("--pl-color-bg"), "");
    assert.equal(familyTile("steel").getAttribute("aria-pressed"), "false");
  });

  it("restores the active family from a persisted blob on mount", async () => {
    win.localStorage.setItem("pl-theme", JSON.stringify(themeFamilyBlob("walnut", "light")));
    await renderPanel();
    assert.equal(familyTile("walnut").getAttribute("aria-pressed"), "true");
    assert.equal(document.documentElement.getAttribute("data-theme"), "light");
  });

  it("saves the current look under Saved and re-applies it in its own mode", async () => {
    const container = await renderPanel();
    await chooseFamily("plum");
    const name = container.querySelector('input[aria-label="Preset name"]') as HTMLInputElement;
    await typeInto(name, "My Plum");
    await click(buttonByText("Save"));
    const tile = container.querySelector('button[data-preset="user-my-plum"]');
    assert.ok(tile, "saved preset tile renders");

    await click(buttonByText("light"));
    await click(tile!);
    assert.equal(document.documentElement.getAttribute("data-theme"), "dark");
    assert.equal(stored().saved, "user-my-plum");
    assert.equal(stored().preset, "plum", "the saved preset remembers its family");
    assert.equal(tile!.getAttribute("aria-pressed"), "true");
    assert.equal(familyTile("plum").getAttribute("aria-pressed"), "false", "the Saved tile is the active one");
  });

  it("a saved preset built on a family moves within it on the toggle, carrying its edits", async () => {
    const container = await renderPanel();
    const f = THEME_FAMILIES.find((x) => x.id === "amber")!;
    await chooseFamily("amber");
    await click(buttonByText("customize"));
    await typeInto(valueInputFor("--pl-color-accent"), "#123456");
    await click(buttonByText("presets"));
    await typeInto(container.querySelector('input[aria-label="Preset name"]') as HTMLInputElement, "Mine");
    await click(buttonByText("Save"));
    await click(buttonByText(`Reset (${Object.keys(f.dark).length})`));

    await click(container.querySelector('button[data-preset="user-mine"]')!);
    await click(buttonByText("light"));
    assert.deepEqual(stored(), {
      mode: "light",
      overrides: { ...f.light, "--pl-color-accent": "#123456" },
      preset: "amber",
      edits: ["--pl-color-accent"],
    });
  });

  it("a host preset whose id matches a family id is not treated as that family", async () => {
    const host = { id: "midnight", name: "Host look", mode: "dark" as const, overrides: { "--pl-color-accent": "#ff8800" } };
    const container = await renderPanel({ presets: [host] });
    await click(container.querySelector('button[data-preset="midnight"]')!);
    assert.equal(familyTile("midnight").getAttribute("aria-pressed"), "false");
    assert.equal(stored().preset, undefined);
    assert.equal(stored().saved, "midnight");

    await click(buttonByText("light"));
    assert.deepEqual(stored(), { mode: "light", overrides: host.overrides }, "no family → the toggle keeps the overrides");
  });

  it("an edit survives a round trip across the toggle even when it equals the other variant's value", async () => {
    await renderPanel();
    const f = THEME_FAMILIES.find((x) => x.id === "nord")!;
    const lightAccent = f.light["--pl-color-accent"];
    await chooseFamily("nord");
    await click(buttonByText("customize"));
    await typeInto(valueInputFor("--pl-color-accent"), lightAccent);
    await click(buttonByText("light"));
    await click(buttonByText("dark"));
    assert.equal(styleOf("--pl-color-accent"), lightAccent);
    assert.deepEqual(stored().edits, ["--pl-color-accent"]);
  });

  it("setting a token back to the family's own value is not an edit", async () => {
    const container = await renderPanel();
    const f = THEME_FAMILIES.find((x) => x.id === "nord")!;
    await chooseFamily("nord");
    await click(buttonByText("customize"));
    await typeInto(valueInputFor("--pl-color-accent"), "#123456");
    await typeInto(valueInputFor("--pl-color-accent"), f.dark["--pl-color-accent"]);
    assert.deepEqual(stored().edits, []);
    await click(buttonByText("presets"));
    assert.doesNotMatch(container.querySelector('button[data-family="nord"]')!.textContent ?? "", /edited/);
  });

  it("Copy JSON → Import keeps the family and its edits, so the toggle still moves within it", async () => {
    let clip = "";
    Object.defineProperty(win.navigator, "clipboard", { value: { writeText: (t: string) => (clip = t) }, configurable: true });
    await renderPanel();
    const f = THEME_FAMILIES.find((x) => x.id === "amber")!;
    await chooseFamily("amber");
    await click(buttonByText("customize"));
    await typeInto(valueInputFor("--pl-color-accent"), "#123456");
    await click(buttonByText("Copy JSON"));
    const exported = JSON.parse(clip);
    assert.equal(exported.preset, "amber");
    assert.deepEqual(exported.edits, ["--pl-color-accent"]);

    await click(buttonByText("Reset (" + Object.keys(f.dark).length + ")"));
    await click(buttonByText("Import"));
    await typeIntoArea(importTextarea(), clip);
    await click(buttonByText("Preview"));
    await click(buttonByText("Apply"));
    await click(buttonByText("light"));
    assert.deepEqual(stored(), {
      mode: "light",
      overrides: { ...f.light, "--pl-color-accent": "#123456" },
      preset: "amber",
      edits: ["--pl-color-accent"],
    });
  });

  it("Copy DTCG's light tree is the family's light variant, not the dark overrides", async () => {
    let clip = "";
    Object.defineProperty(win.navigator, "clipboard", { value: { writeText: (t: string) => (clip = t) }, configurable: true });
    await renderPanel();
    const f = THEME_FAMILIES.find((x) => x.id === "amber")!;
    await chooseFamily("amber");
    await click(buttonByText("Copy DTCG"));
    const tree = JSON.parse(clip);
    assert.equal(tree.color.accent.accentFg.$value, f.dark["--pl-color-accent-fg"]);
    assert.equal(tree.light.color.accent.accentFg.$value, f.light["--pl-color-accent-fg"]);
  });

  it("switching looks clears --pl-* tokens a host painted after the panel mounted", async () => {
    await renderPanel();
    document.documentElement.style.setProperty("--pl-color-bg", "#2e3440");
    await chooseFamily("amber"); // Amber doesn't set bg
    assert.equal(styleOf("--pl-color-bg"), "");
  });

  // A 0.61.0 blob has no `edits`. Values its family has since retuned are the OLD palette,
  // not edits — carrying them would put dark-tuned text on the light ground.
  it("a 0.61 blob's since-retuned family values are not edits, and aren't carried across the toggle", async () => {
    const f = THEME_FAMILIES.find((x) => x.id === "nord")!;
    const shipped061 = { ...f.dark, ...FAMILY_VALUES_0_61.nord.dark };
    assert.notDeepEqual(shipped061, f.dark, "Nord dark really was retuned since 0.61");
    win.localStorage.setItem("pl-theme", JSON.stringify({ mode: "dark", overrides: shipped061, preset: "nord" }));
    const container = await renderPanel();
    assert.doesNotMatch(container.querySelector('button[data-family="nord"]')!.textContent ?? "", /edited/);
    await click(buttonByText("light"));
    assert.deepEqual(stored(), { mode: "light", overrides: f.light, preset: "nord", edits: [] });
  });

  it("a 0.61 blob's real edits are recovered and survive a toggle round trip", async () => {
    const f = THEME_FAMILIES.find((x) => x.id === "nord")!;
    const blob061 = { ...f.dark, ...FAMILY_VALUES_0_61.nord.dark, "--pl-color-accent": "#123456" };
    win.localStorage.setItem("pl-theme", JSON.stringify({ mode: "dark", overrides: blob061, preset: "nord" }));
    const container = await renderPanel();
    assert.match(container.querySelector('button[data-family="nord"]')!.textContent ?? "", /edited/);
    await click(buttonByText("light"));
    assert.deepEqual(stored(), { mode: "light", overrides: { ...f.light, "--pl-color-accent": "#123456" }, preset: "nord", edits: ["--pl-color-accent"] });
    await click(buttonByText("dark"));
    assert.equal(styleOf("--pl-color-accent"), "#123456");
    assert.equal(styleOf("--pl-color-fg"), f.dark["--pl-color-fg"], "the stale 0.61 fg was not kept");
  });

  it("a family preset without recorded edits carries none (presets are never inferred)", async () => {
    const f = THEME_FAMILIES.find((x) => x.id === "amber")!;
    const host: ThemePreset = { id: "host-noedits", name: "No edits", mode: "dark", family: "amber", overrides: { ...f.dark, "--pl-color-accent": "#123456" } };
    const container = await renderPanel({ presets: [host] });
    await click(container.querySelector('button[data-preset="host-noedits"]')!);
    await click(buttonByText("light"));
    assert.deepEqual(stored(), { mode: "light", overrides: f.light, preset: "amber", edits: [] });
  });

  it("uses only RECORDED edits from a preset — a differing value it didn't list stays behind", async () => {
    const f = THEME_FAMILIES.find((x) => x.id === "amber")!;
    const host: ThemePreset = {
      id: "host-amber",
      name: "Host Amber",
      mode: "dark",
      family: "amber",
      edits: ["--pl-color-accent-fg"],
      overrides: { ...f.dark, "--pl-color-accent": "#aa5500", "--pl-color-accent-fg": "#ffcc88" },
    };
    const container = await renderPanel({ presets: [host] });
    await click(container.querySelector('button[data-preset="host-amber"]')!);
    await click(buttonByText("light"));
    assert.deepEqual(stored(), {
      mode: "light",
      overrides: { ...f.light, "--pl-color-accent-fg": "#ffcc88" },
      preset: "amber",
      edits: ["--pl-color-accent-fg"],
    });
  });

  it("a BUILTIN_PRESETS entry passed as a host preset moves within its family on the toggle", async () => {
    const legacy = BUILTIN_PRESETS.find((p) => p.id === "steel")!;
    const f = THEME_FAMILIES.find((x) => x.id === "steel")!;
    const container = await renderPanel({ presets: [legacy] });
    await click(container.querySelector('button[data-preset="steel"]')!);
    await click(buttonByText("light"));
    assert.deepEqual(stored(), { mode: "light", overrides: f.light, preset: "steel", edits: [] });
  });

  it("migrates a 0.61 blob whose `preset` was a saved preset's id to `saved`", async () => {
    const mine: ThemePreset = { id: "user-mine", name: "Mine", mode: "dark", overrides: { "--pl-color-accent": "#ff8800" } };
    win.localStorage.setItem("pl-theme-presets", JSON.stringify([mine]));
    win.localStorage.setItem("pl-theme", JSON.stringify({ mode: "dark", overrides: mine.overrides, preset: "user-mine" }));
    const container = await renderPanel();
    assert.equal(container.querySelector('button[data-preset="user-mine"]')!.getAttribute("aria-pressed"), "true");
    await click(buttonByText("light"));
    assert.deepEqual(stored(), { mode: "light", overrides: mine.overrides }, "no family: the toggle keeps the overrides, saved clears");
    assert.equal(container.querySelector('button[data-preset="user-mine"]')!.getAttribute("aria-pressed"), "false");
  });

  it("tracks `saved`: set on save, cleared by an edit or a toggle", async () => {
    const container = await renderPanel();
    await chooseFamily("plum");
    await typeInto(container.querySelector('input[aria-label="Preset name"]') as HTMLInputElement, "Mine");
    await click(buttonByText("Save"));
    assert.equal(stored().saved, "user-mine", "saving marks the look as that preset");
    assert.equal(container.querySelector('button[data-preset="user-mine"]')!.getAttribute("aria-pressed"), "true");

    await click(buttonByText("light"));
    assert.equal(stored().saved, undefined, "a toggle leaves the saved look");

    await click(container.querySelector('button[data-preset="user-mine"]')!);
    assert.equal(stored().saved, "user-mine");
    await click(buttonByText("customize"));
    await typeInto(valueInputFor("--pl-color-accent"), "#123456");
    assert.equal(stored().saved, undefined, "an edit leaves the saved look");
  });

  it("an applied saved preset doesn't also mark its family tile (or badge it edited)", async () => {
    const f = THEME_FAMILIES.find((x) => x.id === "amber")!;
    const host: ThemePreset = { id: "host-edit", name: "Edited", mode: "dark", family: "amber", edits: ["--pl-color-accent"], overrides: { ...f.dark, "--pl-color-accent": "#123456" } };
    const container = await renderPanel({ presets: [host] });
    await click(container.querySelector('button[data-preset="host-edit"]')!);
    const tile = familyTile("amber");
    assert.equal(tile.getAttribute("aria-pressed"), "false");
    assert.doesNotMatch(tile.textContent ?? "", /edited/);
  });

  it("Copy DTCG's other-mode tree carries the user's edits over the family variant", async () => {
    let clip = "";
    Object.defineProperty(win.navigator, "clipboard", { value: { writeText: (t: string) => (clip = t) }, configurable: true });
    await renderPanel();
    await chooseFamily("amber");
    await click(buttonByText("customize"));
    await typeInto(valueInputFor("--pl-color-accent-fg"), "#123456");
    await click(buttonByText("Copy DTCG"));
    assert.equal(JSON.parse(clip).light.color.accent.accentFg.$value, "#123456");
  });
});

describe("ThemePanel onChange", () => {
  const stored = () => JSON.parse(win.localStorage.getItem("pl-theme")!);
  /** A recording `onChange`: every blob the panel reported, in order. */
  const recorder = () => {
    const calls: StoredTheme[] = [];
    return { calls, onChange: (t: StoredTheme) => void calls.push(t), last: () => calls[calls.length - 1] };
  };
  const presetNameInput = (container: HTMLElement) =>
    container.querySelector('input[aria-label="Preset name"]') as HTMLInputElement;

  it("does not fire on mount — with nothing stored, or with a stored theme to read", async () => {
    const empty = recorder();
    await renderPanel({ onChange: empty.onChange });
    assert.equal(empty.calls.length, 0);

    win.localStorage.setItem("pl-theme", JSON.stringify(themeFamilyBlob("walnut", "light")));
    const restored = recorder();
    await renderPanel({ onChange: restored.onChange });
    assert.equal(restored.calls.length, 0);
  });

  it("applying a family tile fires once with the persisted blob", async () => {
    const rec = recorder();
    await renderPanel({ onChange: rec.onChange });
    const f = THEME_FAMILIES.find((x) => x.id === "claudia")!;
    await chooseFamily("claudia");
    assert.equal(rec.calls.length, 1);
    assert.deepEqual(rec.calls[0], stored());
    assert.deepEqual(rec.calls[0], { mode: "dark", overrides: f.dark, preset: "claudia", edits: [] });
  });

  it("editing a token fires with the new overrides including that token", async () => {
    const rec = recorder();
    await renderPanel({ customize: true, onChange: rec.onChange });
    assert.equal(rec.calls.length, 0, "switching views is not a change");
    await typeInto(valueInputFor("--pl-color-accent"), "#123456");
    assert.equal(rec.calls.length, 1);
    assert.equal(rec.calls[0].overrides["--pl-color-accent"], "#123456");
    assert.deepEqual(rec.calls[0], stored());
    assert.deepEqual(rec.calls[0], { mode: "dark", overrides: { "--pl-color-accent": "#123456" } });
  });

  it("the light/dark toggle fires with the persisted blob — within a family and without one", async () => {
    const rec = recorder();
    await renderPanel({ onChange: rec.onChange });
    // No family: only the base flips.
    await click(buttonByText("light"));
    assert.equal(rec.calls.length, 1);
    assert.deepEqual(rec.last(), stored());
    assert.deepEqual(rec.last(), { mode: "light", overrides: {} });

    // Within a family: moves to the family's other variant.
    const f = THEME_FAMILIES.find((x) => x.id === "amber")!;
    await chooseFamily("amber");
    await click(buttonByText("dark"));
    assert.equal(rec.calls.length, 3);
    assert.deepEqual(rec.last(), stored());
    assert.deepEqual(rec.last(), { mode: "dark", overrides: f.dark, preset: "amber", edits: [] });

    // Picking the mode already active changes nothing, so nothing fires.
    await click(buttonByText("dark"));
    assert.equal(rec.calls.length, 3);
  });

  it("Reset fires with the persisted (cleared) blob", async () => {
    const rec = recorder();
    await renderPanel({ onChange: rec.onChange });
    const f = THEME_FAMILIES.find((x) => x.id === "amber")!;
    await chooseFamily("amber");
    await click(buttonByText(`Reset (${Object.keys(f.dark).length})`));
    assert.equal(rec.calls.length, 2);
    assert.deepEqual(rec.last(), stored());
    assert.deepEqual(rec.last(), { mode: "dark", overrides: {} });
  });

  it("applying a saved/host preset fires with the persisted blob", async () => {
    const host: ThemePreset = { id: "host-look", name: "Host look", mode: "light", overrides: { "--pl-color-accent": "#ff8800" } };
    const rec = recorder();
    const container = await renderPanel({ presets: [host], onChange: rec.onChange });
    await click(container.querySelector('button[data-preset="host-look"]')!);
    assert.equal(rec.calls.length, 1);
    assert.deepEqual(rec.last(), stored());
    assert.deepEqual(rec.last(), { mode: "light", overrides: host.overrides, saved: "host-look" });
  });

  it("applying an imported palette fires with the persisted blob; previewing does not", async () => {
    const rec = recorder();
    await renderPanel({ onChange: rec.onChange });
    const overrides = { "--pl-color-accent": "#f59e0b", "--pl-color-bg": "#101014" };
    await click(buttonByText("Import"));
    await typeIntoArea(importTextarea(), JSON.stringify({ mode: "dark", overrides }));
    await click(buttonByText("Preview"));
    assert.equal(rec.calls.length, 0, "a preview saves nothing");
    await click(buttonByText("Apply"));
    assert.equal(rec.calls.length, 1);
    assert.deepEqual(rec.last(), stored());
    assert.deepEqual(rec.last(), { mode: "dark", overrides });
  });

  it("saving a preset fires with the persisted blob, marked as that preset", async () => {
    const rec = recorder();
    const container = await renderPanel({ onChange: rec.onChange });
    const f = THEME_FAMILIES.find((x) => x.id === "plum")!;
    await chooseFamily("plum");
    await typeInto(presetNameInput(container), "Mine");
    assert.equal(rec.calls.length, 1, "typing a preset name is not a change");
    await click(buttonByText("Save"));
    assert.equal(rec.calls.length, 2);
    assert.deepEqual(rec.last(), stored());
    assert.deepEqual(rec.last(), { mode: "dark", overrides: f.dark, preset: "plum", edits: [], saved: "user-mine" });
  });

  it("still fires with the blob when localStorage.setItem throws", async () => {
    const rec = recorder();
    await renderPanel({ onChange: rec.onChange });
    const f = THEME_FAMILIES.find((x) => x.id === "claudia")!;
    const storage = g.localStorage;
    // The panel reads the bare `localStorage` global; swap in one whose writes fail.
    g.localStorage = {
      getItem: (k: string) => storage.getItem(k),
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    try {
      await chooseFamily("claudia");
    } finally {
      g.localStorage = storage;
    }
    assert.equal(win.localStorage.getItem("pl-theme"), null, "the write really failed");
    assert.equal(rec.calls.length, 1);
    assert.deepEqual(rec.calls[0], { mode: "dark", overrides: f.dark, preset: "claudia", edits: [] });
  });

  it("calls the newest onChange after the host re-renders with a new function", async () => {
    const first = recorder();
    const second = recorder();
    const container = await renderPanel({ onChange: first.onChange });
    const { root } = mounts.find((m) => m.container === container)!;
    await act(async () => root.render(<ThemePanel onChange={second.onChange} />));
    await chooseFamily("claudia");
    assert.equal(first.calls.length, 0, "the first callback is never called");
    assert.equal(second.calls.length, 1);
    assert.deepEqual(second.calls[0], stored());
  });

  it("without onChange the panel still persists as before", async () => {
    await renderPanel();
    const f = THEME_FAMILIES.find((x) => x.id === "claudia")!;
    await chooseFamily("claudia");
    assert.deepEqual(stored(), { mode: "dark", overrides: f.dark, preset: "claudia", edits: [] });
  });
});
