// Behavioural tests for the Chip primitive (packages/ui/src/primitives.tsx) — the
// inline REFERENCE chip. Same harness as count.test.mjs: node --test can't parse
// TSX, so esbuild bundles src/primitives.tsx (packages external → the suite shares
// one React instance) and renderToStaticMarkup renders it to a static string. Chip
// is pure, so no happy-dom is needed.
//
// What these pin (acceptance r2 + the design contract):
//  - element follows behaviour: onClick → button[type=button], href → a[href],
//    neither → an inert span
//  - the icon is aria-hidden; there is NO aria-label override
//  - title is absent unless passed, present (once) when passed
//  - a tone renders its status word VISIBLY as the first part of .pl-chip-meta,
//    with the meta following after a decorative separator
//  - mono label class, block + note, and the --no-icon modifier

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Compile the component (bundle only our own src; packages stay external) ────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/chip.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../primitives.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const { Chip } = await import(outfile);

const h = React.createElement;
const html = (props) => renderToStaticMarkup(h(Chip, props));
// The opening tag of the outermost element — where the element choice + root class land.
const rootTag = (markup) => markup.slice(0, markup.indexOf(">") + 1);

describe("Chip — element follows behaviour", () => {
  it("onClick → button[type=button]", () => {
    const out = html({ label: "Open", onClick: () => {} });
    assert.match(rootTag(out), /^<button type="button" class="pl-chip pl-chip--no-icon"/);
  });

  it("href → a[href]", () => {
    const out = html({ label: "Docs", href: "/docs" });
    assert.match(rootTag(out), /^<a class="pl-chip pl-chip--no-icon" href="\/docs"/);
    assert.ok(!out.includes("<button"), "href must not render a button");
  });

  it("neither → an inert span", () => {
    const out = html({ label: "artifact-42" });
    assert.match(rootTag(out), /^<span class="pl-chip pl-chip--no-icon"/);
    assert.ok(!out.includes("<button") && !out.includes("<a "), "no interactive element without onClick/href");
  });

  it("the label always renders inside .pl-chip-label", () => {
    assert.match(html({ label: "spec.md" }), /<span class="pl-chip-label">spec\.md<\/span>/);
  });
});

describe("Chip — accessibility contract", () => {
  it("wraps the icon in an aria-hidden span and adds no --no-icon modifier", () => {
    const out = html({ label: "code", icon: h("svg", null) });
    assert.match(out, /<span class="pl-chip-icon" aria-hidden="true"><svg><\/svg><\/span>/);
    assert.ok(!out.includes("pl-chip--no-icon"), "icon present → no --no-icon modifier");
  });

  it("adds pl-chip--no-icon when there is no icon", () => {
    assert.match(rootTag(html({ label: "x" })), /\bpl-chip--no-icon\b/);
  });

  it("never sets an aria-label override", () => {
    const out = html({ label: "Open thing", onClick: () => {}, meta: "v3" });
    assert.ok(!out.includes("aria-label"), "the visible label+meta is the accessible name — no aria-label");
  });

  it("omits title unless one is passed", () => {
    assert.ok(!html({ label: "no-title" }).includes("title="), "no title attribute by default");
  });

  it("renders a title only when explicitly given, and does not default it to the label", () => {
    const out = html({ label: "short", title: "the full thing" });
    assert.match(out, /title="the full thing"/);
    assert.equal((out.match(/title=/g) || []).length, 1, "exactly one title attribute");
  });
});

describe("Chip — tone + status render visibly in meta", () => {
  it("renders the status word first inside .pl-chip-meta, then the separator + meta", () => {
    const out = html({ label: "backup", tone: "error", status: "failed", meta: "09:00" });
    assert.match(rootTag(out), /\bpl-chip--error\b/);
    // status is visible (not aria-hidden) and leads; the separator between it and meta is decorative.
    assert.match(out, /<span class="pl-chip-meta">failed<span aria-hidden="true"> · <\/span>09:00<\/span>/);
    assert.ok(!out.includes('aria-hidden="true">failed'), "the status word must be visible, not hidden");
  });

  it("renders status alone (no separator) when there is no meta", () => {
    const out = html({ label: "job", tone: "warning", status: "queued" });
    assert.match(out, /<span class="pl-chip-meta">queued<\/span>/);
    assert.ok(!out.includes("·"), "no separator when meta is absent");
  });

  it("renders meta alone when there is no tone/status", () => {
    const out = html({ label: "artifact", meta: "v3 · react" });
    assert.match(out, /<span class="pl-chip-meta">v3 · react<\/span>/);
    for (const t of ["success", "warning", "error", "info"]) {
      assert.ok(!out.includes(`pl-chip--${t}`), `no tone modifier without a tone (saw pl-chip--${t})`);
    }
  });
});

