// brand-video.test.mjs — protoLabs bookends v1 (#606 slice 3).
//
// Slice 3 is documentation: docs/reference/brand-video.md + the adjacent Storybook
// recipe gallery (Splash.stories.tsx > Bookends) + discoverability links. There is no
// new runtime behavior, so the "behavior" under test is that the DOC and the STORY
// stay bound to the REAL generated foundation (packages/design-system/dist/video.json,
// dist/video-frames.svg, package.json) — if the contract is ever regenerated with
// different routing / durations / easing / caption / reduced-motion values, these
// assertions fail until the doc + story are updated. Nothing here invents a value.
//
// Same esbuild → happy-dom → react-dom harness as foundations.stories.test.mjs: compile
// the .stories.tsx (packages external — same react instance as the test), render the
// Bookends story, and read its DOM text. The design package is consumed only by reading
// its generated files from disk, so the test needs no build step of its own.

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Paths to the real, generated foundation + the authored docs ────────────────
const designDir = resolve(__dirname, "../../../design-system");
const repoRoot = resolve(__dirname, "../../../..");
const read = (p) => readFileSync(p, "utf8");
const manifest = JSON.parse(read(resolve(designDir, "dist/video.json")));
const framesSvg = read(resolve(designDir, "dist/video-frames.svg"));
const designPkg = JSON.parse(read(resolve(designDir, "package.json")));
const doc = read(resolve(repoRoot, "docs/reference/brand-video.md"));
const visualId = read(resolve(repoRoot, "docs/reference/visual-identity.md"));
const refReadme = read(resolve(repoRoot, "docs/reference/README.md"));

// Normalize both "a → b" and "a->b" to a canonical "a->b" so arrow style never matters.
const arrows = (s) => s.replace(/\s*(?:→|->)\s*/g, "->");
const ceil4 = (p, q) => Math.ceil((4 * p) / q);

// ── DOM globals (must exist before react-dom/client + the story load) ───────────
const window = new Window({ url: "https://ds.test/" });
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
globalThis.HTMLElement = window.HTMLElement;
globalThis.Event = window.Event;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── Compile + render the Bookends story ────────────────────────────────────────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/splash.stories.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../Splash.stories.tsx")],
  bundle: true,
  packages: "external",
  format: "esm",
  jsx: "automatic",
  outfile,
});

const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Bookends, Brand, SelfDismiss, Boot } = await import(outfile);

let root;
let container;
let storyText;
let storyTextNorm;

before(async () => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => root.render(Bookends.render()));
  storyText = container.textContent;
  storyTextNorm = arrows(storyText);
});

after(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
});

// ── The generated foundation is what we think it is ────────────────────────────

describe("generated video contract (dist/video.json) — the single source", () => {
  it("names the profile, protocol, and schema ids", () => {
    assert.equal(manifest.profile, "protoLabs bookends v1");
    assert.equal(manifest.protocol, "protolabs.bookends");
    assert.equal(manifest.protocolVersion, 1);
    assert.equal(manifest.schema, "protolabs.video-contract");
    assert.equal(manifest.schemaVersion, 1);
  });

  it("ships the 600/300 durations", () => {
    assert.equal(manifest.durations.shotMs, 600);
    assert.equal(manifest.durations.bumperFadeMs, 300);
  });

  it("has edge-sweep as the sole signature, fade on exactly two boundaries", () => {
    assert.equal(manifest.routing.signatureTransition, "edge-sweep");
    assert.deepEqual(manifest.routing.transitionKinds, ["edge-sweep", "bumper-fade"]);
    assert.deepEqual(manifest.routing.bumperFadeBoundaries, ["splash->title", "bumper->endcard"]);
    assert.equal(manifest.routing.montageBeats, "edge-sweep");
    assert.equal(manifest.geometry.edgeSweep.signature, true);
    assert.equal(manifest.geometry.bumperFade.signature, false);
  });

  it("routes intro/outro exactly as the recipe describes", () => {
    assert.deepEqual(manifest.routing.segments, ["splash", "title", "content", "bumper", "endcard"]);
    assert.deepEqual(manifest.routing.intro, ["splash", "bumper-fade", "title", "edge-sweep", "content"]);
    assert.deepEqual(manifest.routing.outro, ["content", "edge-sweep", "bumper", "bumper-fade", "endcard"]);
  });

  it("holds the final caption ≥4 s (ceil(4·p/q)), before the sweep, no overlap", () => {
    assert.equal(manifest.routing.finalCaption.minReadableSeconds, 4);
    assert.equal(manifest.routing.finalCaption.minReadableFrames, "ceil(4*p/q)");
    assert.equal(manifest.routing.finalCaption.beforeOutgoingSweep, true);
    assert.equal(manifest.routing.finalCaption.noTransitionOverlap, true);
    // The frame counts the doc/story cite are the real arithmetic.
    assert.equal(ceil4(24, 1), 96);
    assert.equal(ceil4(30, 1), 120);
    assert.equal(ceil4(60, 1), 240);
  });

  it("reduces to a hard cut at ceil(N/2), interval retained", () => {
    assert.equal(manifest.reduced.cutIndex, "ceil(N/2)");
    assert.equal(manifest.reduced.retainsInterval, true);
    assert.equal(manifest.reduced.holds, true);
  });

  it("documents a bumper fade with no dark dip and a 32px edge band on a 2560×1440 canvas", () => {
    assert.equal(manifest.geometry.bumperFade.noDarkDip, true);
    assert.equal(manifest.geometry.edgeSweep.bandWidthPx, 32);
    assert.equal(manifest.geometry.canvas.width, 2560);
    assert.equal(manifest.geometry.canvas.height, 1440);
    assert.deepEqual(manifest.easing.referenceE, [0, 0.0625, 0.5, 0.9375, 1]);
    assert.deepEqual(manifest.geometry.edgeSweep.referenceX, [0, 160, 1280, 2400, 2560]);
  });

  it("claims no whole-image/AA pass in the fixtures", () => {
    assert.equal(manifest.quantization.raster.wholeImagePass, false);
  });
});

