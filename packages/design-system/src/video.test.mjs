/**
 * video.test.mjs — protoLabs bookends v1 (#606 slice 2).
 *
 * Exercises the ACTUAL behavior of the pure, renderer-independent video contract
 * (src/video.js) and the GENERATED machine fixtures it feeds (dist/video.json,
 * dist/video-frames.svg). Four things are kept honest here:
 *   • the easing is REUSED from video-motion.js, never re-derived;
 *   • edge-sweep + bumper-fade geometry is exact (reference X / E, half-open
 *     pixel-center membership, stationary shots, the opaque band, no dark dip);
 *   • quantization/reduced-motion follow the N = max(1, floor(Dms·p/1000q+.5))
 *     rule with u = k/N and the ceil(N/2) hard cut;
 *   • the manifest and the SVG atlas are a DETERMINISTIC rebuild of the module —
 *     they can't drift from the arithmetic, and they carry no forbidden motion.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  videoEase,
  videoEaseLinearStops,
  VIDEO_MOTION_MS,
  CONTRACT,
  CANVAS,
  BAND_DIVISOR,
  REFERENCE_U,
  FRAME_RATES,
  PROFILE,
  COLOR_ROLES,
  frameCount,
  frameProgress,
  reducedCutIndex,
  reducedFrames,
  finalCaptionMinFrames,
  edgeSweepX,
  edgeSweepFrame,
  pixelCenterInClip,
  pixelCenterInBand,
  fadeWeight,
  fadeDissolve,
  isAllowedTransition,
  assertRate,
  assertRaster,
  referenceFrames,
  frameId,
  buildVideoManifest,
  buildFramesSvg,
} from "./video.js";
// The one true easing, imported straight from its source to prove identity.
import { videoEase as sourceEase } from "./video-motion.js";

const manifest = JSON.parse(readFileSync(new URL("../dist/video.json", import.meta.url), "utf8"));
const framesSvg = readFileSync(new URL("../dist/video-frames.svg", import.meta.url), "utf8");

const W = CANVAS.width; // 2560
const H = CANVAS.height; // 1440

// ── Reuse, not re-derivation ────────────────────────────────────────────────

describe("easing is reused from video-motion.js, never duplicated", () => {
  it("re-exports the very same videoEase function (identity, not a copy)", () => {
    assert.equal(videoEase, sourceEase);
  });

  it("exposes the fixed, frozen 600/300 durations from the single source", () => {
    assert.equal(VIDEO_MOTION_MS.shot, 600);
    assert.equal(VIDEO_MOTION_MS.bumperFade, 300);
    assert.ok(Object.isFrozen(VIDEO_MOTION_MS));
  });

  it("the manifest easing css is the exact linear() from video-motion (not a second curve)", () => {
    assert.equal(manifest.easing.css, videoEaseLinearStops());
    assert.equal(manifest.easing.samples, 65);
  });
});

// ── Edge sweep geometry ─────────────────────────────────────────────────────

describe("edge sweep — stationary shots, exact X = W·E(u)", () => {
  it("hits the exact reference X at u = 0 / .25 / .5 / .75 / 1", () => {
    const expected = [0, 160, 1280, 2400, 2560];
    REFERENCE_U.forEach((u, i) => assert.equal(edgeSweepX(u), expected[i]));
  });

  it("B's reveal clip is always [0, W·E) × [0, H) — anchored at x=0 (A/B never translate)", () => {
    for (let i = 0; i <= 100; i++) {
      const u = i / 100;
      const { bClip, x } = edgeSweepFrame(u);
      assert.equal(bClip.x0, 0, `clip left edge moved at u=${u}`);
      assert.equal(bClip.y0, 0);
      assert.equal(bClip.y1, H);
      assert.equal(bClip.x1, x);
      assert.ok(x >= 0 && x <= W);
    }
  });

  it("the opaque band is [max(0, W·E − W/80), W·E), width W/80 = 32px, ONLY for 0<u<1", () => {
    assert.equal(W / BAND_DIVISOR, 32);
    assert.equal(edgeSweepFrame(0).band, null); // endpoint — no band
    assert.equal(edgeSweepFrame(1).band, null); // endpoint — no band
    for (const u of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      const { band, x } = edgeSweepFrame(u);
      assert.ok(band, `band missing at u=${u}`);
      assert.equal(band.x1, x);
      assert.equal(band.x0, Math.max(0, x - 32));
      assert.ok(band.x1 - band.x0 <= 32 + 1e-9);
    }
  });

  it("endpoints are A-only (u=0) and B-only (u=1); interior is a transition", () => {
    assert.equal(edgeSweepFrame(0).phase, "A-only");
    assert.equal(edgeSweepFrame(0).x, 0);
    assert.equal(edgeSweepFrame(1).phase, "B-only");
    assert.equal(edgeSweepFrame(1).x, W);
    assert.equal(edgeSweepFrame(0.5).phase, "transition");
  });

  it("half-open pixel-center membership for the clip: px+0.5 < W·E", () => {
    const x = edgeSweepX(0.5); // 1280 → boundary column is 1280
    assert.equal(pixelCenterInClip(1279, x), true); // center 1279.5 < 1280
    assert.equal(pixelCenterInClip(1280, x), false); // center 1280.5 ≥ 1280 (half-open)
    assert.equal(pixelCenterInClip(0, x), true);
  });

  it("half-open pixel-center membership for the band: [x−32, x)", () => {
    const x = 1280;
    assert.equal(pixelCenterInBand(1248, x, 32), true); // center 1248.5 in [1248,1280)
    assert.equal(pixelCenterInBand(1247, x, 32), false); // center 1247.5 < 1248
    assert.equal(pixelCenterInBand(1279, x, 32), true); // center 1279.5 < 1280
    assert.equal(pixelCenterInBand(1280, x, 32), false); // center 1280.5 ≥ 1280
  });

  it("rejects non-finite progress and non-positive width", () => {
    for (const bad of [NaN, Infinity, "0.5", null, undefined]) {
      assert.throws(() => edgeSweepX(bad), TypeError, `expected ${String(bad)} to throw`);
    }
    assert.throws(() => edgeSweepX(0.5, 0), RangeError);
    assert.throws(() => edgeSweepFrame(0.5, 0, H), RangeError);
    assert.throws(() => edgeSweepFrame(0.5, W, -1), RangeError);
  });
});

// ── Bumper fade geometry ────────────────────────────────────────────────────

describe("bumper fade — opaque-shot dissolve C = (1−E)·A + E·B, no dark dip", () => {
  it("fade weight is E(u): 0 / .0625 / .5 / .9375 / 1 at the reference points", () => {
    const expected = [0, 0.0625, 0.5, 0.9375, 1];
    REFERENCE_U.forEach((u, i) => assert.equal(fadeWeight(u), expected[i]));
  });

  it("C stays strictly between the two opaque shots — never dips below either", () => {
    const a = 0.2;
    const b = 0.9; // both shots bright: a straight convex blend can't darken past min(a,b)
    let prev = a;
    for (let i = 1; i < 1000; i++) {
      const c = fadeDissolve(i / 1000, a, b);
      assert.ok(c >= Math.min(a, b) - 1e-12 && c <= Math.max(a, b) + 1e-12, `dip at ${i}: ${c}`);
      assert.ok(c >= prev, `not monotone at ${i}`); // b>a ⇒ monotone up, no mid dark dip
      prev = c;
    }
    assert.equal(fadeDissolve(0, a, b), a);
    assert.equal(fadeDissolve(1, a, b), b);
  });

  it("the dissolve is exactly (1−E)·A + E·B at the midpoint", () => {
    assert.equal(fadeDissolve(0.5, 0, 1), 0.5); // E(.5)=.5
    assert.equal(fadeDissolve(0.25, 0, 1), 0.0625); // E(.25)=.0625
  });
});

// ── Quantization: N, progress, reduced ──────────────────────────────────────

describe("frame count — N = max(1, floor(Dms·p/(1000·q) + 0.5))", () => {
  it("sweep (600ms) → 14 / 18 / 36 at 24 / 30 / 60", () => {
    assert.equal(frameCount(600, FRAME_RATES["24"]), 14);
    assert.equal(frameCount(600, FRAME_RATES["30"]), 18);
    assert.equal(frameCount(600, FRAME_RATES["60"]), 36);
  });

  it("fade (300ms) → 7 / 9 / 18 at 24 / 30 / 60", () => {
    assert.equal(frameCount(300, FRAME_RATES["24"]), 7);
    assert.equal(frameCount(300, FRAME_RATES["30"]), 9);
    assert.equal(frameCount(300, FRAME_RATES["60"]), 18);
  });

  it("fractional broadcast rates (1001-base) land on the same counts", () => {
    assert.equal(frameCount(600, FRAME_RATES["23.976"]), 14);
    assert.equal(frameCount(600, FRAME_RATES["29.97"]), 18);
    assert.equal(frameCount(600, FRAME_RATES["59.94"]), 36);
    assert.equal(frameCount(300, FRAME_RATES["23.976"]), 7);
    assert.equal(frameCount(300, FRAME_RATES["29.97"]), 9);
    assert.equal(frameCount(300, FRAME_RATES["59.94"]), 18);
  });

  it("never drops below one frame", () => {
    assert.equal(frameCount(1, FRAME_RATES["24"]), 1); // 0.024 → rounds to 0 → clamped to 1
  });

  it("validates duration and rate, rejecting garbage", () => {
    assert.throws(() => frameCount(0, FRAME_RATES["24"]), RangeError);
    assert.throws(() => frameCount(-600, FRAME_RATES["24"]), RangeError);
    assert.throws(() => frameCount(NaN, FRAME_RATES["24"]), RangeError);
    assert.throws(() => frameCount(600, { p: 24, q: 0 }), RangeError);
    assert.throws(() => frameCount(600, { p: 23.976, q: 1 }), RangeError);
    assert.throws(() => assertRate({ p: -1, q: 1 }), RangeError);
    assert.throws(() => assertRaster(2560.5, 1440), RangeError);
    assert.throws(() => assertRaster(0, 1440), RangeError);
    assert.doesNotThrow(() => assertRaster(2560, 1440));
  });
});

describe("frame progress — u = k/N, no duplicated endpoint", () => {
  it("emits k=0..N-1 at u=k/N; starts at 0, never reaches 1 (B owns u=1)", () => {
    const us = frameProgress(14);
    assert.equal(us.length, 14);
    assert.equal(us[0], 0);
    assert.equal(us[13], 13 / 14);
    assert.ok(us[13] < 1, "u=1 must not be emitted — the next segment owns it");
  });

  it("N=1 emits a single A frame at u=0", () => {
    assert.deepEqual(frameProgress(1), [0]);
    assert.equal(edgeSweepFrame(frameProgress(1)[0]).phase, "A-only");
  });

  it("rejects a non-positive / non-integer count", () => {
    for (const bad of [0, -3, 2.5, NaN]) assert.throws(() => frameProgress(bad), RangeError);
  });
});

describe("reduced motion — hard cut at ceil(N/2), interval retained", () => {
  it("cuts at ceil(N/2): A holds before, B holds after; A gets the extra frame for odd N", () => {
    assert.equal(reducedCutIndex(14), 7);
    assert.equal(reducedCutIndex(18), 9);
    assert.equal(reducedCutIndex(7), 4); // odd — A gets 4, B gets 3
    const f7 = reducedFrames(7);
    assert.equal(f7.length, 7); // interval retained (holds, not animation)
    assert.equal(f7.filter((s) => s === "A").length, 4);
    assert.equal(f7.filter((s) => s === "B").length, 3);
    assert.deepEqual(f7, ["A", "A", "A", "A", "B", "B", "B"]);
  });

  it("every frame is a pure A or B hold — no alpha, no spatial animation", () => {
    for (const n of [1, 2, 7, 14, 18, 36]) {
      const f = reducedFrames(n);
      assert.equal(f.length, n);
      assert.ok(f.every((s) => s === "A" || s === "B"));
    }
  });

  it("N=1 → the lone frame is A (B owns the next segment)", () => {
    assert.deepEqual(reducedFrames(1), ["A"]);
  });
});

describe("final caption readable budget — ceil(4·p/q) frames before the outgoing sweep", () => {
  it("is 96 / 120 / 240 full seconds-of-caption at 24 / 30 / 60", () => {
    assert.equal(finalCaptionMinFrames(FRAME_RATES["24"]), 96);
    assert.equal(finalCaptionMinFrames(FRAME_RATES["30"]), 120);
    assert.equal(finalCaptionMinFrames(FRAME_RATES["60"]), 240);
  });

  it("rounds UP on fractional rates (never short-changes readability)", () => {
    assert.equal(finalCaptionMinFrames(FRAME_RATES["23.976"]), 96); // ceil(4·24000/1001)=ceil(95.9)
    assert.equal(finalCaptionMinFrames(FRAME_RATES["29.97"]), 120);
  });
});

// ── The named profile / routing ─────────────────────────────────────────────

describe("profile 'protoLabs bookends v1' — one signature motion, restricted fade", () => {
  it("identifies as protolabs.bookends / version 1", () => {
    assert.equal(PROFILE.name, "protoLabs bookends v1");
    assert.equal(PROFILE.protocol, "protolabs.bookends");
    assert.equal(PROFILE.version, 1);
    assert.equal(CONTRACT.profile, "protoLabs bookends v1");
  });

  it("has exactly ONE signature transition: edge-sweep", () => {
    assert.equal(PROFILE.signatureTransition, "edge-sweep");
    assert.deepEqual([...PROFILE.transitionKinds], ["edge-sweep", "bumper-fade"]);
    assert.equal(PROFILE.montageBeats, "edge-sweep"); // montage beats use the sweep
  });

  it("permits the bumper fade ONLY on splash→title and bumper→endcard", () => {
    assert.deepEqual([...PROFILE.bumperFadeBoundaries], ["splash->title", "bumper->endcard"]);
    assert.equal(isAllowedTransition("splash", "title", "bumper-fade"), true);
    assert.equal(isAllowedTransition("bumper", "endcard", "bumper-fade"), true);
    assert.equal(isAllowedTransition("title", "content", "bumper-fade"), false);
    assert.equal(isAllowedTransition("content", "bumper", "bumper-fade"), false);
    // the signature sweep is legal anywhere (any cut / montage beat)
    assert.equal(isAllowedTransition("title", "content", "edge-sweep"), true);
    assert.equal(isAllowedTransition("content", "bumper", "edge-sweep"), true);
    assert.equal(isAllowedTransition("x", "y", "nope"), false);
  });

  it("routes intro splash→fade→title→sweep→content and outro content→sweep→bumper→fade→endcard", () => {
    assert.deepEqual([...PROFILE.intro], ["splash", "bumper-fade", "title", "edge-sweep", "content"]);
    assert.deepEqual([...PROFILE.outro], ["content", "edge-sweep", "bumper", "bumper-fade", "endcard"]);
  });

  it("the four transitions carry the frozen 600ms sweep / 300ms fade durations", () => {
    const byKind = Object.fromEntries(PROFILE.transitions.map((t) => [`${t.from}->${t.to}`, t]));
    assert.equal(byKind["splash->title"].kind, "bumper-fade");
    assert.equal(byKind["splash->title"].durationMs, 300);
    assert.equal(byKind["title->content"].kind, "edge-sweep");
    assert.equal(byKind["title->content"].durationMs, 600);
    assert.equal(byKind["content->bumper"].kind, "edge-sweep");
    assert.equal(byKind["content->bumper"].durationMs, 600);
    assert.equal(byKind["bumper->endcard"].kind, "bumper-fade");
    assert.equal(byKind["bumper->endcard"].durationMs, 300);
    // exactly two fades, and they are the two permitted boundaries
    const fades = PROFILE.transitions.filter((t) => t.kind === "bumper-fade");
    assert.equal(fades.length, 2);
  });

  it("the final caption must stay fully readable ≥4s before the outgoing sweep (no overlap)", () => {
    assert.equal(PROFILE.finalCaption.minReadableSeconds, 4);
    assert.equal(PROFILE.finalCaption.beforeOutgoingSweep, true);
    assert.equal(PROFILE.finalCaption.noTransitionOverlap, true);
  });
});

// ── Color roles, resolved once from the token snapshots ─────────────────────

describe("color roles — resolved from tokens, with a synthetic non-purple fixture", () => {
  it("dark/light come straight from the design tokens", () => {
    assert.equal(COLOR_ROLES.dark.bg, "#0a0a0c");
    assert.equal(COLOR_ROLES.dark.accent, "#9b87f2");
    assert.equal(COLOR_ROLES.light.bg, "#f6f7f9");
    assert.equal(COLOR_ROLES.light.accent, "#6164ef");
  });

  it("the test fixture is clearly synthetic and never purple (no brand lavender/indigo)", () => {
    const vals = Object.values(COLOR_ROLES.test).map((v) => v.toLowerCase());
    for (const brand of ["#9b87f2", "#6164ef", "#6366f1", "#818cf8", "#4f46e5", "#5b3fc9", "#b8a6f5"]) {
      assert.ok(!vals.includes(brand), `test fixture leaked brand color ${brand}`);
    }
    assert.equal(COLOR_ROLES.test.accent, "#ff7a1a"); // orange — unmistakably synthetic
  });
});

// ── The machine manifest ────────────────────────────────────────────────────

describe("dist/video.json — the machine-readable contract", () => {
  it("carries schema / protocol / profile / version", () => {
    assert.equal(manifest.schema, "protolabs.video-contract");
    assert.equal(manifest.schemaVersion, 1);
    assert.equal(manifest.protocol, "protolabs.bookends");
    assert.equal(manifest.protocolVersion, 1);
    assert.equal(manifest.profile, "protoLabs bookends v1");
  });

  it("pins the exact reference table: edge X 0/160/1280/2400/2560 and fade E 0/.0625/.5/.9375/1", () => {
    assert.deepEqual(manifest.easing.referenceU, [0, 0.25, 0.5, 0.75, 1]);
    assert.deepEqual(manifest.easing.referenceE, [0, 0.0625, 0.5, 0.9375, 1]);
    assert.deepEqual(manifest.geometry.edgeSweep.referenceX, [0, 160, 1280, 2400, 2560]);
    assert.deepEqual(manifest.geometry.bumperFade.referenceE, [0, 0.0625, 0.5, 0.9375, 1]);
    // internal consistency: X[i] == W·E(u[i]), E[i] == videoEase(u[i])
    manifest.easing.referenceU.forEach((u, i) => {
      assert.equal(manifest.easing.referenceE[i], videoEase(u));
      assert.equal(manifest.geometry.edgeSweep.referenceX[i], W * videoEase(u));
    });
  });

  it("declares the edge geometry: signature, stationary shots, clip, opaque band", () => {
    const e = manifest.geometry.edgeSweep;
    assert.equal(e.signature, true);
    assert.deepEqual(e.stationary, ["A", "B"]);
    assert.equal(e.bClip, "[0, W*E) × [0, H)");
    assert.equal(e.opaqueBand, "[max(0, W*E - W/80), W*E)");
    assert.equal(e.bandWidthPx, 32);
    assert.equal(e.openIntervalOnly, true);
    assert.deepEqual(e.endpoints, { "0": "A-only", "1": "B-only" });
  });

  it("declares the fade as the NON-signature opaque dissolve with no dark dip", () => {
    const f = manifest.geometry.bumperFade;
    assert.equal(f.signature, false);
    assert.equal(f.dissolve, "C = (1-E)*A + E*B");
    assert.equal(f.opaqueShots, true);
    assert.equal(f.noDarkDip, true);
  });

  it("pins the quantization formula, reduced-motion rule, and the raster convention", () => {
    assert.match(manifest.quantization.frameCount, /max\(1, floor\(Dms\*p\/\(1000q\) \+ 0\.5\)\)/);
    assert.equal(manifest.quantization.progress, "u = k/N for k in 0..N-1");
    assert.deepEqual(manifest.quantization.examples.edgeSweep, { "24": 14, "30": 18, "60": 36 });
    assert.deepEqual(manifest.quantization.examples.bumperFade, { "24": 7, "30": 9, "60": 18 });
    assert.equal(manifest.quantization.raster.sampling, "pixel-center");
    assert.equal(manifest.quantization.raster.intervals, "half-open");
    assert.match(manifest.quantization.raster.compositing, /source-over/);
    assert.match(manifest.quantization.raster.compositing, /sRGB/);
    assert.match(manifest.quantization.raster.aaTolerance, /1 output pixel/);
    assert.equal(manifest.quantization.raster.wholeImagePass, false);
    assert.equal(manifest.reduced.cutIndex, "ceil(N/2)");
    assert.equal(manifest.reduced.retainsInterval, true);
    assert.equal(manifest.reduced.holds, true);
  });

  it("includes the color roles for all three palettes", () => {
    for (const p of ["dark", "light", "test"]) {
      assert.ok(manifest.colorRoles[p], `missing ${p} roles`);
      assert.ok(manifest.colorRoles[p].bg && manifest.colorRoles[p].accent);
    }
    assert.equal(manifest.colorRoles.dark.accent, "#9b87f2");
    assert.equal(manifest.colorRoles.test.accent, "#ff7a1a");
  });

  it("lists all 30 reference frames with their exact u / E / edge X", () => {
    assert.equal(manifest.frames.length, 30);
    assert.equal(manifest.assets.symbolCount, 30);
    for (const fr of manifest.frames) {
      assert.equal(fr.e, videoEase(fr.u));
      if (fr.transition === "edge") assert.equal(fr.edgeX, W * videoEase(fr.u));
      else assert.equal(fr.edgeX, null);
    }
  });

  it("carries no forbidden reveal/seam/portal construct anywhere", () => {
    assert.doesNotMatch(JSON.stringify(manifest), /boot.?seam|portal|boot.?reveal/i);
  });
});

// ── The SVG reference atlas ─────────────────────────────────────────────────

describe("dist/video-frames.svg — the generated reference atlas", () => {
  it("is a single <svg> symbol bundle", () => {
    assert.match(framesSvg, /^<\?xml/);
    assert.match(framesSvg, /<svg[^>]*viewBox="0 0 2560 1440"/);
    assert.match(framesSvg, /<\/svg>\s*$/);
  });

  it("has exactly 30 stable symbols, one per manifest frame, each a 2560×1440 viewBox", () => {
    const ids = [...framesSvg.matchAll(/<symbol id="([^"]+)" viewBox="0 0 2560 1440"/g)].map((m) => m[1]);
    assert.equal(ids.length, 30);
    assert.deepEqual(ids.sort(), manifest.frames.map((f) => f.id).sort());
  });

  it("uses the stable frameId() scheme (transition-palette-uNNN)", () => {
    assert.ok(framesSvg.includes(`id="${frameId("edge", "dark", 0.5)}"`));
    assert.ok(framesSvg.includes(`id="${frameId("fade", "test", 0.25)}"`));
    assert.equal(frameId("edge", "dark", 0.5), "edge-dark-u050");
    assert.equal(frameId("fade", "test", 1), "fade-test-u100");
  });

  it("renders the edge midpoint with a clip at x=1280 and a 32px opaque band [1248,1280)", () => {
    const sym = framesSvg.match(/<symbol id="edge-dark-u050"[\s\S]*?<\/symbol>/)[0];
    assert.match(sym, /<clipPath id="clip-edge-dark-u050"><rect x="0" y="0" width="1280" height="1440"\/>/);
    assert.match(sym, /<rect x="1248" y="0" width="32" height="1440" fill="#9b87f2"\/>/);
  });

  it("renders edge endpoints as A-only (u=0, no band/clip) and B-only (u=1)", () => {
    // Shot A is a circle + bars; shot B is a <polygon> + grid. The band only ever
    // ships inside the clipped transition branch, so "no clip + no B artwork"
    // proves A-only, and "no clip + B artwork" proves B-only drawn directly.
    const u0 = framesSvg.match(/<symbol id="edge-dark-u000"[\s\S]*?<\/symbol>/)[0];
    assert.ok(!u0.includes("clipPath"), "u=0 must be A-only, no clip");
    assert.ok(!u0.includes("<g "), "u=0 must have no clipped/opacity group");
    assert.ok(!u0.includes("<polygon"), "u=0 must carry no shot-B artwork (and so no band)");
    const u1 = framesSvg.match(/<symbol id="edge-dark-u100"[\s\S]*?<\/symbol>/)[0];
    assert.ok(!u1.includes("clipPath"), "u=1 must be B-only, drawn directly");
    assert.ok(u1.includes("<polygon"), "u=1 must be shot B");
  });

  it("renders the fade midpoint as B over A at opacity 0.5 (dissolve, not a cut)", () => {
    const sym = framesSvg.match(/<symbol id="fade-dark-u050"[\s\S]*?<\/symbol>/)[0];
    assert.match(sym, /<g opacity="0.5">/);
  });

  it("is font-independent abstract artwork — no <text>, no font references, no invented logo", () => {
    assert.doesNotMatch(framesSvg, /<text|font-family|font-size|@font|<image|xlink:href/i);
  });

  it("carries no forbidden reveal/seam/portal construct", () => {
    assert.doesNotMatch(framesSvg, /boot.?seam|portal|boot.?reveal/i);
  });
});

// ── Deterministic rebuild — the fixtures ARE the module output ───────────────

describe("the committed fixtures are a deterministic rebuild of src/video.js", () => {
  it("dist/video.json byte-for-byte equals the generator output", () => {
    const regenerated = JSON.stringify(buildVideoManifest(), null, 2) + "\n";
    assert.equal(readFileSync(new URL("../dist/video.json", import.meta.url), "utf8"), regenerated);
  });

  it("dist/video-frames.svg byte-for-byte equals the generator output", () => {
    assert.equal(framesSvg, buildFramesSvg());
  });

  it("re-running the generators twice is stable (no nondeterminism)", () => {
    assert.deepEqual(buildVideoManifest(), buildVideoManifest());
    assert.equal(buildFramesSvg(), buildFramesSvg());
    assert.deepEqual(referenceFrames(), referenceFrames());
  });
});

// ── Packed exports ──────────────────────────────────────────────────────────

describe("package exports resolve the API and both generated assets", () => {
  it("./video, ./video.json and ./video/frames.svg all resolve", () => {
    for (const spec of [
      "@protolabsai/design/video",
      "@protolabsai/design/video.json",
      "@protolabsai/design/video/frames.svg",
    ]) {
      let resolved;
      assert.doesNotThrow(() => (resolved = import.meta.resolve(spec)), `cannot resolve ${spec}`);
      assert.ok(resolved.startsWith("file:"), `${spec} resolved oddly: ${resolved}`);
    }
  });
});
