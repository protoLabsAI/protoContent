/**
 * Generates dist/tokens.css (CSS custom properties, `--pl-*`) and
 * dist/tokens.json from src/tokens.js. Run with `pnpm build`.
 *
 * Keeping these generated (never hand-edited) is the anti-drift guarantee:
 * the CSS the sites consume and the JSON the Tailwind preset reads both come
 * from the same object.
 */

import { tokens } from "../src/tokens.js";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "..", "dist");
mkdirSync(dist, { recursive: true });

const kebab = (s) => String(s).replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

function flatten(obj, prefix, acc) {
  for (const [k, v] of Object.entries(obj)) {
    const name = `${prefix}-${kebab(k)}`;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, name, acc);
    else acc[name] = String(v);
  }
  return acc;
}

const flat = flatten(tokens, "--pl", {});
const vars = Object.entries(flat)
  .map(([k, v]) => `  ${k}: ${v};`)
  .join("\n");

const css = `/* GENERATED from src/tokens.js by scripts/build.mjs — do not edit by hand. */
:root {
${vars}
}

/* Light-ground sites: the dark-mode gradient stops wash out, so swap to the
 * saturated variant. The rest of the palette is dark-first by design. */
@media (prefers-color-scheme: light) {
  :root {
    --pl-gradient-brand: ${tokens.gradient.brandLight};
  }
}
`;

writeFileSync(join(dist, "tokens.css"), css);
writeFileSync(join(dist, "tokens.json"), JSON.stringify(tokens, null, 2) + "\n");
console.log(`[design] wrote dist/tokens.css (${Object.keys(flat).length} vars) + dist/tokens.json`);
