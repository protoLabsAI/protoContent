// embed.test.mjs — @protolabsai/design/embed (protoContent#577, DESIGN half).
// Pins the embed handoff contract: EMBED_TOKENS is a derived superset of the protoAgent
// artifact shell's THEME_TOKENS, every name is a well-formed --pl-* custom property, the
// snapshot reads computed values via el.ownerDocument.defaultView (no global DOM) while
// omitting empties and carrying color-scheme, and snapshotToCss drops frame-injection vectors.
import { test } from "node:test";
import assert from "node:assert/strict";

import { EMBED_TOKENS, themeTokenSnapshot, snapshotToCss } from "./embed.js";

// ── The protoAgent artifact shell's THEME_TOKENS, listed LITERALLY (plugins/artifact/shell.js
//    @ epic/interactive-answers, ≈L1204-1212). EMBED_TOKENS must be a superset of this set, so a
//    frame themed by the DS snapshot gets at least everything the shell used to hand-roll. ──
const SHELL_THEME_TOKENS = [
  "--pl-color-bg", "--pl-color-fg", "--pl-color-fg-muted", "--pl-color-accent",
  "--pl-color-border", "--pl-font-sans", "--pl-color-bg-raised", "--pl-color-bg-subtle",
  "--pl-color-bg-hover", "--pl-color-bg-inset", "--pl-color-fg-subtle", "--pl-color-fg-on-accent",
  "--pl-color-accent-hover", "--pl-color-accent-fg", "--pl-color-border-strong",
  "--pl-color-status-error", "--pl-color-status-info", "--pl-color-status-success",
  "--pl-color-status-warning", "--pl-font-mono", "--pl-radius", "--pl-radius-lg",
  "--pl-color-chart-axis", "--pl-color-chart-grid",
  "--pl-color-chart-series1", "--pl-color-chart-series2", "--pl-color-chart-series3",
  "--pl-color-chart-series4", "--pl-color-chart-series5", "--pl-color-chart-series6",
  "--pl-color-chart-series7", "--pl-color-chart-series8",
];

// A stub element exposing only the surface themeTokenSnapshot reads: ownerDocument.defaultView
// .getComputedStyle(el) → { getPropertyValue(name) }, plus closest()/getAttribute() for the
// data-theme fallback. Keeps the test self-contained — no happy-dom / jsdom dependency needed.
function makeEl({ props = {}, colorScheme = "", dataTheme = null, ancestorTheme = null } = {}) {
  const style = {
    getPropertyValue(name) {
      if (name === "color-scheme") return colorScheme;
      return Object.prototype.hasOwnProperty.call(props, name) ? props[name] : "";
    },
  };
  const el = {
    getAttribute(name) { return name === "data-theme" ? dataTheme : null; },
    closest(selector) {
      if (selector !== "[data-theme]") return null;
      if (dataTheme != null) return el;
      if (ancestorTheme != null) {
        return { getAttribute: (n) => (n === "data-theme" ? ancestorTheme : null) };
      }
      return null;
    },
    ownerDocument: {
      defaultView: {
        getComputedStyle(x) { return x === el ? style : { getPropertyValue: () => "" }; },
      },
    },
  };
  return el;
}

// ── EMBED_TOKENS ⊇ shell.js THEME_TOKENS ──────────────────────────────────────────────────────
test("EMBED_TOKENS is a superset of the protoAgent shell.js THEME_TOKENS", () => {
  for (const name of SHELL_THEME_TOKENS) {
    assert.ok(EMBED_TOKENS.includes(name), `EMBED_TOKENS is missing ${name}`);
  }
  // The shell only carried a slice; EMBED_TOKENS covers the whole palette/type/radius/space set.
  assert.ok(EMBED_TOKENS.length > SHELL_THEME_TOKENS.length);
});

// ── derived tokens beyond the shell's list flow through automatically (protoContent#696) ──────
test("EMBED_TOKENS carries the text-tone --pl-color-status-warning-fg alongside the status set", () => {
  for (const name of [
    "--pl-color-status-success", "--pl-color-status-warning", "--pl-color-status-warning-fg",
    "--pl-color-status-error", "--pl-color-status-info",
  ]) {
    assert.ok(EMBED_TOKENS.includes(name), `EMBED_TOKENS is missing ${name}`);
  }
});

// ── every name is a valid --pl-* custom property; frozen + sorted ─────────────────────────────
test("EMBED_TOKENS is frozen, sorted, and every name is a valid --pl-* custom property", () => {
  assert.ok(Object.isFrozen(EMBED_TOKENS));
  assert.ok(Array.isArray(EMBED_TOKENS));
  assert.deepEqual([...EMBED_TOKENS], [...EMBED_TOKENS].sort());
  // `_` is permitted because the spacing half-steps are --pl-space-0_5 / -1_5 / -2_5 (a dot can't
  // be a custom-property char). snapshotToCss's name guard accepts the SAME charset, so every
  // published token round-trips through the serializer — none is silently dropped (verified below).
  for (const name of EMBED_TOKENS) assert.match(name, /^--pl-[a-z0-9_-]+$/);
});

