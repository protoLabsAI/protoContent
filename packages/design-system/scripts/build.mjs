/**
 * Generates dist/tokens.css (CSS custom properties, `--pl-*`) and
 * dist/tokens.json from src/tokens.js. Run with `pnpm build`.
 *
 * Keeping these generated (never hand-edited) is the anti-drift guarantee:
 * the CSS the sites consume and the JSON the Tailwind preset reads both come
 * from the same object.
 *
 * Theme emission:
 *   :root                                  — default (protoLabs.studio dark)
 *   @media (prefers-color-scheme: light)   — OS preference drives light (apps)
 *   :root[data-theme="light"|"dark"]       — explicit force (beats the media query;
 *                                            marketing pins dark via [data-theme="dark"])
 */

import { tokens, light } from "../src/tokens.js";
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

const toVars = (obj, indent = "  ") =>
  Object.entries(obj)
    .map(([k, v]) => `${indent}${k}: ${v};`)
    .join("\n");

// Full default set (dark) + the light overrides and the matching dark values
// for the same keys (so the explicit [data-theme="dark"] force can win).
const flat = flatten(tokens, "--pl", {});
const lightFlat = flatten(light, "--pl", {});
// Every light override must correspond to a real default token, else the
// forced-dark block below would emit `undefined`. Fail loudly instead.
const orphans = Object.keys(lightFlat).filter((k) => !(k in flat));
if (orphans.length) throw new Error(`light overrides reference unknown tokens: ${orphans.join(", ")}`);
const darkVariant = Object.fromEntries(Object.keys(lightFlat).map((k) => [k, flat[k]]));

const css = `/* GENERATED from src/tokens.js by scripts/build.mjs — do not edit by hand. */
:root {
  color-scheme: dark;
${toVars(flat)}
}

/* Light mode — the user's OS preference drives it. Apps inherit automatically;
 * marketing pins dark with [data-theme="dark"] below (attribute selectors beat
 * this media block on specificity). */
@media (prefers-color-scheme: light) {
  :root {
    color-scheme: light;
${toVars(lightFlat, "    ")}
  }
}

/* Explicit theme force — wins over the OS preference above. */
:root[data-theme="light"] {
  color-scheme: light;
${toVars(lightFlat, "  ")}
}
:root[data-theme="dark"] {
  color-scheme: dark;
${toVars(darkVariant, "  ")}
}
`;

writeFileSync(join(dist, "tokens.css"), css);
writeFileSync(join(dist, "tokens.json"), JSON.stringify({ ...tokens, light }, null, 2) + "\n");
console.log(
  `[design] wrote dist/tokens.css (${Object.keys(flat).length} vars, +${Object.keys(lightFlat).length} light overrides) + dist/tokens.json`,
);
