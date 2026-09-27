// Bundles src/browser.tsx into dist/ui.esm.js — the single self-contained ESM
// file protoAgent plugin iframe pages import to use the React DS components
// with no build step (ADR 0026 console views, protoContent#507). React,
// react-dom and every runtime dep are inlined; nothing stays external, so the
// output carries no bare `import … from "x"`. CSS is NOT bundled — consumers
// keep linking plugin-kit.css. Output is minified and deterministic (two runs
// are byte-identical), like dist/plugin-kit.css, so no-build / CDN consumers can
// fetch it straight from the published package.
//
// Run: pnpm --filter @protolabsai/ui build:browser-bundle

import { build } from "esbuild";
import { writeFileSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const ui = resolve(here, "..");

export const entry = resolve(ui, "src/browser.tsx");
export const outfile = resolve(ui, "dist/ui.esm.js");

// The single esbuild config — exported so the test can build the exact same
// bundle in memory (see browser-bundle.test.mjs) instead of duplicating options.
export const buildOptions = {
  entryPoints: [entry],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
  legalComments: "none",
  // A plugin iframe has no module resolver: inline React/react-dom and every
  // runtime dep so the file resolves to itself, with no external bare imports.
  external: [],
  // React reads process.env.NODE_ENV; a browser has no `process`. Pin the
  // production build so the bundle is self-contained (and deterministic).
  define: { "process.env.NODE_ENV": '"production"' },
  // JSX via the automatic runtime (react/jsx-runtime, itself bundled) — the
  // emitted file contains no JSX.
  jsx: "automatic",
  // Compute bytes in memory; this script owns the write (below) so the output
  // path and sizing stay under one roof.
  write: false,
};

/** Bundle browser.tsx and return esbuild's single output file. */
export async function bundle() {
  const result = await build(buildOptions);
  return result.outputFiles[0];
}

// Run as a script (not imported by the test): write the artifact + print sizes.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = await bundle();
  mkdirSync(dirname(outfile), { recursive: true });
  writeFileSync(outfile, out.contents);
  const kb = (n) => (n / 1024).toFixed(1);
  console.log(
    `ui.esm.js written — ${kb(out.contents.length)} kB raw, ${kb(gzipSync(out.contents).length)} kB gzip`,
  );
}