// ── The cited exports resolve to real generated foundation assets ──────────────

describe("published exports resolve to real foundation assets", () => {
  it("is the @protolabsai/design package at a real semver (never a version pinned by the doc/story)", () => {
    assert.equal(designPkg.name, "@protolabsai/design");
    // The version is a release artifact — the pending `@protolabsai/design: minor`
    // video changesets bump it on the next publish (0.13.0 → 0.14.0, …). Assert only
    // that it is a real semver, so this gate never fails just because the package was
    // released. The doc/story cite the package by NAME, not a pinned version (guarded
    // below), so nothing here can go stale against a release.
    assert.match(designPkg.version, /^\d+\.\d+\.\d+/, "a real semver, whatever release is current");
  });

  it("maps the three video exports to on-disk generated files", () => {
    const want = {
      "./video": "./src/video.js",
      "./video.json": "./dist/video.json",
      "./video/frames.svg": "./dist/video-frames.svg",
    };
    for (const [ex, target] of Object.entries(want)) {
      assert.equal(designPkg.exports[ex], target, `export ${ex} → ${target}`);
      // The target file exists (readFileSync throws if not).
      assert.ok(read(resolve(designDir, target)).length > 0, `${target} is non-empty`);
    }
  });

  it("the atlas is 30 font-free symbols with stable ids", () => {
    assert.equal(manifest.assets.symbolCount, 30);
    assert.equal(manifest.frames.length, 30);
    const symbolCount = (framesSvg.match(/<symbol /g) || []).length;
    assert.equal(symbolCount, 30);
    assert.doesNotMatch(framesSvg, /<text[\s>]/, "the atlas is font-independent (no <text>)");
    assert.match(framesSvg, /id="edge-dark-u000"/, "a stable symbol id is present");
  });
});

// ── The Storybook recipe gallery matches the generated contract ───────────────

