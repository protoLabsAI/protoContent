#!/usr/bin/env node
/**
 * protolabs-sync-assets — fan this package's brand marks out into a consuming
 * repo's served dirs. @protolabsai/design/assets is the one source of truth; the
 * copies are generated, not committed (or, for GitHub-rendered galleries, a
 * committed mirror guarded in CI). Recolor/replace a mark in this package, re-run,
 * and every surface follows.
 *
 * Per-repo config: `brand-assets.config.json`, found by walking up from cwd, so it
 * works whether invoked from the repo root or a nested package (e.g. an app's
 * prebuild). Dest dirs resolve relative to that config file (the repo root).
 *
 *   protolabs-sync-assets            # every surface in the config
 *   protolabs-sync-assets docs       # only the named surface(s)
 *
 * Config shape:
 *   {
 *     "surfaces": {
 *       "<name>": { "<dest-dir>": { "<src-name>": "<dest-name>", ... } }
 *       "<name>": { "<dest-dir>": "*" }   // "*" mirrors every asset, same names
 *     }
 *   }
 */
import { readdirSync, readFileSync, copyFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ASSETS = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");

function findConfig(start) {
  let dir = resolve(start);
  for (;;) {
    const candidate = join(dir, "brand-assets.config.json");
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return null; // hit filesystem root
    dir = parent;
  }
}

const configPath = findConfig(process.cwd());
if (!configPath) {
  console.error("[sync-assets] no brand-assets.config.json found (searched up from cwd)");
  process.exit(1);
}
const root = dirname(configPath);
const { surfaces } = JSON.parse(readFileSync(configPath, "utf8"));
if (!surfaces || typeof surfaces !== "object") {
  console.error(`[sync-assets] ${configPath} has no "surfaces" object`);
  process.exit(1);
}

const requested = process.argv.slice(2);
const groups = requested.length ? requested : Object.keys(surfaces);

const allAssets = () =>
  readdirSync(ASSETS).filter((f) => statSync(join(ASSETS, f)).isFile());

let count = 0;
for (const group of groups) {
  const dirs = surfaces[group];
  if (!dirs) {
    console.error(`[sync-assets] unknown surface "${group}" — known: ${Object.keys(surfaces).join(", ")}`);
    process.exit(1);
  }
  for (const [destDir, map] of Object.entries(dirs)) {
    const dest = join(root, destDir);
    mkdirSync(dest, { recursive: true });
    const files = map === "*"
      ? Object.fromEntries(allAssets().map((f) => [f, f]))
      : map;
    for (const [from, to] of Object.entries(files)) {
      copyFileSync(join(ASSETS, from), join(dest, to));
      count++;
    }
  }
}
console.log(`[sync-assets] copied ${count} mark(s) from @protolabsai/design → ${groups.join(", ")}`);
