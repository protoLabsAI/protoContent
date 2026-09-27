// browser-bundle.test.mjs: the plugin-iframe ESM bundle (scripts/build-browser-bundle.mjs).
// Builds src/browser.tsx in memory (write:false, via the script's own exported esbuild
// config — no duplicated options) and asserts the contract card protoContent#507 [1/2]
// promises: ONE self-contained ESM file — every runtime dep inlined (no bare
// `import … from "x"`), no JSX, the explicit plugin-safe export surface present and
// unrenamed, and byte-identical across runs. Card 1 commits dist/ui.esm.js (so the
// ./browser export resolves at publish); its render smoke test and the root drift
// check land in card 2. This test builds in memory (write:false) and never writes it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { transform } from "esbuild";
import { bundle } from "../scripts/build-browser-bundle.mjs";

// The plugin-safe surface browser.tsx must expose: createRoot, the components, and
// the React runtime (element factory + hooks) a no-build page needs to build the
// tree it renders and to run its own hooks against the SAME bundled react — a second
// React copy would throw "Invalid hook call".
const EXPECTED_EXPORTS = [
  "createRoot",
  "Button",
  "Badge",
  "Card",
  "Tag",
  "Input",
  "ScrollArea",
  "CodeBlock",
  "Alert",
  "React",
  "createElement",
  "Fragment",
  "useState",
  "useEffect",
  "useLayoutEffect",
  "useRef",
  "useMemo",
  "useCallback",
  "useContext",
  "useReducer",
  "useId",
];

test("bundles to one self-contained ESM file — no external bare imports", async () => {
  const { text } = await bundle();
  // Everything is inlined, so every `… from "x"` specifier must be relative (there
  // should be none at all) — in particular no `from "react"` / `"react-dom/client"`.
  const bare = [...text.matchAll(/\bfrom\s*["']([^"']+)["']/g)]
    .map((m) => m[1])
    .filter((spec) => !spec.startsWith(".") && !spec.startsWith("/"));
  assert.deepEqual(bare, [], `unresolved bare imports remain: ${bare.join(", ")}`);
});

test("emits no JSX — the output is valid, parseable JS", async () => {
  const { text } = await bundle();
  // esbuild's `js` loader parse-fails on raw JSX, so a clean transform proves the
  // .tsx compiled away (automatic runtime → jsx() calls, no angle-bracket tags).
  await assert.doesNotReject(() => transform(text, { loader: "js" }), "output still contains JSX");
});

test("exports the explicit plugin-safe surface, unrenamed", async () => {
  const { text } = await bundle();
  // esbuild renames locals but keeps the public name (after `as`, or bare) in the
  // final `export { … }` block; assert each expected name survives there.
  const exportBlock = (text.match(/export\s*\{[^}]*\}/g) ?? []).join(" ");
  assert.ok(exportBlock, "no export block found in the bundle");
  for (const name of EXPECTED_EXPORTS) {
    assert.match(exportBlock, new RegExp(`\\b${name}\\b`), `missing export: ${name}`);
  }
});

test("stays lean — the markdown engine is tree-shaken out", async () => {
  const { text } = await bundle();
  // CodeBlock lives in ai.tsx, which re-exports Markdown (streamdown + Shiki + KaTeX).
  // The package is side-effect-free bar CSS, so that unused re-export must drop; if it
  // ever leaks in, the "self-contained" bundle balloons — catch the regression here.
  for (const marker of ["katex", "shiki", "streamdown", "mermaid"]) {
    assert.ok(!text.toLowerCase().includes(marker), `markdown engine leaked into the bundle: ${marker}`);
  }
});

test("is deterministic — two builds are byte-identical", async () => {
  const a = await bundle();
  const b = await bundle();
  assert.ok(Buffer.from(a.contents).equals(Buffer.from(b.contents)), "bundle output is not byte-deterministic");
});
