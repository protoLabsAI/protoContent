// package-exports.test.mjs: the `exports` map in @protolabsai/ui's package.json.
// protoContent#500 card 1/2. The published package had an exhaustive `exports` map with
// no "./package.json" entry, so `require('@protolabsai/ui/package.json')` threw
// ERR_PACKAGE_PATH_NOT_EXPORTED. These pin that the entry is present and — the point of
// the card — that Node's exports resolution now reaches the manifest, WITHOUT weakening
// the exhaustive map (every prior key + target stays byte-identical).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const manifestPath = resolve(__dirname, "../../package.json");

// Valid JSON off disk (r2): a parse failure here fails the test.
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

// Every export key + target that existed before this card — the exhaustive map must stay
// intact (this change is purely additive). Kept as a literal so any drift in an existing
// key or its target trips the subset check below.
const BASELINE_EXPORTS = {
  "./primitives": "./src/primitives.tsx",
  "./layout": "./src/layout.tsx",
  "./marketing": "./src/marketing.tsx",
  "./navigation": "./src/navigation.tsx",
  "./forms": "./src/forms.tsx",
  "./overlays": "./src/overlays.tsx",
  "./data": "./src/data.tsx",
  "./menu": "./src/menu.tsx",
  "./app-shell": "./src/app-shell.tsx",
  "./command-palette": "./src/command-palette.tsx",
  "./tool-card": "./src/tool-card.tsx",
  "./splash": "./src/splash.tsx",
  "./theming": "./src/theming.tsx",
  "./ai": "./src/ai.tsx",
  "./markdown": "./src/markdown.tsx",
  "./styles.css": "./src/styles.css",
  "./plugin-kit.css": "./dist/plugin-kit.css",
  "./plugin-kit.js": "./src/plugin-kit.js",
  "./browser": "./dist/ui.esm.js",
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
    resolved = import.meta.resolve("@protolabsai/ui/package.json");
  });
  assert.ok(resolved.endsWith("/package.json"), `resolved to ${resolved}`);
});

test("public palette subpath exposes matchCommand through the existing exports entry", () => {
  const target = import.meta.resolve("@protolabsai/ui/command-palette");
  assert.ok(target.endsWith("/src/command-palette.tsx"));
  assert.match(readFileSync(fileURLToPath(target), "utf8"), /export \{ matchCommand, commandsView/);
});

// protoPatch finding (release #713): the manifest must declare LICENSE in `files` so it
// says what npm already does (npm always packs a package-root LICENSE).
const pkgDir = dirname(manifestPath);

test("\"files\" declares LICENSE and packages/ui/LICENSE exists", () => {
  assert.ok(Array.isArray(manifest.files), "package.json must declare a \"files\" array");
  assert.ok(manifest.files.includes("LICENSE"), "\"files\" must include \"LICENSE\"");
  assert.ok(existsSync(resolve(pkgDir, "LICENSE")), "packages/ui/LICENSE must exist");
});

test("npm pack --dry-run includes LICENSE in the tarball", (t) => {
  let out;
  try {
    out = execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
      cwd: pkgDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 60_000,
    });
  } catch (err) {
    t.skip(`npm pack unavailable here (${err.code ?? err.message}); covered by the "files" test`);
    return;
  }
  const paths = JSON.parse(out)[0].files.map((f) => f.path);
  assert.ok(paths.includes("LICENSE"), "packed files must include LICENSE");
});
