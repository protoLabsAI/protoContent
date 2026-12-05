// Behavioural tests for Progress meter mode (packages/ui/src/data.tsx).
// Same harness as table-caption.test.mjs: esbuild bundles src/data.tsx (packages
// external → one shared React instance); renderToStaticMarkup renders it, and
// happy-dom parses the markup so aria-labelledby can be resolved like AT would.
//
// What these pin (acceptance r1–r5):
//  r1  role="meter" + aria-valuemin/max/now + consumer aria-valuetext; aria-labelledby
//      resolves to the visible caption
//  r2  a meter over its max clamps aria-valuenow to max and the fill to 100%
//  r3  marks render aria-hidden .pl-progress__mark ticks at value/max; the default value
//      text names each mark; a consumer valueText wins
//  r4  without role/valueText/marks the markup is exactly the pre-meter markup
//  r5  .pl-progress__mark is token-only; the Meters story renders both themes

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));

const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/progress-meter.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../data.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const { Progress } = await import(outfile);

const h = React.createElement;
const html = (props) => renderToStaticMarkup(h(Progress, props));
const dom = (props) => {
  const doc = new Window({ url: "https://ds.test/" }).document;
  doc.body.innerHTML = html(props);
  return doc;
};

const COST_TEXT = "$6.35 of $10.00 daily limit, past the notice limit of $5.00";

describe("r1 — meter role, values, value text and caption labelling", () => {
  it("renders role=meter with min/max/now/valuetext labelled by the caption", () => {
    const doc = dom({ role: "meter", value: 6.35, max: 10, label: "Cost", valueText: COST_TEXT });
    const track = doc.querySelector("[role='meter']");
    assert.ok(track, "a role=meter element renders");
    assert.equal(doc.querySelectorAll("[role='progressbar']").length, 0);
    assert.equal(track.getAttribute("aria-valuemin"), "0");
    assert.equal(track.getAttribute("aria-valuemax"), "10");
    assert.equal(track.getAttribute("aria-valuenow"), "6.35");
    assert.equal(track.getAttribute("aria-valuetext"), COST_TEXT);
    const id = track.getAttribute("aria-labelledby");
    assert.ok(id, "the track is aria-labelledby");
    const labelEl = doc.getElementById(id);
    assert.ok(labelEl, "aria-labelledby resolves to an element");
    assert.equal(labelEl.textContent, "Cost");
  });

  it("omits aria-labelledby when a meter has no label", () => {
    const doc = dom({ role: "meter", value: 3, max: 10 });
    assert.equal(doc.querySelector("[role='meter']").hasAttribute("aria-labelledby"), false);
  });

  it("ignores indeterminate for a meter", () => {
    const doc = dom({ role: "meter", value: 4, max: 10, indeterminate: true });
    const track = doc.querySelector("[role='meter']");
    assert.equal(track.getAttribute("aria-valuenow"), "4");
    const fill = doc.querySelector(".pl-progress__fill");
    assert.ok(!fill.className.includes("indeterminate"));
    assert.match(fill.getAttribute("style"), /width:\s*40%/);
  });

  it("defaults the value text to \"{value} of {max}\"", () => {
    const doc = dom({ role: "meter", value: 3, max: 10 });
    assert.equal(doc.querySelector("[role='meter']").getAttribute("aria-valuetext"), "3 of 10");
  });
});

describe("r2 — a meter over its max clamps", () => {
  it("clamps aria-valuenow to max and the fill to 100%", () => {
    const doc = dom({ role: "meter", value: 12, max: 10 });
    assert.equal(doc.querySelector("[role='meter']").getAttribute("aria-valuenow"), "10");
    assert.match(doc.querySelector(".pl-progress__fill").getAttribute("style"), /width:\s*100%/);
  });

  it("clamps a negative value to 0", () => {
    const doc = dom({ role: "meter", value: -2, max: 10 });
    assert.equal(doc.querySelector("[role='meter']").getAttribute("aria-valuenow"), "0");
  });
});

