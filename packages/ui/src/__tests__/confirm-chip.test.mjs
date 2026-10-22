// Behavioural tests for ConfirmChip / ConfirmChipRejected (packages/ui/src/ai.tsx).
// Same harness as forms.test.mjs: compile the component with esbuild (packages
// external → one shared React instance), drive it with react-dom/client inside
// happy-dom under node --test. A `stdin` entry re-exports ONLY the confirm chip from
// ai.tsx so esbuild tree-shakes the Markdown/ToolCard re-exports (and streamdown's
// heavy engine) out of the bundle.
//
// What these pin — the acceptance criteria r1–r12:
//  r1  root is role=alertdialog, aria-modal=false, labelledby→title, describedby→content
//  r2  no autoFocus / portal / .focus() in the source, and the chip is not portaled
//  r3  trust box renders unchecked; onConfirm gets true ONLY when ticked (else false)
//  r4  changing proposalKey resets the trust box AND re-arms the latch
//  r5  one-shot latch: a second confirm/dismiss/Escape is ignored until the key changes
//  r6  Escape inside the chip dismisses once; Escape elsewhere does nothing
//  r7  DOM order is content → trust → Dismiss → Confirm
//  r8  tone="warning" adds .pl-confirm-chip--warning
//  r9  ConfirmChipRejected is role=status with the reason + a Dismiss that fires onDismiss
//  r10 .pl-confirm-chip* CSS is token-only (no literal colors)
//  r11 the Components/AI/ConfirmChip stories all ship
//  r12 this file is registered + the ConfirmChip minor is queued as a changeset
//      (pre-release) or already consumed into both CHANGELOGs (post-release)

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));
const srcDir = resolve(__dirname, "..");

// ── DOM globals (must exist before react-dom/client + the component load) ──────
const window = new Window({ url: "https://ds.test/" });
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
globalThis.HTMLElement = window.HTMLElement;
globalThis.Node = window.Node;
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile the chip (bundle only our own src; packages stay external) ─────────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/confirm-chip.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  stdin: {
    contents: `export { ConfirmChip, ConfirmChipRejected } from "./ai";`,
    resolveDir: srcDir,
    loader: "ts",
  },
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { ConfirmChip, ConfirmChipRejected } = await import(outfile);

const h = React.createElement;

// ── Harness ────────────────────────────────────────────────────────────────────
let mounts = [];

async function mount(ui) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));
  const rerender = async (next) => act(async () => root.render(next));
  mounts.push({ root });
  return { container, rerender };
}

async function click(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
}
async function press(el, key) {
  await act(async () => el.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true })));
}

const dialog = (c) => c.querySelector('[role="alertdialog"]');
const confirmBtn = (c) => c.querySelector(".pl-confirm-chip__confirm");
const dismissBtn = (c) => c.querySelector(".pl-confirm-chip__dismiss");
const trustInput = (c) => c.querySelector(".pl-confirm-chip__trust input");

beforeEach(() => {
  mounts = [];
});
afterEach(async () => {
  for (const { root } of mounts) await act(async () => root.unmount());
  document.body.innerHTML = "";
});

// Shared props builder
const base = (over = {}) => ({
  proposalKey: "p1",
  title: "Send to chat:",
  onConfirm: () => {},
  onDismiss: () => {},
  ...over,
});