// ── every published token is actually emittable (the regression this fix closes) ──────────────
// snapshotToCss's name guard must accept EVERY name EMBED_TOKENS publishes. If the guard were
// stricter (e.g. the old no-`_` pattern), the underscore half-steps would vanish and the list
// would promise tokens the serializer never emits — a frame using var(--pl-space-1_5) would fall
// back to the kit default instead of the host value. Round-trip the WHOLE list through the guard.
test("snapshotToCss emits every EMBED_TOKENS name (no published token is silently dropped)", () => {
  const snapshot = {};
  for (const name of EMBED_TOKENS) snapshot[name] = "1px"; // benign value survives the value guard
  const css = snapshotToCss(snapshot, ":root");
  for (const name of EMBED_TOKENS) {
    assert.ok(css.includes(name + ":1px"), `snapshotToCss dropped published token ${name}`);
  }
});

// ── the underscore spacing half-steps round-trip intact ───────────────────────────────────────
test("snapshotToCss keeps the underscore spacing half-steps (--pl-space-0_5 / -1_5 / -2_5)", () => {
  const css = snapshotToCss(
    { "--pl-space-0_5": "2px", "--pl-space-1_5": "6px", "--pl-space-2_5": "10px" },
    ":root",
  );
  assert.match(css, /--pl-space-0_5:2px/);
  assert.match(css, /--pl-space-1_5:6px/);
  assert.match(css, /--pl-space-2_5:10px/);
});

// ── themeTokenSnapshot: computed reads, empties omitted, color-scheme ─────────────────────────
test("themeTokenSnapshot trims values, omits empties, and falls back to data-theme for color-scheme", () => {
  const el = makeEl({
    props: { "--pl-color-bg": "  #123456 ", "--pl-color-fg": "" },
    colorScheme: "",
    ancestorTheme: "dark",
  });
  const snap = themeTokenSnapshot(el, ["--pl-color-bg", "--pl-color-fg"]);
  assert.equal(snap["--pl-color-bg"], "#123456"); // read + trimmed
  assert.ok(!("--pl-color-fg" in snap)); // empty value omitted
  assert.equal(snap["color-scheme"], "dark"); // from nearest [data-theme] ancestor
});

test("themeTokenSnapshot prefers the element's own computed color-scheme over data-theme", () => {
  const el = makeEl({ colorScheme: "light dark", ancestorTheme: "dark" });
  assert.equal(themeTokenSnapshot(el, [])["color-scheme"], "light dark");
});

test("themeTokenSnapshot omits color-scheme when there's neither a computed value nor a data-theme", () => {
  const el = makeEl({ colorScheme: "" });
  const snap = themeTokenSnapshot(el, []);
  assert.ok(!("color-scheme" in snap));
});

test("themeTokenSnapshot defaults its name list to EMBED_TOKENS", () => {
  const el = makeEl({ props: { "--pl-color-bg": "#000" }, colorScheme: "dark" });
  const snap = themeTokenSnapshot(el);
  assert.equal(snap["--pl-color-bg"], "#000");
  // only EMBED_TOKENS names (plus color-scheme) are ever read.
  for (const key of Object.keys(snap)) {
    assert.ok(key === "color-scheme" || EMBED_TOKENS.includes(key), `unexpected key ${key}`);
  }
});

test("themeTokenSnapshot returns {} for a null element or a missing defaultView (SSR-safe)", () => {
  assert.deepEqual(themeTokenSnapshot(null), {});
  assert.deepEqual(themeTokenSnapshot({ ownerDocument: { defaultView: null } }), {});
});

// ── snapshotToCss: frame-injection guard ──────────────────────────────────────────────────────
test("snapshotToCss emits --pl-* + color-scheme and drops hostile values / non --pl- names", () => {
  const css = snapshotToCss(
    {
      "--pl-color-bg": "#0a0a0c",
      "--pl-space-1_5": "6px", // underscore half-step -> KEPT (valid custom-property name)
      "--pl-color-fg": "red;}</style><script>alert(1)", // ; } < in value -> dropped
      "--pl-color-accent": "url({})", // { } in value -> dropped
      "evil": "anything", // not a --pl- name -> dropped
      "--pl-bad name": "x", // space in name -> dropped
      "--pl-x;}": "0", // ; } in the KEY (injection via the name) -> dropped by the name guard
      "color-scheme": "dark", // well-known property -> kept
    },
    ":root",
  );
  assert.ok(css.startsWith(":root{") && css.endsWith("}"));
  assert.match(css, /--pl-color-bg:#0a0a0c/);
  assert.match(css, /--pl-space-1_5:6px/); // the half-step round-trips, not dropped
  assert.match(css, /color-scheme:dark/);
  assert.doesNotMatch(css, /red/);
  assert.doesNotMatch(css, /<script>/);
  assert.doesNotMatch(css, /url\(/);
  assert.doesNotMatch(css, /evil/);
  assert.doesNotMatch(css, /bad name/);
  assert.doesNotMatch(css, /--pl-x/); // hostile key never reaches output
});

test("snapshotToCss defaults the selector to :root and returns '' when nothing survives", () => {
  assert.ok(snapshotToCss({ "--pl-color-bg": "#000" }).startsWith(":root{"));
  assert.equal(snapshotToCss({ "evil": "x", "--pl-color-bg": "a;b" }), "");
  assert.equal(snapshotToCss({}), "");
  assert.equal(snapshotToCss(null), "");
});
