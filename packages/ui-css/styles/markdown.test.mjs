import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const __dirname = dirname(fileURLToPath(import.meta.url));

function readCss(filename) {
  return readFileSync(resolve(__dirname, filename), "utf-8");
}

// The renderer themes prose + streamdown's interactive chrome via stable
// [data-streamdown="…"] hooks. These must hold in BOTH the source partial and the
// flattened plugin-kit bundle (no-build iframe consumers) — the bundle is generated
// and silently drifts, so we assert it here too. (protoContent #298/#297)
const SELECTORS = [
  '.pl-markdown', // container
  '[data-streamdown="heading-1"]', // typography
  '[data-streamdown="inline-code"]',
  '[data-streamdown="link"]', // link-button reset
  '[data-streamdown="table-header-cell"]', // tables
  '[data-streamdown="code-block"]', // code well
  '[data-streamdown="code-block-actions"]', // chrome positioning (#297)
  '[data-streamdown="image-wrapper"]', // image chrome anchor (#297)
  '.pl-md-img-actions', // image action cluster (download/fullscreen/new-tab)
  '@media (hover: none)', // cluster always visible on touch (.pl-msg-actions precedent)
  '[data-streamdown="mermaid-block-actions"]', // chrome (#297)
  'button:not([data-streamdown="link"])', // shared chrome-button treatment (#297)
];

describe("markdown.css — brand-themed renderer", () => {
  const srcCss = readCss("markdown.css");
  const distCss = readCss("../../ui/dist/plugin-kit.css");

  const files = [
    { name: "@protolabsai/ui-css/styles/markdown.css", css: srcCss, bundle: false },
    // `bundle` marks the flattened kit — every component concatenated, so scans that
    // only make sense for the markdown partial must be scoped to its section below.
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: distCss, bundle: true },
  ];

  for (const { name, css, bundle } of files) {
    describe(name, () => {
      for (const sel of SELECTORS) {
        it(`themes ${sel}`, () => {
          assert.ok(css.includes(sel), `${name} is missing a rule for ${sel}`);
        });
      }

      it("is token-driven (references --pl-* custom properties)", () => {
        assert.match(css, /var\(--pl-color-/, "should style via --pl-color-* tokens");
      });

      it("keeps table cells off `overflow-wrap: anywhere`", () => {
        // The container sets `overflow-wrap: anywhere`, which is right for prose but
        // also participates in MIN-CONTENT sizing — it tells the browser a cell may be
        // one character wide. With `table-layout: auto` + `width: 100%` the auto
        // algorithm then starves a narrow column: a column of short ids rendered
        // `bd-r5g` as "bd / - / r5 / g", one character per line. `break-word` wraps long
        // content without collapsing min-content, so the column keeps its own width.
        const section = bundle ? css.slice(css.indexOf(".pl-markdown")) : css;
        const cellRule = section.match(
          /\[data-streamdown="table-header-cell"\][\s\S]*?\{([\s\S]*?)\}/
        );
        assert.ok(cellRule, `${name} is missing the shared table-cell rule`);
        assert.match(
          cellRule[1],
          /overflow-wrap:\s*break-word/,
          "table cells must re-declare overflow-wrap: break-word, or the container's " +
            "`anywhere` collapses a narrow column to one character per line"
        );
      });

      it("has no hardcoded hex colors (use tokens, not literals)", () => {
        // Scope the scan to the markdown section in the flattened bundle, and strip
        // comments first (issue refs like "#298" aren't colors).
        const section = bundle ? css.slice(css.indexOf(".pl-markdown")) : css;
        const code = section.replace(/\/\*[\s\S]*?\*\//g, "");
        const hex = code.match(/#[0-9a-fA-F]{3,8}\b/g);
        assert.equal(hex, null, `markdown CSS must not hardcode hex colors: ${hex}`);
      });
    });
  }
});
