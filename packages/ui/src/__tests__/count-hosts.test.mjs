// Host tests for protoContent#505 (card 2/2): the nav + app-shell count badges are
// rendered through the typed Count primitive, and the emitted markup is byte-identical
// to the hand-written `.pl-count` spans they replaced — including AppShell's "9+" cap.
// Same harness as count.test.mjs: compile the source with esbuild (packages external so
// dnd-kit/react resolve to the test's own instance) and render to a static string. The
// four hosts are pure enough for renderToStaticMarkup — no happy-dom harness needed.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Compile the hosts (bundle only our own src; packages stay external) ─────────
function compile(entry, name) {
  const outfile = resolve(__dirname, `../../node_modules/.cache/pl-ui-tests/${name}.bundle.mjs`);
  mkdirSync(dirname(outfile), { recursive: true });
  buildSync({
    entryPoints: [resolve(__dirname, entry)],
    bundle: true,
    packages: "external",
    format: "esm",
    jsx: "automatic",
    outfile,
  });
  return outfile;
}

const navFile = compile("../navigation.tsx", "navigation-hosts");
const shellFile = compile("../app-shell.tsx", "app-shell-hosts");

const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const { Tabs, SideNav, TabBar } = await import(navFile);
const { SurfaceRail } = await import(shellFile);

const h = React.createElement;
const html = (ui) => renderToStaticMarkup(ui);
const noop = () => {};

describe("Count hosts (#505) — nav badges render via Count", () => {
  it("Tabs (non-segmented) renders the badge as span.pl-count", () => {
    const out = html(
      h(Tabs, { items: [{ id: "a", label: "A", badge: 5 }], active: "a", onSelect: noop, ariaLabel: "Sections" }),
    );
    assert.match(out, /<span class="pl-count">5<\/span>/);
  });

  it("Tabs segmented variant never renders a count badge", () => {
    const out = html(
      h(Tabs, {
        items: [{ id: "a", label: "A", badge: 5 }],
        active: "a",
        onSelect: noop,
        variant: "segmented",
        ariaLabel: "Scope",
      }),
    );
    assert.ok(!out.includes("pl-count"), "segmented tabs suppress the badge, as before");
  });

  it("SideNav renders the badge as span.pl-count", () => {
    const out = html(
      h(SideNav, { items: [{ id: "a", label: "A", badge: 7 }], active: "a", onSelect: noop, ariaLabel: "Sections" }),
    );
    assert.match(out, /<span class="pl-count">7<\/span>/);
  });

  it("TabBar renders the badge as span.pl-count", () => {
    const out = html(
      h(TabBar, { items: [{ id: "a", label: "A", badge: 2 }], activeId: "a", onSelect: noop, ariaLabel: "Tabs" }),
    );
    assert.match(out, /<span class="pl-count">2<\/span>/);
  });
});

describe("Count hosts (#505) — AppShell rail badge + 9+ cap", () => {
  const rail = (badge) =>
    html(
      h(SurfaceRail, {
        side: "left",
        ariaLabel: "Left surfaces",
        items: [{ id: "a", label: "A", icon: null, badge }],
        activeId: "a",
        onSelect: noop,
      }),
    );

  it("renders the rail badge as span.pl-count.pl-count--rail", () => {
    assert.match(rail(3), /<span class="pl-count pl-count--rail">3<\/span>/);
  });

  it('caps a badge over 9 at "9+"', () => {
    assert.match(rail(42), /<span class="pl-count pl-count--rail">9\+<\/span>/);
  });

  it("shows an exact count at the 9 boundary (no cap)", () => {
    assert.match(rail(9), /<span class="pl-count pl-count--rail">9<\/span>/);
  });
});
