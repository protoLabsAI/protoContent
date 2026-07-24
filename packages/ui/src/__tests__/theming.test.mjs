// node --test can't parse TSX, so this file is a thin loader: it esbuild-compiles
// the real suite (theming.test.tsx — same compile shape the other component tests
// use for their subjects) and imports the bundle, whose describe/it blocks register
// against this runner. react/react-dom stay external so the suite and the component
// share one React instance; @protolabsai/design/tokens.json is bundled because a
// runtime ESM import of JSON would require import attributes theming.tsx doesn't use.
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/theming.test.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "theming.test.tsx")],
  bundle: true,
  platform: "node",
  packages: "bundle",
  external: ["react", "react-dom", "react/jsx-runtime", "react-dom/client", "happy-dom", "culori"],
  format: "esm",
  jsx: "automatic",
  outfile,
});

await import(outfile);
