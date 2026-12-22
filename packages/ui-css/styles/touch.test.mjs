import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const __dirname = dirname(fileURLToPath(import.meta.url));

function readCss(filename) {
  return readFileSync(resolve(__dirname, filename), "utf-8");
}

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** Return the body of the first `@media (hover: none) { … }` block (brace-balanced). */
function hoverNoneBlock(css) {
  const start = css.search(/@media\s*\(hover:\s*none\)\s*\{/);
  if (start < 0) return null;
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return css.slice(open + 1, i);
  }
  return null;
}

/** Find the body of the rule whose comma-separated selector list contains `selector`. */
function findRuleBody(css, selector) {
  const re = /([^{}]+)\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const selectors = m[1].split(",").map((s) => s.trim());
    if (selectors.includes(selector)) return m[2];
  }
  return null;
}

/** Bodies of every rule whose selector list contains `selector`. */
function rulesFor(css, selector) {
  return [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter((m) => m[1].split(",").map((s) => s.trim()).includes(selector))
    .map((m) => m[2]);
}

/** Every rule (outside or inside the block) whose selector list contains `selector`. */
function countRules(css, selector) {
  const re = /([^{}]+)\{([^}]*)\}/g;
  let n = 0;
  let m;
  while ((m = re.exec(css))) {
    if (m[1].split(",").map((s) => s.trim()).includes(selector)) n++;
  }
  return n;
}

/* Touch floor (Engineer workspace gap 9): text buttons, segmented pills,
   interactive chips and selects get a 44px target under `(hover: none)` —
   the overlay idiom for controls whose box must not move, min-height for the
   select (a native <select> can't carry ::after). Hover devices are untouched. */
const files = [
  { name: "@protolabsai/ui-css/styles/touch.css", css: readCss("touch.css") },
  {
    // plugin-kit.css concatenates every partial (several have their own
    // `(hover: none)` blocks); read only the touch.css section of it.
    name: "@protolabsai/ui/dist/plugin-kit.css",
    css: readCss("../../ui/dist/plugin-kit.css").split("ui component: touch.css")[1] ?? "",
  },
];

const OVERLAY = [".pl-btn", ".pl-seg", "button.pl-chip", "a.pl-chip"];

for (const { name, css: raw } of files) {
  const css = stripComments(raw);
  const block = hoverNoneBlock(css);

  describe(`${name} — touch floor`, () => {
    it("has a (hover: none) block", () => {
      assert.ok(block, "@media (hover: none) block not found");
    });

    for (const sel of OVERLAY) {
      it(`${sel} is position: relative under (hover: none)`, () => {
        const bodies = rulesFor(block, sel);
        assert.ok(bodies.some((b) => /position:\s*relative/.test(b)), `${sel} needs position: relative`);
        // The overlay must not resize the control: no box-size declarations on it.
        for (const b of bodies) {
          assert.doesNotMatch(b, /(?:^|[\s;])(?:min-|max-)?(?:width|height)\s*:|padding/);
        }
      });

      it(`${sel}::after is a centred 44px overlay under (hover: none)`, () => {
        const body = findRuleBody(block, `${sel}::after`);
        assert.ok(body, `${sel}::after not in a (hover: none) rule`);
        assert.match(body, /content:\s*""/);
        assert.match(body, /position:\s*absolute/);
        assert.match(body, /top:\s*50%/);
        assert.match(body, /left:\s*50%/);
        assert.match(body, /transform:\s*translate\(-50%,\s*-50%\)/);
        assert.match(body, /min-width:\s*44px/);
        assert.match(body, /min-height:\s*44px/);
        assert.match(body, /width:\s*100%/);
        assert.match(body, /height:\s*100%/);
      });
    }

    it(".pl-btn--icon shares the single .pl-btn overlay rule (no stacked duplicate)", () => {
      assert.equal(findRuleBody(block, ".pl-btn--icon::after"), findRuleBody(block, ".pl-btn::after"));
      assert.equal(countRules(block, ".pl-btn--icon::after"), 1);
      assert.equal(countRules(block, ".pl-btn::after"), 1);
    });

    it(".pl-select (and the DropdownSelect trigger reusing it) gets min-height: 44px", () => {
      // `.pl-select` also appears in the focus-zoom rule; find the one with min-height.
      const all = rulesFor(block, ".pl-select");
      assert.ok(all.some((b) => /min-height:\s*44px/.test(b)), ".pl-select needs min-height: 44px");
    });

    for (const sel of [".pl-seg", "button.pl-chip", "a.pl-chip"]) {
      it(`${sel} gets tap behaviour under (hover: none)`, () => {
        const all = rulesFor(block, sel);
        assert.ok(all.some((b) => /-webkit-tap-highlight-color:\s*transparent/.test(b)
          && /touch-action:\s*manipulation/.test(b)), `${sel} missing tap behaviour`);
      });

      it(`${sel}:active gets press feedback under (hover: none)`, () => {
        const body = findRuleBody(block, `${sel}:active`);
        assert.ok(body, `${sel}:active not found`);
        assert.match(body, /opacity:\s*0\.6/);
      });
    }

    it("adds no hit-target rules outside (hover: none)", () => {
      const outside = css.replace(block, "");
      for (const sel of [...OVERLAY, ...OVERLAY.map((s) => `${s}::after`), ".pl-select"]) {
        if (name.endsWith("touch.css")) {
          assert.equal(countRules(outside, sel), 0, `${sel} must stay inside (hover: none)`);
        }
      }
    });
  });
}