describe("Chip — mono + block", () => {
  it("mono adds pl-chip-label--mono to the label", () => {
    assert.match(html({ label: "handler.ts", mono: true }), /<span class="pl-chip-label pl-chip-label--mono">handler\.ts<\/span>/);
  });

  it("block adds pl-chip--block and renders the note as .pl-chip-note", () => {
    const out = html({ label: "handler.ts", mono: true, block: true, note: "throws on empty input", icon: h("svg", null) });
    assert.match(rootTag(out), /\bpl-chip--block\b/);
    assert.match(out, /<span class="pl-chip-note">throws on empty input<\/span>/);
  });
});

// ── CSS cascade: the tone border must WIN for every element the chip can be ─────
// The markup tests above render a static string; they cannot observe the cascade
// or :hover. The prior attempt shipped a real defect exactly there: for a LINK
// chip, `a.pl-chip[href]` (0,2,1) and `a.pl-chip[href]:hover` (0,3,1) outrank the
// plain `.pl-chip.pl-chip--<tone>` rules (0,2,0)/(0,3,0), so source order could
// not override them and the tone border silently reverted to border-strong / accent.
// A markup test can't see that. This block resolves border-color the way a browser
// would — most-specific wins, ties broken by source order — against the SHIPPED CSS,
// so the regression is caught in CI. Faithfulness is guarded by the plain-interactive
// sanity cases (border-strong at rest, accent on hover) before the tone assertions.

// Minimal single-compound-selector parser → CSS specificity [a,b,c] + a matcher.
function parseCompound(sel) {
  let i = 0;
  let a = 0;
  let b = 0;
  let c = 0;
  let type = null;
  const classes = [];
  const attrs = [];
  const pseudos = [];
  while (i < sel.length) {
    const rest = sel.slice(i);
    let m;
    if ((m = /^#[\w-]+/.exec(rest))) {
      a++;
      i += m[0].length;
    } else if ((m = /^\.([\w-]+)/.exec(rest))) {
      classes.push(m[1]);
      b++;
      i += m[0].length;
    } else if ((m = /^\[([^\]]*)\]/.exec(rest))) {
      attrs.push(m[1].split(/[~^$*|]?=/)[0].trim());
      b++;
      i += m[0].length;
    } else if ((m = /^::[\w-]+/.exec(rest))) {
      pseudos.push(m[0]);
      c++;
      i += m[0].length;
    } else if ((m = /^:[\w-]+/.exec(rest))) {
      pseudos.push(m[0]);
      b++;
      i += m[0].length;
    } else if ((m = /^[\w-]+|^\*/.exec(rest))) {
      type = m[0];
      if (m[0] !== "*") c++;
      i += m[0].length;
    } else {
      i++;
    }
  }
  return { type, classes, attrs, pseudos, spec: [a, b, c] };
}

function compoundMatches(cmp, el) {
  if (cmp.type && cmp.type !== "*" && cmp.type !== el.tag) return false;
  for (const cl of cmp.classes) if (!el.classes.has(cl)) return false;
  for (const at of cmp.attrs) if (!el.attrs.has(at)) return false;
  for (const p of cmp.pseudos) {
    // We only model :hover; any other state (:focus-visible, ::marker, …) is not
    // active for these synthetic elements, so a selector needing it does not match.
    if (p === ":hover") {
      if (!el.hover) return false;
    } else {
      return false;
    }
  }
  return true;
}

const cmpSpec = (x, y) => (x[0] - y[0] ? Math.sign(x[0] - y[0]) : x[1] - y[1] ? Math.sign(x[1] - y[1]) : Math.sign(x[2] - y[2]));

