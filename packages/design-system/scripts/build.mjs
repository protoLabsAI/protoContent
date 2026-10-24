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
 *   @media (prefers-color-scheme: light)   — OS preference drives light, on every
 *                                            surface: apps AND marketing
 *   :root[data-theme="light"|"dark"]       — explicit force (beats the media query).
 *                                            For surfaces with a theme picker — see
 *                                            applyMode in @protolabsai/ui theming.tsx.
 *                                            Marketing does NOT force a theme.
 */

import { tokens, light, flatten } from "../src/tokens.js";
import { buildVideoManifest, buildFramesSvg } from "../src/video.js";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "..", "dist");
mkdirSync(dist, { recursive: true });

// kebab()/flatten() live in tokens.js — the emitted --pl-* vocabulary is a
// property of the token tree, not of this script, and the resolved-value exports
// (brandGradientCss) need the same mapping. One copy, so the CSS the build emits
// and the literals a Satori renderer bakes in can't disagree.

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

/* Light mode — the user's OS preference drives it, on every surface: apps and
 * marketing alike. The explicit [data-theme] force below beats this block on
 * specificity, and is for surfaces that ship a theme picker (see applyMode in
 * @protolabsai/ui theming.tsx). Marketing does NOT force a theme. */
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

// ── Video contract (protoLabs bookends v1, #606 slice 2) ──────────────────
// The manifest and the SVG reference atlas are GENERATED from src/video.js so a
// rebuild is deterministic and the machine fixtures can't drift from the exact
// arithmetic. The palette (color roles) is resolved ONCE here from the token
// snapshots inside video.js — no second copy of the brand colors.
const videoManifest = buildVideoManifest();
const framesSvg = buildFramesSvg();
writeFileSync(join(dist, "video.json"), JSON.stringify(videoManifest, null, 2) + "\n");
writeFileSync(join(dist, "video-frames.svg"), framesSvg);
console.log(
  `[design] wrote dist/video.json (${videoManifest.profile}) + dist/video-frames.svg (${videoManifest.assets.symbolCount} frame symbols)`,
);
