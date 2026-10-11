// embed.test.mjs — @protolabsai/ui-css/styles/embed.css (protoContent#577, CSS half).
// embed.css ships zero-specificity themed element defaults for a sandboxed frame. This pins the
// contract the frame relies on:
//   - every rule's selector is wrapped in :where() (so any author rule outscores it);
//   - there are NO literal colours (#hex / rgb / hsl / oklch) — colour only ever comes from a
//     --pl-* token, so the frame's live snapshot drives it;
//   - every var(--pl-*) it references is a real token defined in @protolabsai/design;
//   - styles.css does NOT @import it — the element defaults must stay opt-in, never leaking into
//     a host app that only wanted the .pl-* classes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(resolve(__dirname, p), "utf-8");

const EMBED = read("embed.css");
const STYLES = read("../styles.css");
const TOKENS = read("../../design-system/dist/tokens.css");

// Strip /* … */ comments (the header doc-block carries prose, never rules).
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

// Strip balanced var(…) groups, innermost first, so a nested fallback like
// var(--pl-color-bg-hover,var(--pl-color-bg-raised)) is fully removed. Leaves behind only the
// values a rule sets OUTSIDE any var(), which is where a stray literal colour would show up.
function stripVars(css) {
  let prev;
  do {
    prev = css;
    css = css.replace(/var\([^()]*\)/g, "");
  } while (css !== prev);
  return css;
}

// Every top-level `selector { body }` rule in the (comment-free) stylesheet.
function rules(css) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) out.push({ selector: m[1].trim(), body: m[2].trim() });
  return out;
}

const EMBED_RULES = rules(stripComments(EMBED));

// The WHOLE selector must live inside ONE outer :where(): it has to start with `:where(` AND the
// paren that closes that `:where(` has to be the last character — nothing may trail it. A
// pseudo-class left OUTSIDE, as in `:where(button):hover`, scores (0,1,0) and beats an author's
// bare `button{…}` at (0,0,1); `startsWith(":where(")` alone would wave it through, so we scan to
// the matching close paren and require the selector to end there.
function whereWrapsEntireSelector(selector) {
  if (!selector.startsWith(":where(")) return false;
  let depth = 0;
  for (let i = ":where".length; i < selector.length; i++) {
    const ch = selector[i];
    if (ch === "(") depth++;
    else if (ch === ")" && --depth === 0) return i === selector.length - 1;
  }
  return false;
}

// ── every selector is wrapped in :where() → zero specificity ──────────────────────────────────
test("every rule's selector is fully wrapped in :where() (pseudo-classes included)", () => {
  assert.ok(EMBED_RULES.length > 0, "expected embed.css to contain rules");
  for (const { selector } of EMBED_RULES) {
    assert.ok(
      whereWrapsEntireSelector(selector),
      `the entire selector must be inside one :where() for zero specificity — a trailing ` +
        `pseudo-class like ":where(button):hover" scores (0,1,0) and overrides author rules; got "${selector}"`,
    );
  }
});

// ── no literal colours — colour comes only from --pl-* tokens ─────────────────────────────────
test("embed.css contains no literal colours (only --pl-* tokens drive colour)", () => {
  // Remove comments AND every var(…) group (fallbacks included) before scanning, so the check is
  // for colour literals sitting OUTSIDE a token reference.
  const scan = stripVars(stripComments(EMBED));
  const COLOUR = /(#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color)\()/;
  const hit = COLOUR.exec(scan);
  assert.equal(hit, null, hit && `literal colour "${hit[0]}" found outside a var() token`);
});

// ── every referenced var(--pl-*) is a token defined in @protolabsai/design ────────────────────
test("every var(--pl-*) referenced exists in @protolabsai/design dist/tokens.css", () => {
  // Names DEFINED by the token sheet: `--pl-foo: …` (the colon distinguishes a definition from a
  // var() reference, which is followed by `)` / `,`).
  const defined = new Set();
  for (const m of TOKENS.matchAll(/(--pl-[a-z0-9_-]+)\s*:/g)) defined.add(m[1]);
  assert.ok(defined.size > 0, "expected tokens.css to define --pl-* custom properties");

  // Names REFERENCED by embed.css: the first arg of each var(…) (fallbacks after the comma are
  // not --pl- names here, or are themselves captured by their own var()).
  const referenced = new Set();
  for (const m of stripComments(EMBED).matchAll(/var\(\s*(--pl-[a-z0-9_-]+)/g)) referenced.add(m[1]);
  assert.ok(referenced.size > 0, "expected embed.css to reference --pl-* tokens");

  for (const name of referenced) {
    assert.ok(defined.has(name), `embed.css references ${name}, which is not defined in dist/tokens.css`);
  }
});

// ── embed.css stays opt-in: styles.css must NOT pull it in ────────────────────────────────────
test("styles.css does not @import embed.css (element defaults stay opt-in)", () => {
  assert.doesNotMatch(
    STYLES,
    /embed\.css/,
    "embed.css must not be imported by the styles.css barrel — its element defaults would restyle a host app",
  );
});