// Strip comments + @media blocks (balanced), then split into top-level rules.
function parseRules(css) {
  let s = css.replace(/\/\*[\s\S]*?\*\//g, "");
  let out = "";
  for (let i = 0; i < s.length; ) {
    if (s.startsWith("@media", i)) {
      const open = s.indexOf("{", i);
      let depth = 1;
      let j = open + 1;
      while (j < s.length && depth > 0) {
        if (s[j] === "{") depth++;
        else if (s[j] === "}") depth--;
        j++;
      }
      i = j;
    } else {
      out += s[i];
      i++;
    }
  }
  s = out;
  const rules = [];
  for (let i = 0; i < s.length; ) {
    const open = s.indexOf("{", i);
    if (open < 0) break;
    const prelude = s.slice(i, open).trim();
    let depth = 1;
    let j = open + 1;
    while (j < s.length && depth > 0) {
      if (s[j] === "{") depth++;
      else if (s[j] === "}") depth--;
      j++;
    }
    const body = s.slice(open + 1, j - 1);
    if (prelude && !prelude.startsWith("@")) {
      rules.push({ selectors: prelude.split(",").map((x) => x.trim()).filter(Boolean), body });
    }
    i = j;
  }
  return rules;
}

// The border-color a block sets: an explicit `border-color`, or the colour of a
// `border` shorthand (its last var()/keyword). Null if the block touches neither.
function borderColorOf(body) {
  let val = null;
  for (const decl of body.split(";")) {
    const ci = decl.indexOf(":");
    if (ci < 0) continue;
    const prop = decl.slice(0, ci).trim().toLowerCase();
    const value = decl.slice(ci + 1).trim();
    if (prop === "border-color") val = value;
    else if (prop === "border") {
      const vars = value.match(/var\(--[\w-]+\)/g);
      if (vars) val = vars[vars.length - 1];
    }
  }
  return val;
}

// Resolve the winning border-color for `el` against `rules`, honouring specificity
// then source order — combinator selectors (`.pl-chip:hover .pl-chip-icon`) require
// an ancestor these standalone elements lack, so they are skipped.
function winningBorderColor(el, rules) {
  let best = null;
  rules.forEach((rule, order) => {
    let bestSpec = null;
    for (const sel of rule.selectors) {
      if (/[\s>+~]/.test(sel)) continue;
      const cmp = parseCompound(sel);
      if (compoundMatches(cmp, el) && (!bestSpec || cmpSpec(cmp.spec, bestSpec) > 0)) bestSpec = cmp.spec;
    }
    if (!bestSpec) return;
    const value = borderColorOf(rule.body);
    if (value == null) return;
    if (!best || cmpSpec(bestSpec, best.spec) > 0 || (cmpSpec(bestSpec, best.spec) === 0 && order > best.order)) {
      best = { spec: bestSpec, order, value };
    }
  });
  return best && best.value;
}

const chip = (tag, extraClasses, { href = false, hover = false } = {}) => ({
  tag,
  classes: new Set(["pl-chip", ...extraClasses]),
  attrs: new Set(href ? ["href"] : []),
  hover,
});

const TONES = ["success", "warning", "error", "info"];
// Run the same assertions against the authored source AND the generated dist — the
// review noted the defect was byte-identical in packages/ui/dist/plugin-kit.css.
const CSS_FILES = {
  "styles/primitives.css": resolve(__dirname, "../../../ui-css/styles/primitives.css"),
  "dist/plugin-kit.css": resolve(__dirname, "../../dist/plugin-kit.css"),
};

for (const [name, path] of Object.entries(CSS_FILES)) {
  describe(`Chip — tone border wins the cascade (${name})`, () => {
    const rules = parseRules(readFileSync(path, "utf8"));

    it("the simulator is faithful: a plain interactive chip reads border-strong at rest, accent on hover", () => {
      // If these baselines drift, the tone assertions below can't be trusted.
      assert.equal(winningBorderColor(chip("a", [], { href: true }), rules), "var(--pl-color-border-strong)");
      assert.equal(winningBorderColor(chip("a", [], { href: true, hover: true }), rules), "var(--pl-color-accent)");
      assert.equal(winningBorderColor(chip("button", []), rules), "var(--pl-color-border-strong)");
      assert.equal(winningBorderColor(chip("span", []), rules), "var(--pl-color-border)");
    });

    for (const tone of TONES) {
      const want = `var(--pl-color-status-${tone})`;
      it(`${tone}: link chip keeps its tone border at rest AND on hover (the fixed defect)`, () => {
        assert.equal(winningBorderColor(chip("a", [`pl-chip--${tone}`], { href: true }), rules), want, "link rest");
        assert.equal(winningBorderColor(chip("a", [`pl-chip--${tone}`], { href: true, hover: true }), rules), want, "link hover");
      });
      it(`${tone}: button + inert span chips keep the tone border at rest AND on hover`, () => {
        assert.equal(winningBorderColor(chip("button", [`pl-chip--${tone}`]), rules), want, "button rest");
        assert.equal(winningBorderColor(chip("button", [`pl-chip--${tone}`], { hover: true }), rules), want, "button hover");
        assert.equal(winningBorderColor(chip("span", [`pl-chip--${tone}`]), rules), want, "span rest");
      });
    }
  });
}

describe("Chip — dev warning", () => {
  it("warns when a tone is passed without a status word (untyped caller)", () => {
    const orig = console.warn;
    let warned = "";
    console.warn = (msg) => {
      warned = String(msg);
    };
    try {
      // Bypasses the discriminated union on purpose — this is the untyped-JS path.
      html({ label: "x", tone: "error" });
    } finally {
      console.warn = orig;
    }
    assert.match(warned, /tone/, "expected a console.warn mentioning the missing status");
  });
});
