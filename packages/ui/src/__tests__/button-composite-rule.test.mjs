// Docs-as-code test for protoContent#551 — the Button story meta must carry the
// raw-<button> usage rule as Storybook docs (`parameters.docs.description.component`).
// It pins the rule text (action buttons use Button; a raw <button> is sanctioned
// ONLY for composite row/trigger elements, which must have type="button", the DS
// focus-visible ring, DS tokens with no literals, and multi-element children) and
// that the reference to #551 is present — and that the existing stories still export.
//
// Same harness shape as foundations.stories.test.mjs / stories-523.test.mjs: compile
// the .stories.tsx with esbuild (packages external — same react instance as the test)
// under the node --test runner. The `import type` from @storybook/react is erased, so
// only the story object literals + meta survive; reading `meta` needs no DOM/render.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Compile the story (bundle only our own src; packages stay external) ────────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/button.stories.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../Button.stories.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const mod = await import(outfile);
const meta = mod.default;

describe("Button.stories meta > docs description (protoContent#551 raw-<button> rule)", () => {
  const component = meta?.parameters?.docs?.description?.component;

  it("exposes a docs description string on the meta", () => {
    assert.equal(typeof component, "string", "meta.parameters.docs.description.component is a string");
    assert.ok(component.trim().length > 0, "the docs description is non-empty");
  });

  it("states action buttons use the DS Button", () => {
    assert.match(component, /action button/i);
    assert.match(component, /\bButton\b/);
  });

  it("scopes the raw <button> exception to composite row/trigger elements", () => {
    assert.match(component, /raw `?<button>`?/i);
    assert.match(component, /composite/i);
    assert.match(component, /row\/trigger|trigger/i);
  });

  it("requires type=\"button\", the DS focus-visible ring, DS tokens with no literals, and multi-element children", () => {
    assert.match(component, /type="button"/);
    assert.match(component, /focus-visible/i);
    assert.match(component, /token/i);
    assert.match(component, /no literals/i);
    assert.match(component, /multi-element children/i);
  });

  it("references protoContent#551", () => {
    assert.match(component, /551/);
  });
});

describe("Button.stories — the existing stories are still exported (unchanged)", () => {
  for (const name of ["Default", "Primary", "Disabled", "Variants", "Sizes", "IconOnly", "IconSizes", "Loading"]) {
    it(`exports ${name}`, () => {
      assert.ok(name in mod, `story "${name}" is still exported`);
    });
  }
});
