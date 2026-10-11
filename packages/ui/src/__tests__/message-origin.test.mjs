// Behavioural tests for Message's `origin` slot — the "from ‹source›" provenance
// line (packages/ui/src/ai.tsx, #575). Same harness as chip.test.mjs: node --test
// can't parse TSX, so esbuild bundles the component (a `stdin` entry re-exports ONLY
// Message from ai.tsx, so esbuild tree-shakes the Markdown/ToolCard re-exports — and
// streamdown's heavy engine — out of the bundle), then renderToStaticMarkup renders
// it to a static string. Message is pure, so no happy-dom is needed.
//
// What these pin (acceptance r1–r5):
//  r1  origin renders a .pl-message__origin element as a separate block PRECEDING
//      .pl-message__content, inside .pl-message__body
//  r2  origin.onClick → <button type="button" class="pl-message__origin">;
//      without it → a non-interactive <div class="pl-message__origin">
//  r3  origin.icon is wrapped in an aria-hidden span
//  r4  the .pl-message__origin CSS rule sets display:flex (never inline-flex) and
//      uses var(--pl-*) tokens only (no literal colors)
//  r5  without `origin`, Message renders exactly as before (no .pl-message__origin)

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));
const srcDir = resolve(__dirname, "..");

// ── Compile Message (bundle only our own src; packages stay external) ───────────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/message-origin.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  stdin: {
    contents: `export { Message } from "./ai";`,
    resolveDir: srcDir,
    loader: "ts",
  },
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const { Message } = await import(outfile);

const h = React.createElement;
const render = (props, children = "Hello there") => renderToStaticMarkup(h(Message, props, children));

// ── r1 — separate block preceding the content ───────────────────────────────────
describe("r1 — origin is a separate block before the content", () => {
  it("renders a .pl-message__origin element inside the body, before .pl-message__content", () => {
    const out = render({ role: "user", origin: { label: "from Bill Splitter" } });
    const oi = out.indexOf("pl-message__origin");
    const ci = out.indexOf("pl-message__content");
    assert.ok(oi !== -1, "a .pl-message__origin element renders");
    assert.ok(ci !== -1, "the .pl-message__content element renders");
    assert.ok(oi < ci, "the origin precedes the content");
    // It is a sibling above the content, not nested inside it.
    assert.doesNotMatch(
      out,
      /pl-message__content[^>]*>[^]*pl-message__origin/,
      "the origin is not rendered inside the content",
    );
    // And it sits inside the body.
    assert.match(out, /pl-message__body[^]*pl-message__origin/, "the origin is inside the message body");
  });

  it("renders the label text", () => {
    const out = render({ role: "user", origin: { label: "from Bill Splitter" } });
    assert.match(out, /<span class="pl-message__origin-label">from Bill Splitter<\/span>/);
  });

  it("works for every role, not just user", () => {
    for (const role of ["user", "assistant", "system"]) {
      const out = render({ role, origin: { label: "from a frame" } });
      assert.match(out, /class="pl-message__origin"|class="pl-message__origin[ "]/, `origin renders for role=${role}`);
    }
  });
});

// ── r2 — element follows onClick ─────────────────────────────────────────────────
describe("r2 — button when onClick, div otherwise", () => {
  it("onClick → <button type=\"button\" class=\"pl-message__origin\">", () => {
    const out = render({ role: "user", origin: { label: "from Budget Planner", onClick: () => {} } });
    assert.match(out, /<button type="button" class="pl-message__origin">/);
    assert.ok(!/<div class="pl-message__origin">/.test(out), "no div form when onClick is set");
  });

  it("no onClick → an inert <div class=\"pl-message__origin\">", () => {
    const out = render({ role: "user", origin: { label: "from Bill Splitter" } });
    assert.match(out, /<div class="pl-message__origin">/);
    assert.ok(!/<button[^>]*class="pl-message__origin"/.test(out), "no button form without onClick");
  });
});