describe("r3 — threshold marks", () => {
  const marks = [{ value: 5, label: "notice limit" }];

  it("renders one aria-hidden mark at left 50% and names it in the default value text", () => {
    const doc = dom({ role: "meter", value: 6.35, max: 10, marks });
    const ticks = doc.querySelectorAll(".pl-progress__mark");
    assert.equal(ticks.length, 1);
    assert.equal(ticks[0].getAttribute("aria-hidden"), "true");
    assert.match(ticks[0].getAttribute("style"), /left:\s*50%/);
    assert.equal(ticks[0].parentElement.className, "pl-progress__track", "the mark sits inside the track");
    const text = doc.querySelector("[role='meter']").getAttribute("aria-valuetext");
    assert.ok(text.includes("notice limit"), text);
    assert.ok(text.includes("5"), text);
    assert.equal(text, "6.35 of 10, notice limit at 5");
  });

  it("lets a consumer valueText replace the default", () => {
    const doc = dom({ role: "meter", value: 6.35, max: 10, marks, valueText: COST_TEXT });
    assert.equal(doc.querySelector("[role='meter']").getAttribute("aria-valuetext"), COST_TEXT);
  });

  it("clamps mark positions to 0–100%", () => {
    const doc = dom({
      role: "meter",
      value: 1,
      max: 10,
      marks: [
        { value: 20, label: "over" },
        { value: -1, label: "under" },
      ],
    });
    const [a, b] = doc.querySelectorAll(".pl-progress__mark");
    assert.match(a.getAttribute("style"), /left:\s*100%/);
    assert.match(b.getAttribute("style"), /left:\s*0%/);
  });
});

describe("r4 — default Progress markup is unchanged", () => {
  it("renders exactly the pre-meter markup", () => {
    const out = html({ value: 72, label: "Indexing corpus", showValue: true });
    assert.equal(
      out,
      '<div class="pl-progress"><div class="pl-progress__caption"><span>Indexing corpus</span>' +
        '<span class="pl-progress__value">72%</span></div>' +
        '<div class="pl-progress__track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="72">' +
        '<div class="pl-progress__fill" style="width:72%"></div></div></div>',
    );
    assert.ok(!out.includes("aria-labelledby"));
    assert.ok(!out.includes("aria-valuetext"));
    assert.ok(!out.includes(" id="));
    assert.ok(!out.includes("pl-progress__mark"));
  });

  it("keeps an indeterminate progressbar without aria-valuenow or a width", () => {
    const out = html({ indeterminate: true, label: "Connecting…" });
    assert.ok(out.includes('role="progressbar"'));
    assert.ok(!out.includes("aria-valuenow"));
    assert.ok(out.includes("pl-progress__fill--indeterminate"));
    assert.ok(!out.includes("width:"));
  });
});

describe("r5 — CSS and story", () => {
  const css = readFileSync(resolve(__dirname, "../../../ui-css/styles/data.css"), "utf8").replace(
    /\/\*[\s\S]*?\*\//g,
    "",
  );

  it(".pl-progress__mark is an absolute 2px full-height tick coloured with tokens only", () => {
    const m = css.match(/\.pl-progress__mark\s*\{([^}]*)\}/);
    assert.ok(m, "the .pl-progress__mark rule ships");
    const body = m[1];
    assert.match(body, /position:\s*absolute/);
    assert.match(body, /width:\s*2px/);
    assert.match(body, /top:\s*0/);
    assert.match(body, /bottom:\s*0/);
    assert.match(body, /background:\s*var\(--pl-color-fg(-muted)?\)/);
    assert.doesNotMatch(body, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(/i, "no literal colours");
    for (const v of body.matchAll(/var\((--[\w-]+)/g)) assert.match(v[1], /^--pl-/);
  });

  it("Data.stories.tsx ships a Meters story in light and dark data-theme columns", () => {
    const src = readFileSync(resolve(__dirname, "../Data.stories.tsx"), "utf8");
    assert.match(src, /export const Meters: Story/);
    assert.match(src, /<MeterThemeColumn mode="light" \/>/);
    assert.match(src, /<MeterThemeColumn mode="dark" \/>/);
    assert.match(src, /role="meter"/);
    assert.ok(src.includes(COST_TEXT));
  });
});
