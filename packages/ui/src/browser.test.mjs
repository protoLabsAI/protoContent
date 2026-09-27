// browser.test.mjs: the COMMITTED plugin-iframe bundle, dist/ui.esm.js (protoContent#507
// card 2). Where browser-bundle.test.mjs builds src/browser.tsx in memory and pins the
// build contract, this suite exercises the artifact a published plugin page actually
// imports: it reads dist/ui.esm.js off disk, then imports it as one self-contained ESM
// module and drives its OWN inlined React + react-dom/client inside happy-dom.
//
// What these pin:
//  - the built file text carries no bare-specifier imports (`from "x"` / `import("x")`
//    that is neither relative nor a URL) — React/react-dom stay inlined, nothing external
//  - it inlines NO token CSS (`--pl-color-*` definitions) — plugin-kit.css stays the
//    single styling dependency, so the bundle can't drift into shipping its own colors
//  - Card, Badge and Button mount via the bundle's own createRoot into a happy-dom
//    document with the expected text and `.pl-*` classes
//  - a Button onClick fires on a real click (interactive behaviour survives the bundle)

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));
const bundlePath = resolve(__dirname, "../dist/ui.esm.js");
const bundleText = readFileSync(bundlePath, "utf8");

// ── DOM globals (must exist before the bundle's inlined react-dom/client loads) ──
const window = new Window({ url: "https://plugin.test/" });
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
globalThis.HTMLElement = window.HTMLElement;
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.MessageChannel = window.MessageChannel;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);

// The bundle IS the module under test — its own inlined React drives the render, so a
// plugin page never loads a second React copy (which would break hooks). Imported after
// the DOM globals above are in place.
const { createRoot, createElement: h, Card, Badge, Button } = await import(bundlePath);

// ── Harness ──────────────────────────────────────────────────────────────────────
let mounts = [];

// The bundle is a production React build, so `act()` isn't exported to flush renders
// synchronously. React's scheduler commits on a MessageChannel task, which races a
// single `setTimeout(0)`; drain several macrotasks so that task always gets to run.
const drain = async () => {
  for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0));
};

// Render, then drain until React has committed something into the container (bounded, so
// a genuinely empty render still returns instead of hanging).
async function render(ui) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  root.render(ui);
  mounts.push({ root, container });
  for (let i = 0; i < 20 && container.childNodes.length === 0; i++) {
    await new Promise((r) => setTimeout(r, 0));
  }
  return container;
}

beforeEach(() => {
  mounts = [];
});

afterEach(() => {
  for (const { root, container } of mounts) {
    root.unmount();
    container.remove();
  }
});

describe("dist/ui.esm.js — built bundle text contract", () => {
  it("carries no bare-specifier imports — everything stays inlined", () => {
    // Collect every static `from "…"` and dynamic `import("…")` specifier, then keep only
    // the bare ones: not relative (`.`/`/`) and not a URL/scheme (no `x:` prefix like
    // node:, http:, data:). React and react-dom/client are inlined, so this must be empty.
    const specifiers = [
      ...bundleText.matchAll(/\bfrom\s*["']([^"']+)["']/g),
      ...bundleText.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g),
    ].map((m) => m[1]);
    const bare = specifiers.filter(
      (spec) => !spec.startsWith(".") && !spec.startsWith("/") && !/^[a-z][a-z0-9+.-]*:/i.test(spec),
    );
    assert.deepEqual(bare, [], `unresolved bare imports remain: ${bare.join(", ")}`);
  });

  it("inlines no token CSS — plugin-kit.css stays the styling dependency", () => {
    // A `--pl-color-*` custom-property definition would mean the bundle shipped its own
    // copy of the design tokens; consumers must keep linking plugin-kit.css instead.
    assert.ok(
      !bundleText.includes("--pl-color-"),
      "bundle inlines token CSS (found a --pl-color- definition); it must not carry styling",
    );
  });
});

describe("dist/ui.esm.js — mounts via its own inlined React", () => {
  it("renders Card, Badge and Button with the expected text and .pl-* classes", async () => {
    const c = await render(
      h(
        Card,
        null,
        h(Badge, { status: "success" }, "Ready"),
        h(Button, null, "Run"),
      ),
    );

    const card = c.querySelector(".pl-card");
    assert.ok(card, "Card renders a .pl-card element");

    const badge = c.querySelector(".pl-badge");
    assert.ok(badge, "Badge renders a .pl-badge element");
    assert.equal(badge.textContent, "Ready", "Badge renders its children as text");
    assert.equal(badge.classList.contains("pl-badge--success"), true, "the status modifier applies");

    const button = c.querySelector("button.pl-btn");
    assert.ok(button, "Button renders a button.pl-btn element");
    assert.equal(button.textContent, "Run", "Button renders its label");
  });

  it("fires a Button onClick on a real click — interactivity survives the bundle", async () => {
    let clicks = 0;
    const c = await render(h(Button, { onClick: () => (clicks += 1) }, "Go"));
    const button = c.querySelector("button.pl-btn");
    button.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    await drain();
    assert.equal(clicks, 1, "one click → one onClick");
  });
});
