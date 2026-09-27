// The invariant that broke in protoAgent#2875: a project with no React anywhere must
// be able to `@import "@protolabsai/ui-css"` and install without React entering its
// tree. @protolabsai/ui declares react/react-dom as peerDependencies, and npm 7+
// auto-installs peers — so depending on the component library for its stylesheet
// alone dragged in React, react-dom, scheduler and 15 runtime deps (#495).
//
// This asserts the property structurally: walk this package's workspace dependency
// closure and require every manifest in it to be React-free.

import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const packagesDir = resolve(__dirname, "..");

const manifest = (name) => {
  const dir = readdirSync(packagesDir).find((d) => {
    try {
      return JSON.parse(readFileSync(resolve(packagesDir, d, "package.json"), "utf-8")).name === name;
    } catch {
      return false;
    }
  });
  assert.ok(dir, `no workspace package named ${name}`);
  return JSON.parse(readFileSync(resolve(packagesDir, dir, "package.json"), "utf-8"));
};

const REACT = /^(react|react-dom|scheduler|@types\/react|@types\/react-dom)$/;

// Every package reachable from @protolabsai/ui-css through `dependencies`.
const closure = (rootName) => {
  const seen = new Map();
  const visit = (name) => {
    if (seen.has(name)) return;
    const pkg = manifest(name);
    seen.set(name, pkg);
    for (const dep of Object.keys(pkg.dependencies ?? {})) {
      // Only workspace deps are resolvable here; a non-workspace dep is caught below.
      if (dep.startsWith("@protolabsai/")) visit(dep);
    }
  };
  visit(rootName);
  return seen;
};

test("the ui-css dependency closure pulls in no React", () => {
  for (const [name, pkg] of closure("@protolabsai/ui-css")) {
    for (const field of ["dependencies", "peerDependencies", "optionalDependencies"]) {
      const offenders = Object.keys(pkg[field] ?? {}).filter((d) => REACT.test(d));
      assert.deepEqual(offenders, [], `${name} declares React in ${field}: ${offenders.join(", ")}`);
    }
  }
});

test("ui-css depends only on the zero-dep token package", () => {
  const pkg = manifest("@protolabsai/ui-css");
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}), ["@protolabsai/design"]);
  assert.deepEqual(Object.keys(pkg.peerDependencies ?? {}), []);
  // @protolabsai/design is the floor of the closure — it must stay dependency-free,
  // or a CSS-only consumer inherits whatever lands in it.
  assert.deepEqual(Object.keys(manifest("@protolabsai/design").dependencies ?? {}), []);
});

test("the published stylesheet is reachable and imports only relative partials", () => {
  const pkg = manifest("@protolabsai/ui-css");
  assert.equal(pkg.exports["."], "./styles.css");
  const barrel = readFileSync(resolve(__dirname, "styles.css"), "utf-8");
  const imports = [...barrel.matchAll(/@import\s+"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(imports.length > 0, "barrel has no @import rules");
  for (const spec of imports) {
    assert.ok(spec.startsWith("./styles/"), `barrel imports a non-relative specifier: ${spec}`);
  }
});

test("@protolabsai/ui/styles.css still forwards here, so React consumers are unbroken", () => {
  const ui = manifest("@protolabsai/ui");
  assert.equal(ui.exports["./styles.css"], "./src/styles.css", "the compat export path moved");
  assert.ok(ui.dependencies["@protolabsai/ui-css"], "@protolabsai/ui must depend on @protolabsai/ui-css");
  const forward = readFileSync(resolve(packagesDir, "ui/src/styles.css"), "utf-8");
  assert.match(forward, /@import\s+"@protolabsai\/ui-css\/styles\.css"/);
});

// An exhaustive `exports` map makes every subpath opt-in: a consumer that reads a
// dependency's own manifest (`require('<pkg>/package.json')`) hits
// ERR_PACKAGE_PATH_NOT_EXPORTED unless the map lists `"./package.json"`. Assert the
// self-describing subpath stays reachable for both design-system manifests.
for (const name of ["@protolabsai/ui-css", "@protolabsai/vitepress-theme"]) {
  test(`${name} exports its own package.json`, () => {
    const pkg = manifest(name);
    assert.equal(pkg.exports["./package.json"], "./package.json");
  });
}

test("require.resolve('@protolabsai/ui-css/package.json') resolves via the exports map", () => {
  // Self-reference goes through this package's own `exports`, exactly like an external
  // consumer's `require('@protolabsai/ui-css/package.json')` — so this fails with
  // ERR_PACKAGE_PATH_NOT_EXPORTED if the `"./package.json"` entry is ever dropped.
  const require = createRequire(import.meta.url);
  const resolved = require.resolve("@protolabsai/ui-css/package.json");
  const pkg = JSON.parse(readFileSync(resolved, "utf-8"));
  assert.equal(pkg.name, "@protolabsai/ui-css");
});
