// package-exports.test.mjs: the `exports` map in @protolabsai/design's package.json.
// protoContent#500 card 1/2. The published package had an exhaustive `exports` map with
// no "./package.json" entry, so `require('@protolabsai/design/package.json')` threw
// ERR_PACKAGE_PATH_NOT_EXPORTED. These pin that the entry is present and — the point of
// the card — that Node's exports resolution now reaches the manifest, WITHOUT weakening
// the exhaustive map (every prior key + target stays byte-identical).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const manifestPath = resolve(__dirname, "../package.json");

// Valid JSON off disk (r2): a parse failure here fails the test.
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

// Every export key + target that existed before this card — the exhaustive map must stay
// intact (this change is purely additive). Kept as a literal so any drift in an existing
// key or its target trips the subset check below.
const BASELINE_EXPORTS = {
  "./tokens": "./src/tokens.js",
  "./tokens.json": "./dist/tokens.json",
  "./css": "./css/index.css",
  "./css/tokens": "./dist/tokens.css",
  "./css/base": "./css/base.css",
  "./tailwind": "./tailwind/preset.cjs",
  "./assets/*": "./assets/*",
};

test("exports \"./package.json\" -> \"./package.json\"", () => {
  assert.equal(manifest.exports["./package.json"], "./package.json");
});

test("every pre-existing export key + target is unchanged (additive only)", () => {
  for (const [key, target] of Object.entries(BASELINE_EXPORTS)) {
    assert.equal(manifest.exports[key], target, `export "${key}" changed or was removed`);
  }
});

test("Node exports resolution reaches package.json (no ERR_PACKAGE_PATH_NOT_EXPORTED)", () => {
  // Self-reference resolves through THIS package's exports map (no node_modules needed).
  // Before the "./package.json" entry existed this threw; now it points at the manifest.
  let resolved;
  assert.doesNotThrow(() => {
    resolved = import.meta.resolve("@protolabsai/design/package.json");
  });
  assert.ok(resolved.endsWith("/package.json"), `resolved to ${resolved}`);
});
