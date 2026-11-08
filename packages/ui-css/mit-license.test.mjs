// #605: @protolabsai/ui, @protolabsai/ui-css and @protolabsai/design all declare
// "license": "MIT" but shipped no license text, so downstream bundles (atlas-plugin)
// could not satisfy MIT's notice requirement. A LICENSE now lives at the repo root
// and a byte-identical copy sits in each published package directory — npm always
// includes a package-root LICENSE in the tarball regardless of the `files` field.
//
// This asserts the invariant structurally: the root LICENSE carries the exact MIT
// text + copyright line, and every published package's LICENSE is byte-identical.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..", "..");

const rootLicense = readFileSync(resolve(repoRoot, "LICENSE"));

// Published package directories that must carry a copy (relative to packages/).
const packageDirs = ["ui", "ui-css", "design-system"];

test("root LICENSE carries the MIT text and the confirmed copyright line", () => {
  const text = rootLicense.toString("utf-8");
  assert.match(text, /^MIT License/, "LICENSE must start with the MIT License heading");
  assert.ok(
    text.includes("Copyright (c) 2026 protoLabs.studio"),
    "LICENSE must carry the operator-confirmed copyright line",
  );
  assert.ok(
    text.includes("Permission is hereby granted, free of charge"),
    "LICENSE must contain the MIT permission grant",
  );
  assert.ok(
    text.includes('THE SOFTWARE IS PROVIDED "AS IS"'),
    "LICENSE must contain the MIT warranty disclaimer",
  );
});

for (const dir of packageDirs) {
  test(`packages/${dir}/LICENSE is byte-identical to the root LICENSE`, () => {
    const pkgLicense = readFileSync(resolve(repoRoot, "packages", dir, "LICENSE"));
    assert.ok(
      rootLicense.equals(pkgLicense),
      `packages/${dir}/LICENSE must be byte-identical to the root LICENSE`,
    );
  });
}
