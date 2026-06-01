#!/usr/bin/env node
/**
 * Sync brand marks from the ONE source of truth — @protolabsai/design/assets —
 * into each surface's runtime-served static dir.
 *
 * Why this exists: a browser can't load a favicon from node_modules, so every
 * framework needs the mark sitting in its own served dir (docs/public,
 * apps/payload/public). Historically those were hand-committed copies — four of
 * them — which is exactly how the favicon drifted when the brand recolored. Here
 * the copies are GENERATED and gitignored: there is one tracked source (the
 * design package), everything else derives from it. Change a mark in the package,
 * rebuild, and every surface picks it up. Nothing to hand-edit, nothing to drift.
 *
 * Fleet pattern: any repo that consumes @protolabsai/design drops in this script
 * (adapting SURFACES to its own served dirs) and prefixes its build with it.
 *
 *   node scripts/sync-brand-assets.mjs            # all surfaces
 *   node scripts/sync-brand-assets.mjs docs       # just the docs site
 *   node scripts/sync-brand-assets.mjs payload    # just the payload app
 */
import { createRequire } from "node:module";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
// Resolve via the package's exported ./assets/* — portable to any repo that has
// @protolabsai/design installed (workspace symlink here, real node_modules elsewhere).
const SRC = dirname(require.resolve("@protolabsai/design/assets/favicon.svg"));
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// Each surface declares the marks it serves, mapped { source name: served name }.
// Only the marks a surface actually references — not the whole asset set.
const SURFACES = {
  docs: {
    "docs/public": {
      "favicon.svg": "favicon.svg",
      "protolabs-icon-outline.svg": "protolabs-icon-outline.svg",
    },
  },
  payload: {
    "apps/payload/public": {
      "favicon.svg": "favicon.svg",
      "protolabs-icon-outline.svg": "protolabs-icon-outline.svg",
    },
  },
};

const requested = process.argv.slice(2);
const groups = requested.length ? requested : Object.keys(SURFACES);

let count = 0;
for (const group of groups) {
  const dirs = SURFACES[group];
  if (!dirs) {
    console.error(`[sync-assets] unknown surface "${group}" — known: ${Object.keys(SURFACES).join(", ")}`);
    process.exit(1);
  }
  for (const [dir, files] of Object.entries(dirs)) {
    const dest = join(ROOT, dir);
    mkdirSync(dest, { recursive: true });
    for (const [from, to] of Object.entries(files)) {
      copyFileSync(join(SRC, from), join(dest, to));
      count++;
    }
  }
}
console.log(`[sync-assets] copied ${count} brand mark(s) from @protolabsai/design/assets → ${groups.join(", ")}`);