// ── r1 ────────────────────────────────────────────────────────────────────────
describe("r1 — alertdialog semantics", () => {
  it("is role=alertdialog, aria-modal=false, with labelledby→title and describedby→content", async () => {
    const { container } = await mount(h(ConfirmChip, base(), "Post the summary to #finance."));
    const root = dialog(container);
    assert.ok(root, "a role=alertdialog element renders");
    assert.equal(root.getAttribute("aria-modal"), "false", "must be non-modal");

    const labelId = root.getAttribute("aria-labelledby");
    const descId = root.getAttribute("aria-describedby");
    assert.ok(labelId && descId, "both aria-labelledby and aria-describedby are set");

    const titleEl = document.getElementById(labelId);
    const contentEl = document.getElementById(descId);
    assert.ok(titleEl?.classList.contains("pl-confirm-chip__title"), "labelledby points at the title");
    assert.match(titleEl.textContent, /Send to chat:/);
    assert.equal(contentEl?.tagName.toLowerCase(), "q", "describedby points at the <q> content");
    assert.ok(contentEl.classList.contains("pl-confirm-chip__content"));
    assert.match(contentEl.textContent, /Post the summary to #finance\./);
  });
});

// ── r2 ────────────────────────────────────────────────────────────────────────
describe("r2 — never steals focus, never portals", () => {
  it("the source has no autoFocus, no .focus() call, and no portal", () => {
    // Scan CODE only — strip block (incl. JSDoc) + line comments so the doc prose
    // that merely describes these guarantees doesn't trip the assertion.
    const code = readFileSync(resolve(srcDir, "ai.tsx"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/([^:]|^)\/\/[^\n]*/g, "$1");
    assert.doesNotMatch(code, /autoFocus|autofocus/, "no autoFocus anywhere in the ai module");
    assert.doesNotMatch(code, /\.focus\s*\(/, "nothing calls .focus()");
    assert.doesNotMatch(code, /createPortal|ReactDOM\.createPortal/, "no portal");
  });

  it("renders in place (not portaled out of its container)", async () => {
    const { container } = await mount(h(ConfirmChip, base(), "In-place."));
    assert.ok(container.contains(dialog(container)), "the chip is a descendant of its own container");
    assert.equal(document.body.children.length, 1, "nothing escaped to a portal on body");
    assert.equal(document.body.querySelectorAll("[autofocus]").length, 0, "no autofocus attribute in the DOM");
  });
});

// ── r3 ────────────────────────────────────────────────────────────────────────
describe("r3 — trust checkbox", () => {
  it("renders unchecked when trustLabel is set", async () => {
    const { container } = await mount(h(ConfirmChip, base({ trustLabel: "Always allow from this artifact" }), "x"));
    const box = trustInput(container);
    assert.ok(box, "a checkbox renders when trustLabel is set");
    assert.equal(box.checked, false, "it starts unchecked");
  });

  it("omits the checkbox when trustLabel is absent, and onConfirm receives false", async () => {
    let got = "unset";
    const { container } = await mount(h(ConfirmChip, base({ onConfirm: (a) => (got = a) }), "x"));
    assert.equal(trustInput(container), null, "no checkbox without trustLabel");
    await click(confirmBtn(container));
    assert.equal(got, false, "onConfirm(false) when there is no trust box");
  });

  it("onConfirm receives true only after the box is ticked", async () => {
    let got = "unset";
    const { container } = await mount(
      h(ConfirmChip, base({ trustLabel: "Always allow from this artifact", onConfirm: (a) => (got = a) }), "x"),
    );
    await click(trustInput(container));
    assert.equal(trustInput(container).checked, true, "clicking ticks the box");
    await click(confirmBtn(container));
    assert.equal(got, true, "onConfirm(true) once ticked for this proposal");
  });
});

// ── r4 ────────────────────────────────────────────────────────────────────────
describe("r4 — proposalKey resets trust + re-arms the latch", () => {
  it("a new proposalKey unticks the box (no consumer-supplied React key)", async () => {
    const props = base({ trustLabel: "Always allow from this artifact" });
    const { container, rerender } = await mount(h(ConfirmChip, props, "first"));
    await click(trustInput(container));
    assert.equal(trustInput(container).checked, true, "ticked for proposal #1");

    await rerender(h(ConfirmChip, { ...props, proposalKey: "p2" }, "second"));
    assert.equal(trustInput(container).checked, false, "a new proposalKey resets the box to unchecked");
  });

  it("a new proposalKey re-arms a latched chip", async () => {
    let dismisses = 0;
    const props = base({ onDismiss: () => (dismisses += 1) });
    const { container, rerender } = await mount(h(ConfirmChip, props, "first"));
    await click(dismissBtn(container)); // latches
    await click(dismissBtn(container)); // ignored
    assert.equal(dismisses, 1, "latched after the first dismiss");

    await rerender(h(ConfirmChip, { ...props, proposalKey: "p2" }, "second"));
    await click(dismissBtn(container));
    assert.equal(dismisses, 2, "re-armed by the new proposalKey");
  });
});

// ── r5 ────────────────────────────────────────────────────────────────────────
describe("r5 — one-shot latch", () => {
  it("ignores a second confirm, and a dismiss/Escape after a confirm", async () => {
    let confirms = 0;
    let dismisses = 0;
    const { container } = await mount(
      h(ConfirmChip, base({ onConfirm: () => (confirms += 1), onDismiss: () => (dismisses += 1) }), "x"),
    );
    await click(confirmBtn(container));
    await click(confirmBtn(container));
    await click(dismissBtn(container));
    await press(confirmBtn(container), "Escape");
    assert.equal(confirms, 1, "confirm fires exactly once");
    assert.equal(dismisses, 0, "dismiss/Escape are dead once confirmed");
  });

  it("disables both buttons once latched", async () => {
    const { container } = await mount(h(ConfirmChip, base(), "x"));
    await click(confirmBtn(container));
    assert.equal(confirmBtn(container).disabled, true, "Confirm is disabled after latching");
    assert.equal(dismissBtn(container).disabled, true, "Dismiss is disabled after latching");
  });
});

// ── r6 ────────────────────────────────────────────────────────────────────────
describe("r6 — Escape", () => {
  it("dismisses once when Escape is pressed with focus inside the chip", async () => {
    let dismisses = 0;
    const { container } = await mount(h(ConfirmChip, base({ onDismiss: () => (dismisses += 1) }), "x"));
    await press(confirmBtn(container), "Escape");
    assert.equal(dismisses, 1, "Escape inside the chip dismisses");
  });

  it("does nothing when Escape is pressed outside the chip", async () => {
    let dismisses = 0;
    await mount(h(ConfirmChip, base({ onDismiss: () => (dismisses += 1) }), "x"));
    await press(document.body, "Escape"); // outside the chip's subtree
    assert.equal(dismisses, 0, "no document/window listener — Escape elsewhere is inert");
  });
});

// ── r7 ────────────────────────────────────────────────────────────────────────
describe("r7 — DOM order", () => {
  it("is content → trust → Dismiss → Confirm", async () => {
    const { container } = await mount(
      h(ConfirmChip, base({ trustLabel: "Always allow from this artifact" }), "x"),
    );
    const order = [...container.querySelectorAll(
      ".pl-confirm-chip__content, .pl-confirm-chip__trust, .pl-confirm-chip__dismiss, .pl-confirm-chip__confirm",
    )].map((el) =>
      el.classList.contains("pl-confirm-chip__content")
        ? "content"
        : el.classList.contains("pl-confirm-chip__trust")
          ? "trust"
          : el.classList.contains("pl-confirm-chip__dismiss")
            ? "dismiss"
            : "confirm",
    );
    assert.deepEqual(order, ["content", "trust", "dismiss", "confirm"]);
  });
});

// ── r8 ────────────────────────────────────────────────────────────────────────
describe("r8 — warning tone", () => {
  it("adds the --warning modifier only for tone=warning", async () => {
    const warn = await mount(h(ConfirmChip, base({ tone: "warning" }), "x"));
    assert.ok(dialog(warn.container).classList.contains("pl-confirm-chip--warning"));
    const neutral = await mount(h(ConfirmChip, base(), "x"));
    assert.equal(dialog(neutral.container).classList.contains("pl-confirm-chip--warning"), false);
  });
});

// ── r9 ────────────────────────────────────────────────────────────────────────
describe("r9 — ConfirmChipRejected", () => {
  it("is role=status with the reason and a working Dismiss", async () => {
    let dismisses = 0;
    const { container } = await mount(
      h(ConfirmChipRejected, { onDismiss: () => (dismisses += 1) }, "The agent is busy."),
    );
    const root = container.querySelector(".pl-confirm-chip--rejected");
    assert.equal(root.getAttribute("role"), "status");
    assert.match(root.textContent, /The agent is busy\./);
    await click(dismissBtn(container));
    assert.equal(dismisses, 1, "its Dismiss button calls onDismiss");
  });
});

// ── r10 ───────────────────────────────────────────────────────────────────────
describe("r10 — token-only CSS", () => {
  const css = readFileSync(resolve(srcDir, "../../ui-css/styles/ai.css"), "utf8");
  // The confirm-chip section runs from its banner comment to the end of the file.
  const section = css.slice(css.indexOf("/* ── ConfirmChip"));

  it("has a confirm-chip CSS section", () => {
    assert.ok(section.length > 0 && section.includes(".pl-confirm-chip"), "confirm-chip rules exist");
  });

  it("uses no literal colors — only var(--pl-*) tokens", () => {
    assert.doesNotMatch(section, /#[0-9a-fA-F]{3,8}\b/, "no hex colors");
    assert.doesNotMatch(section, /\brgba?\(/, "no rgb()/rgba() literals");
    assert.doesNotMatch(section, /\b(?:hsla?|oklch|oklab)\(/, "no hsl/oklch/oklab literals");
  });

  it("references the expected design tokens", () => {
    for (const tok of [
      "--pl-color-bg-raised",
      "--pl-color-border",
      "--pl-radius",
      "--pl-font-size-sm",
      "--pl-color-fg",
      "--pl-color-fg-muted",
      "--pl-color-status-warning",
    ]) {
      assert.ok(section.includes(`var(${tok}`), `uses ${tok}`);
    }
  });
});

// ── r10b ──────────────────────────────────────────────────────────────────────
describe("r10b — the proposal scrolls in whole lines and says so", () => {
  const css = readFileSync(resolve(srcDir, "../../ui-css/styles/ai.css"), "utf8");
  const rule = css.slice(css.indexOf(".pl-confirm-chip__content {"), css.indexOf("}", css.indexOf(".pl-confirm-chip__content {")));

  it("bounds the height in whole lines (a cut row read as clipped text on overlay scrollbars)", () => {
    const lh = rule.match(/line-height:\s*([\d.]+)/);
    const mh = rule.match(/max-height:\s*calc\(([\d.]+)em \* (\d+)\)/);
    assert.ok(lh && mh, "line-height and a calc(<lh>em * N) max-height");
    assert.equal(mh[1], lh[1], "max-height is a whole number of line-heights");
  });

  it("shows scroll shadows only while there is more to scroll (local covers over scroll shades)", () => {
    assert.equal((rule.match(/no-repeat local/g) || []).length, 2, "two local covers");
    assert.equal((rule.match(/no-repeat scroll/g) || []).length, 2, "two scroll shades");
    assert.match(rule, /overflow:\s*auto/, "still scrolls, never clips");
  });
});

// ── r11 ───────────────────────────────────────────────────────────────────────
describe("r11 — stories", () => {
  const stories = readFileSync(resolve(srcDir, "ConfirmChip.stories.tsx"), "utf8");
  it("is titled Components/AI/ConfirmChip and ships every required story", () => {
    assert.match(stories, /title:\s*"Components\/AI\/ConfirmChip"/);
    for (const name of [
      "Default",
      "WithTrust",
      "Warning",
      "LongProposal",
      "Rejected",
      "NewProposalResetsTrust",
      "InComposerContext",
      "DarkAndLight",
    ]) {
      assert.match(stories, new RegExp(`export const ${name}\\b`), `exports ${name}`);
    }
  });
});

// ── r12 ───────────────────────────────────────────────────────────────────────
describe("r12 — registration + changeset", () => {
  it("is registered in the ui package test script", () => {
    const pkg = readFileSync(resolve(srcDir, "../package.json"), "utf8");
    assert.match(pkg, /__tests__\/confirm-chip\.test\.mjs/, "the test script runs this file");
  });

  it("ships a changeset with a minor bump for both packages (or has released one)", () => {
    const changesetPath = resolve(srcDir, "../../../.changeset/confirm-chip.md");
    const uiChangelog = resolve(srcDir, "../CHANGELOG.md");
    const cssChangelog = resolve(srcDir, "../../ui-css/CHANGELOG.md");

    if (existsSync(changesetPath)) {
      // Pre-release: the changeset is still queued — assert it bumps both minor.
      const cs = readFileSync(changesetPath, "utf8");
      assert.match(cs, /"@protolabsai\/ui":\s*minor/, "@protolabsai/ui minor");
      assert.match(cs, /"@protolabsai\/ui-css":\s*minor/, "@protolabsai/ui-css minor");
      return;
    }

    // Post-release: on a "chore: release packages" PR (and on main afterwards) the
    // changesets action consumes .changeset/confirm-chip.md into CHANGELOG entries +
    // version bumps, so the file is gone. Assert the change shipped instead: each
    // CHANGELOG must carry a `## <version>` block holding both "### Minor Changes"
    // and "ConfirmChip" before the next `## ` heading.
    const releasedMinorConfirmChip = (changelogPath) =>
      readFileSync(changelogPath, "utf8")
        .split(/\n(?=## )/)
        .some((block) => block.includes("### Minor Changes") && block.includes("ConfirmChip"));

    assert.ok(
      releasedMinorConfirmChip(uiChangelog) && releasedMinorConfirmChip(cssChangelog),
      `ConfirmChip is neither queued nor released as a minor change: no changeset at ${changesetPath}, ` +
        `and no "### Minor Changes" block mentioning ConfirmChip in ${uiChangelog} or ${cssChangelog}`,
    );
  });
});
