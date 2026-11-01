// node --test can't parse TSX, so this file is a thin loader: it esbuild-compiles
// the real suite (app-shell-width.test.tsx — same compile shape the other component
// tests use) and imports the bundle, whose test() blocks register against this
// runner. `packages: external` keeps every bare import (react, happy-dom, and the
// CJS @dnd-kit/* that `require`s react) resolved by node at runtime — one shared
// React instance — while only our own TSX is bundled.
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/app-shell-width.test.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "app-shell-width.test.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

await import(outfile);