// ── r3 — the icon is decorative ─────────────────────────────────────────────────
describe("r3 — icon is aria-hidden", () => {
  it("wraps origin.icon in an aria-hidden span", () => {
    const out = render({ role: "user", origin: { label: "from Bill Splitter", icon: h("svg", null) } });
    assert.match(out, /<span class="pl-message__origin-icon" aria-hidden="true"><svg><\/svg><\/span>/);
  });

  it("omits the icon wrapper entirely when no icon is passed", () => {
    const out = render({ role: "user", origin: { label: "from Bill Splitter" } });
    assert.ok(!out.includes("pl-message__origin-icon"), "no icon span without an icon");
  });
});

// ── r5 — absent origin changes nothing ───────────────────────────────────────────
describe("r5 — no origin renders Message as before", () => {
  it("emits no .pl-message__origin when origin is absent", () => {
    const out = render({ role: "user" });
    assert.ok(!out.includes("pl-message__origin"), "no origin element without the prop");
    assert.match(out, /pl-message__content/, "the content still renders");
  });
});

// ── r4 — token-only CSS, display:flex (never inline-flex) ─────────────────────────
describe("r4 — .pl-message__origin CSS is a flex block built from tokens", () => {
  const css = readFileSync(resolve(srcDir, "../../ui-css/styles/ai.css"), "utf8");
  // The origin block runs from its banner comment to the "User bubble" marker that
  // follows it — bounding exactly the rules this change added.
  const start = css.indexOf("/* ── Message origin");
  const end = css.indexOf("/* User bubble */", start);
  assert.ok(start !== -1 && end !== -1 && end > start, "the origin CSS block is present and bounded");
  const section = css.slice(start, end);

  // Pull the body of a rule by its EXACT selector (no nesting in this file).
  const ruleBody = (selector) => {
    const needle = `${selector} {`;
    const at = section.indexOf(needle);
    if (at === -1) return null;
    const open = at + needle.length - 1;
    return section.slice(open + 1, section.indexOf("}", open));
  };

  it("the base .pl-message__origin rule sets display:flex, never inline-flex", () => {
    const body = ruleBody(".pl-message__origin");
    assert.ok(body, "a .pl-message__origin rule exists");
    assert.match(body, /display:\s*flex\s*;/, "display:flex");
    assert.doesNotMatch(body, /inline-flex/, "must not be inline-flex (it is a block line)");
  });

  it("the base rule's gap, font-size and color are --pl-* tokens", () => {
    const body = ruleBody(".pl-message__origin");
    assert.match(body, /gap:\s*var\(--pl-space-[\w-]+\)/, "gap is a --pl-space-* token");
    assert.match(body, /font-size:\s*var\(--pl-font-size-xs\)/, "font-size is --pl-font-size-xs");
    assert.match(body, /color:\s*var\(--pl-color-fg-muted\)/, "color is --pl-color-fg-muted");
  });

  it("the button form has a hover foreground and a focus-visible ring, from tokens", () => {
    const hover = ruleBody("button.pl-message__origin:hover");
    assert.ok(hover && /color:\s*var\(--pl-color-fg\)/.test(hover), "hover lifts to --pl-color-fg");
    const focus = ruleBody("button.pl-message__origin:focus-visible");
    assert.ok(focus && /outline:[^;]*var\(--pl-/.test(focus), "focus-visible draws a token-based outline ring");
  });

  it("uses no literal colors anywhere in the origin block — only var(--pl-*)", () => {
    // Strip comments first: prose like the "#575" issue ref would otherwise read as
    // a 3-digit hex color.
    const code = section.replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(code, /#[0-9a-fA-F]{3,8}\b/, "no hex colors");
    assert.doesNotMatch(code, /\brgba?\(/, "no rgb()/rgba() literals");
    assert.doesNotMatch(code, /\b(?:hsla?|oklch|oklab)\(/, "no hsl/oklch/oklab literals");
  });
});