describe("Storybook Splash > Bookends — bound to the real contract", () => {
  it("names the profile, protocol, schema, and the package by name (no pinned version)", () => {
    assert.match(storyText, /protoLabs bookends v1/);
    assert.match(storyText, /protolabs\.bookends/);
    assert.match(storyText, /protolabs\.video-contract/);
    assert.match(storyText, /@protolabsai\/design/);
    // Regression guard: the package version is a release artifact. The story must NOT
    // pin a concrete `@protolabsai/design@X.Y.Z` — a pinned version goes stale the next
    // time the package publishes (the pending video changesets bump it off 0.13.0).
    assert.doesNotMatch(storyText, /@protolabsai\/design@\d+\.\d+\.\d+/);
  });

  it("cites the three published export paths", () => {
    assert.ok(storyText.includes("@protolabsai/design/video"));
    assert.ok(storyText.includes("@protolabsai/design/video.json"));
    assert.ok(storyText.includes("@protolabsai/design/video/frames.svg"));
  });

  it("states the two motions, the 600/300 durations, and edge-sweep as signature", () => {
    assert.match(storyText, /Edge Sweep/);
    assert.match(storyText, /bumper fade/);
    assert.match(storyText, /edge-sweep/);
    assert.match(storyText, new RegExp(`${manifest.durations.shotMs}\\s*ms`));
    assert.match(storyText, new RegExp(`${manifest.durations.bumperFadeMs}\\s*ms`));
  });

  it("restricts the fade to exactly the two manifest boundaries", () => {
    for (const b of manifest.routing.bumperFadeBoundaries) {
      assert.ok(storyTextNorm.includes(b), `story names the fade boundary ${b}`);
    }
    // ...and lists every segment.
    for (const seg of manifest.routing.segments) {
      assert.ok(storyText.includes(seg), `story names segment ${seg}`);
    }
  });

  it("shows the final-caption hold as ceil(4·p/q) with the real frame counts", () => {
    assert.match(storyText, /ceil\(4/);
    assert.match(storyText, /4\s*s/);
    assert.ok(storyText.includes(String(ceil4(24, 1)))); // 96
    assert.ok(storyText.includes(String(ceil4(30, 1)))); // 120
    assert.ok(storyText.includes(String(ceil4(60, 1)))); // 240
  });

  it("shows the reduced-motion hard cut at ceil(N/2)", () => {
    assert.match(storyText, /ceil\(N\/2\)/);
    assert.match(storyText, /hard cut/);
  });

  it("carries the easing reference values and band/canvas geometry", () => {
    assert.ok(storyText.includes("0.0625"));
    assert.ok(storyText.includes("0.9375"));
    for (const x of manifest.geometry.edgeSweep.referenceX) assert.ok(storyText.includes(String(x)));
    assert.ok(storyText.includes(`${manifest.geometry.edgeSweep.bandWidthPx}px`));
    assert.ok(storyText.includes(String(manifest.geometry.canvas.width)));
    assert.ok(storyText.includes(String(manifest.geometry.canvas.height)));
  });

  it("documents controlled/static capture with no navigator.webdriver hack, no AA claim", () => {
    assert.match(storyText, /navigator\.webdriver/);
    assert.match(storyText, /no runtime video component/i);
    assert.match(storyText, /wholeImagePass/);
    assert.doesNotMatch(storyText, /passes AA|AA pass\b/i);
  });

  it("renders the recipe frames on the real Splash API (role=img bumper present)", () => {
    const splashes = container.querySelectorAll(".pl-splash");
    assert.ok(splashes.length >= 3, "three controlled Splash recipe frames render");
    // Non-autoplay: a static, controlled Splash stays mounted (no holdMs self-dismiss).
    assert.ok(container.querySelector('[role="img"][aria-label="protoLabs.studio"]'), "the bumper Splash is present");
    assert.ok([...container.querySelectorAll("button")].some((b) => /Star on GitHub/.test(b.textContent)));
  });

  it("leaves the existing Splash stories exported (behavior preserved)", () => {
    assert.equal(typeof Brand.render, "function");
    assert.equal(typeof SelfDismiss.render, "function");
    assert.equal(typeof Boot.render, "function");
  });
});

// ── The reference doc stays bound to the contract (and stays honest) ───────────

describe("docs/reference/brand-video.md — bound to the contract", () => {
  it("names the profile, protocol+schema ids, and the package by name — but pins no version", () => {
    assert.match(doc, /protoLabs bookends v1/);
    assert.match(doc, /protolabs\.bookends/);
    assert.match(doc, /protolabs\.video-contract/);
    assert.match(doc, /@protolabsai\/design/);
    // Regression guard: the doc separates the stable protocol/schema ids from the
    // package version and must NOT pin a concrete `@protolabsai/design@X.Y.Z` — that
    // version is a release artifact (the pending video changesets bump it off 0.13.0),
    // so a pinned string here would go stale on the next publish.
    assert.doesNotMatch(doc, /@protolabsai\/design@\d+\.\d+\.\d+/);
    assert.doesNotMatch(doc, /\b0\.13\.0\b/);
    // The stable protocol + schema versions ARE named (those don't change per release).
    assert.match(doc, /`protolabs\.bookends@1`/);
    assert.match(doc, /`protolabs\.video-contract@1`/);
  });

  it("cites the three published export paths", () => {
    assert.ok(doc.includes("@protolabsai/design/video"));
    assert.ok(doc.includes("@protolabsai/design/video.json"));
    assert.ok(doc.includes("@protolabsai/design/video/frames.svg"));
  });

  it("states 600/300, edge-sweep signature, and the two fade boundaries only", () => {
    assert.match(doc, /600\s*ms/);
    assert.match(doc, /300\s*ms/);
    assert.match(doc, /Edge Sweep/);
    assert.match(doc, /bumper fade/);
    const docNorm = arrows(doc);
    for (const b of manifest.routing.bumperFadeBoundaries) {
      assert.ok(docNorm.includes(b), `doc names the fade boundary ${b}`);
    }
  });

  it("documents the caption hold, reduced cuts, endpoint ownership, no dark dip", () => {
    assert.match(doc, /ceil\(4/);
    assert.ok(doc.includes("96") && doc.includes("120") && doc.includes("240"));
    assert.match(doc, /ceil\(N\/2\)/);
    assert.match(doc, /no dark dip/i);
    assert.match(doc, /endpoint ownership/i);
    assert.match(doc, /navigator\.webdriver/);
  });

  it("makes no AA/pixel-diff claim and no invented version", () => {
    assert.match(doc, /no AA pass/i);
    assert.match(doc, /wholeImagePass: false/);
    assert.doesNotMatch(doc, /passes AA|clears AA on|pixel-diff pass/i);
  });

  it("carries no removed BootSeam feature leftover (only the explicit exclusion)", () => {
    assert.doesNotMatch(doc, /bootseam|boot-seam/i);
    // boot-reveal / portal appear ONLY in the "what this contract is not" exclusion.
    assert.match(doc, /no reveal \/ seam \/ portal construct/i);
  });
});

// ── Discoverability links were added ──────────────────────────────────────────

describe("discoverability links", () => {
  it("visual-identity.md links the brand-video reference", () => {
    assert.match(visualId, /brand-video\.md/);
  });
  it("reference/README.md links the brand-video reference", () => {
    assert.match(refReadme, /brand-video\.md/);
  });
});
