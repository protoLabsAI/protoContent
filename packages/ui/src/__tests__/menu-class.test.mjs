// Source-contract test (#502, card 2/2): the top-level DropdownMenu.Content in
// menu.tsx must build its class list as cx("pl-menu", className) — the base
// `pl-menu` class is always present (and always first, so it survives whether or
// not a per-instance className is passed) and is never dropped in favour of the
// caller's class. A source contract (not a render) test so it stays dependency-free
// and runs in the @protolabsai/ui-css `test` list alongside menu.test.mjs — see the
// PR note. (The card-1 render test in src/menu.test.mjs exercises the same merge in
// the DOM; this guards the source shape directly.)

import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const __dirname = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(resolve(__dirname, "../menu.tsx"), "utf8");

describe("Menu content className contract (#502)", () => {
  it('merges the caller className onto pl-menu via cx("pl-menu", className)', () => {
    // Robust to attribute reordering: className may sit anywhere in the opening tag.
    assert.match(
      src,
      /<RDropdown\.Content\b[^>]*\bclassName=\{cx\("pl-menu",\s*className\)\}/,
      'the top-level DropdownMenu.Content must set className={cx("pl-menu", className)}',
    );
  });

  it("keeps pl-menu as the first cx argument so it is never dropped", () => {
    // cx() joins its truthy parts in order; pl-menu first means the base menu
    // styling always applies, with or without a per-instance className.
    const call = src.match(/cx\(\s*("[^"]*")\s*,\s*className\s*\)/);
    assert.ok(call, 'expected a cx("…", className) merge on the menu content');
    assert.equal(call[1], '"pl-menu"', "the base class merged with className must be pl-menu");
  });
});
