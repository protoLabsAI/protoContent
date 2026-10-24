/**
 * @protolabsai/design — video contract (protoLabs bookends v1, #606 slice 2).
 *
 * The pure, renderer-INDEPENDENT API and declarative manifest for the brand's
 * video bookends. It imports NOTHING that touches a DOM, React, a canvas, or
 * ffmpeg — just the canonical easing/durations from {@link ./video-motion.js}
 * and the resolved color snapshots from {@link ./tokens.js}. Every renderer
 * (Satori, WebCodecs, a headless ffmpeg filtergraph, a Remotion composition)
 * derives its frames from the exact arithmetic here, so the geometry can't drift
 * between implementations the way hand-copied fixtures do.
 *
 * Two motions, and only two, live in the profile:
 *   • EDGE SWEEP — the single signature transition. A stationary B is revealed
 *     under a hard clip that sweeps left→right at x = W·E(u), led by a thin
 *     opaque band. Neither shot translates; the clip moves.
 *   • BUMPER FADE — the restricted opacity edit (NOT a second signature motion),
 *     a straight opaque-shot cross-dissolve C = (1−E)·A + E·B. Allowed on exactly
 *     two boundaries: splash→title and bumper→endcard.
 *
 * There is no third motion and no reveal/seam/portal construct in this
 * contract — only the sweep and the fade. No such token, geometry, alias, or
 * asset is defined here, and none should ever be introduced.
 *
 * The machine-readable manifest (dist/video.json) and the five-frame SVG
 * reference atlas (dist/video-frames.svg) are GENERATED from this module by
 * scripts/build.mjs — never hand-maintained — so a rebuild is deterministic and
 * the fixtures can't silently diverge from the arithmetic.
 */

import {
  videoEase,
  videoEaseSamples,
  videoEaseLinearStops,
  VIDEO_EASE_SAMPLES,
  VIDEO_MOTION_MS,
} from "./video-motion.js";
import { tokens, light } from "./tokens.js";

// Re-export the canonical easing surface verbatim. The easing is defined ONCE,
// in video-motion.js; this module reuses it and never re-derives the curve.
export { videoEase, videoEaseSamples, videoEaseLinearStops, VIDEO_EASE_SAMPLES, VIDEO_MOTION_MS };

/* ──────────────────────────────────────────────────────────────────────────
 * Contract identity
 * ──────────────────────────────────────────────────────────────────────── */

/** Machine-fixture schema id + protocol/profile identity. Frozen — canonical. */
export const CONTRACT = Object.freeze({
  schema: "protolabs.video-contract",
  schemaVersion: 1,
  protocol: "protolabs.bookends",
  protocolVersion: 1,
  profile: "protoLabs bookends v1",
});

/** Logical reference canvas — every reference frame is 2560×1440. */
export const CANVAS = Object.freeze({ width: 2560, height: 1440 });

/** The opaque leading band is W/80 wide (32px at 2560). */
export const BAND_DIVISOR = 80;

/** The five exact reference progresses the manifest and atlas pin. */
export const REFERENCE_U = Object.freeze([0, 0.25, 0.5, 0.75, 1]);

/* ──────────────────────────────────────────────────────────────────────────
 * Validation — reject garbage loudly rather than render NaN geometry
 * ──────────────────────────────────────────────────────────────────────── */

function assertFiniteProgress(u) {
  if (typeof u !== "number" || !Number.isFinite(u)) {
    throw new TypeError(`video: progress must be a finite number, got ${String(u)}`);
  }
}

function assertPositiveFinite(name, v) {
  if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) {
    throw new RangeError(`video: ${name} must be a positive finite number, got ${String(v)}`);
  }
}

function assertCount(n) {
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`video: frame count must be a positive integer, got ${String(n)}`);
  }
}

/**
 * A frame rate as an exact rational p/q (positive integers), so fractional
 * broadcast rates (24000/1001 = 23.976, …) stay exact — never a lossy float.
 */
export function assertRate(rate) {
  if (
    !rate ||
    typeof rate !== "object" ||
    !Number.isInteger(rate.p) ||
    !Number.isInteger(rate.q) ||
    rate.p <= 0 ||
    rate.q <= 0
  ) {
    throw new RangeError(`video: fps must be {p,q} positive integers, got ${JSON.stringify(rate)}`);
  }
}

/** Raster dimensions must be positive integers (you can't rasterize 2.5 px). */
export function assertRaster(width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new RangeError(`video: raster dimensions must be positive integers, got ${width}×${height}`);
  }
}

/** Canonical rational frame rates — the three integer rates and their 1001-base fractional kin. */
export const FRAME_RATES = Object.freeze({
  "24": Object.freeze({ p: 24, q: 1 }),
  "30": Object.freeze({ p: 30, q: 1 }),
  "60": Object.freeze({ p: 60, q: 1 }),
  "23.976": Object.freeze({ p: 24000, q: 1001 }),
  "29.97": Object.freeze({ p: 30000, q: 1001 }),
  "59.94": Object.freeze({ p: 60000, q: 1001 }),
});

/* ──────────────────────────────────────────────────────────────────────────
 * Quantization — frames, progress, reduced-motion cut
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * Frame count for a duration at an exact rate:
 *   N = max(1, floor(D_ms · p / (1000·q) + 0.5))
 * Rounds to the nearest whole frame, never below one, and refuses a derived
 * count that isn't a safe integer.
 */
export function frameCount(durationMs, rate) {
  assertPositiveFinite("durationMs", durationMs);
  assertRate(rate);
  const n = Math.max(1, Math.floor((durationMs * rate.p) / (1000 * rate.q) + 0.5));
  if (!Number.isSafeInteger(n)) throw new RangeError(`video: derived frame count is not safe: ${n}`);
  return n;
}

/**
 * The progress samples of an N-frame transition: u = k/N for k = 0…N-1.
 * The incoming shot A owns k=0 (u=0); the OUTGOING endpoint u=1 is NOT emitted —
 * the next segment's shot B owns it as its own frame 0, so consecutive segments
 * never duplicate a frame.
 */
export function frameProgress(n) {
  assertCount(n);
  return Array.from({ length: n }, (_, k) => k / n);
}

/**
 * Reduced-motion cut index: ceil(N/2). Frames before it hold shot A, frames at
 * and after it hold shot B — a hard cut with no alpha or spatial animation. For
 * odd N, A gets the extra frame; for N=1 the lone frame is A (B owns the next
 * segment). The interval (N frames) is retained; only the motion is dropped.
 */
export function reducedCutIndex(n) {
  assertCount(n);
  return Math.ceil(n / 2);
}

/** Reduced-motion A/B hold labels for each of the N frames (see {@link reducedCutIndex}). */
export function reducedFrames(n) {
  const cut = reducedCutIndex(n);
  return Array.from({ length: n }, (_, k) => (k < cut ? "A" : "B"));
}

/**
 * Minimum fully-readable frames the final caption must hold BEFORE the outgoing
 * sweep begins (no overlap with the transition): ceil(4·p/q) — four seconds.
 */
export function finalCaptionMinFrames(rate) {
  assertRate(rate);
  return Math.ceil((PROFILE.finalCaption.minReadableSeconds * rate.p) / rate.q);
}

/* ──────────────────────────────────────────────────────────────────────────
 * Edge sweep — the signature transition
 * ──────────────────────────────────────────────────────────────────────── */

/** Sweep edge position x = W·E(u). Clamped-finite via {@link videoEase}. */
export function edgeSweepX(u, width = CANVAS.width) {
  assertFiniteProgress(u);
  assertPositiveFinite("width", width);
  return width * videoEase(u);
}

/**
 * Full analytic geometry of the edge sweep at progress u on a W×H canvas.
 *
 *   • Both shots are STATIONARY (nothing translates); the clip edge moves.
 *   • Shot B is revealed under the half-open clip [0, W·E) × [0, H).
 *   • A thin OPAQUE band leads the edge: [max(0, W·E − W/80), W·E) — only while
 *     0 < u < 1. At the endpoints there is no band and no partial reveal:
 *     u=0 is A-only (edge at 0), u=1 is B-only (edge at W).
 */
export function edgeSweepFrame(u, width = CANVAS.width, height = CANVAS.height) {
  assertFiniteProgress(u);
  assertPositiveFinite("width", width);
  assertPositiveFinite("height", height);
  const e = videoEase(u); // clamps u into [0,1]
  const x = width * e;
  const bandWidth = width / BAND_DIVISOR;
  const open = e > 0 && e < 1;
  const phase = e <= 0 ? "A-only" : e >= 1 ? "B-only" : "transition";
  return {
    phase,
    e,
    x,
    bandWidth,
    // B's reveal clip — degenerate (zero-width) at u=0, full canvas at u=1.
    bClip: { x0: 0, x1: x, y0: 0, y1: height },
    // The opaque leading band exists strictly inside the open interval only.
    band: open ? { x0: Math.max(0, x - bandWidth), x1: x } : null,
  };
}

/**
 * Half-open pixel-center membership for shot B's reveal clip: the pixel in
 * integer column `px` (sample point px+0.5) shows B iff px+0.5 < W·E. This is
 * the fixture rule a rasterizer must honor for the AA tolerance to mean anything.
 */
export function pixelCenterInClip(px, x) {
  return px + 0.5 < x;
}

/** Half-open pixel-center membership for the opaque leading band [max(0,x−bandWidth), x). */
export function pixelCenterInBand(px, x, bandWidth) {
  const lo = Math.max(0, x - bandWidth);
  const c = px + 0.5;
  return c >= lo && c < x;
}

/* ──────────────────────────────────────────────────────────────────────────
 * Bumper fade — the restricted opacity edit
 * ──────────────────────────────────────────────────────────────────────── */

/** The B-over-A dissolve weight E(u) (opacity of shot B over shot A). */
export function fadeWeight(u) {
  assertFiniteProgress(u);
  return videoEase(u);
}

/**
 * Opaque-shot cross-dissolve of two channel samples: C = (1−E)·a + E·b. Because
 * both shots are opaque and the blend is a straight convex combination, C stays
 * between a and b at every u — there is no dark dip (no fade-to-black midpoint).
 */
export function fadeDissolve(u, a, b) {
  assertFiniteProgress(u);
  if (typeof a !== "number" || !Number.isFinite(a) || typeof b !== "number" || !Number.isFinite(b)) {
    throw new TypeError(`video: dissolve channels must be finite numbers, got ${String(a)}, ${String(b)}`);
  }
  const e = videoEase(u);
  return (1 - e) * a + e * b;
}

/* ──────────────────────────────────────────────────────────────────────────
 * The named profile — routing for 'protoLabs bookends v1'
 * ──────────────────────────────────────────────────────────────────────── */

const SHOT = VIDEO_MOTION_MS.shot; // 600ms — edge sweep
const FADE = VIDEO_MOTION_MS.bumperFade; // 300ms — bumper fade

/**
 * The declarative recipe. Exactly ONE signature transition (edge-sweep); the
 * bumper fade is permitted on only two boundaries. Intro and outro paths are
 * authored, not inferred.
 *
 *   intro : splash —fade→ title —sweep→ content
 *   outro : …content (final caption held ≥4s, fully readable) —sweep→ bumper —fade→ endcard
 *   montage beats use the sweep.
 */
export const PROFILE = Object.freeze({
  name: CONTRACT.profile,
  protocol: CONTRACT.protocol,
  version: CONTRACT.protocolVersion,
  signatureTransition: "edge-sweep",
  transitionKinds: Object.freeze(["edge-sweep", "bumper-fade"]),
  bumperFadeBoundaries: Object.freeze(["splash->title", "bumper->endcard"]),
  montageBeats: "edge-sweep",
  segments: Object.freeze(["splash", "title", "content", "bumper", "endcard"]),
  intro: Object.freeze(["splash", "bumper-fade", "title", "edge-sweep", "content"]),
  outro: Object.freeze(["content", "edge-sweep", "bumper", "bumper-fade", "endcard"]),
  transitions: Object.freeze([
    Object.freeze({ from: "splash", to: "title", kind: "bumper-fade", durationMs: FADE }),
    Object.freeze({ from: "title", to: "content", kind: "edge-sweep", durationMs: SHOT }),
    Object.freeze({ from: "content", to: "bumper", kind: "edge-sweep", durationMs: SHOT }),
    Object.freeze({ from: "bumper", to: "endcard", kind: "bumper-fade", durationMs: FADE }),
  ]),
  finalCaption: Object.freeze({
    minReadableSeconds: 4,
    minReadableFrames: "ceil(4*p/q)",
    beforeOutgoingSweep: true,
    noTransitionOverlap: true,
  }),
});

/** True iff `kind` is a legal transition on the boundary `from`→`to` in the profile. */
export function isAllowedTransition(from, to, kind) {
  if (!PROFILE.transitionKinds.includes(kind)) return false;
  if (kind === "bumper-fade") return PROFILE.bumperFadeBoundaries.includes(`${from}->${to}`);
  return true; // edge-sweep is the signature motion — usable on any cut / montage beat
}

/* ──────────────────────────────────────────────────────────────────────────
 * Color roles — resolved ONCE from the token snapshots
 * ──────────────────────────────────────────────────────────────────────── */

// The roles a reference frame actually paints. Pulled from the design tokens so
// the atlas tracks a brand change in one edit — no second copy of the palette.
const ROLE_KEYS = ["bg", "bgRaised", "fg", "fgMuted", "accent", "accentFg", "fgOnAccent", "border"];

function rolesFrom(colorObj) {
  const out = {};
  for (const key of ROLE_KEYS) if (colorObj[key] != null) out[key] = String(colorObj[key]);
  return out;
}

/**
 * Canonical dark/light palettes (from tokens) plus a deliberately SYNTHETIC,
 * non-purple test fixture. The test fixture is orange/cyan/green on teal so a
 * reviewer (or a diff) can't mistake a fixture for the live brand, and so no
 * contrast check silently rides on an arbitrary white-label text color.
 */
export const COLOR_ROLES = Object.freeze({
  dark: Object.freeze(rolesFrom(tokens.color)),
  light: Object.freeze(rolesFrom({ ...tokens.color, ...light.color })),
  test: Object.freeze({
    bg: "#0b1a1a",
    bgRaised: "#13302e",
    fg: "#f2fff6",
    fgMuted: "#9fd6c4",
    accent: "#ff7a1a", // orange — unmistakably synthetic, never purple
    accentFg: "#06231f",
    fgOnAccent: "#06231f",
    border: "rgba(255, 255, 255, 0.14)",
  }),
});

// The leading-band color per palette (the brand accent; a bright green for the
// synthetic fixture so the edge reads against orange/cyan artwork).
const BAND_COLOR = Object.freeze({ dark: "#9b87f2", light: "#6164ef", test: "#00e676" });

/* ──────────────────────────────────────────────────────────────────────────
 * SVG reference atlas — abstract, font-free artwork
 * ──────────────────────────────────────────────────────────────────────── */

const { width: W, height: H } = CANVAS;

/** Compact number formatter — integers stay integers, else 3dp, no trailing noise. */
function fmt(n) {
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(3)).toString();
}

/** `u` → stable id tag (`0`→`u000`, `0.25`→`u025`, `1`→`u100`). */
function uTag(u) {
  return "u" + String(Math.round(u * 100)).padStart(3, "0");
}

/** Stable symbol id for a reference frame. */
export function frameId(transition, palette, u) {
  return `${transition}-${palette}-${uTag(u)}`;
}

// Abstract shot artwork. Deliberately font-independent — pure geometry, no
// <text>, no font references, no invented logo. A and B are visibly different so
// the sweep reveal and the dissolve are both legible in a still.

function shotA(p) {
  return [
    `<rect x="0" y="0" width="${W}" height="${H}" fill="${p.bg}"/>`,
    `<circle cx="760" cy="720" r="460" fill="${p.accent}"/>`,
    `<rect x="1360" y="300" width="900" height="130" rx="16" fill="${p.fg}"/>`,
    `<rect x="1360" y="520" width="700" height="130" rx="16" fill="${p.fgMuted}"/>`,
    `<rect x="1360" y="740" width="820" height="130" rx="16" fill="${p.fg}"/>`,
    `<rect x="1360" y="960" width="560" height="130" rx="16" fill="${p.fgMuted}"/>`,
  ].join("");
}

function shotB(p) {
  const cells = [];
  const cols = 5;
  const rows = 3;
  const cw = 300;
  const ch = 300;
  const gx = 180;
  const gy = 160;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = gx + c * (cw + 60);
      const y = gy + r * (ch + 80);
      cells.push(`<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="20" fill="${p.fgMuted}"/>`);
    }
  }
  return [
    `<rect x="0" y="0" width="${W}" height="${H}" fill="${p.bgRaised}"/>`,
    `<polygon points="${W},140 ${W},1300 1640,720" fill="${p.accent}"/>`,
    ...cells,
    `<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="${p.fg}" stroke-width="24"/>`,
  ].join("");
}

/** The inner body of one edge-sweep reference frame (no <symbol> wrapper). */
function edgeFrameBody(id, roles, bandColor, u) {
  const { phase, x, band } = edgeSweepFrame(u);
  if (phase === "A-only") return shotA(roles);
  if (phase === "B-only") return shotB(roles);
  const clipId = `clip-${id}`;
  const parts = [shotA(roles)];
  parts.push(
    `<clipPath id="${clipId}"><rect x="0" y="0" width="${fmt(x)}" height="${H}"/></clipPath>`,
    `<g clip-path="url(#${clipId})">${shotB(roles)}</g>`,
  );
  // The opaque leading band — crisp, full height, at the sweep edge.
  const bx = fmt(band.x0);
  const bw = fmt(x - band.x0);
  parts.push(`<rect x="${bx}" y="0" width="${bw}" height="${H}" fill="${bandColor}"/>`);
  return parts.join("");
}

/** The inner body of one bumper-fade reference frame (no <symbol> wrapper). */
function fadeFrameBody(roles, u) {
  const e = fadeWeight(u);
  if (e <= 0) return shotA(roles);
  if (e >= 1) return shotB(roles);
  // C = (1−E)A + E B: A at full opacity, B over it at opacity E. Opaque shots,
  // straight convex blend — no dark dip.
  return `${shotA(roles)}<g opacity="${fmt(e)}">${shotB(roles)}</g>`;
}

/** The ordered list of every reference frame (the machine-readable symbol index). */
export function referenceFrames() {
  const frames = [];
  for (const palette of ["dark", "light", "test"]) {
    for (const transition of ["edge", "fade"]) {
      for (const u of REFERENCE_U) {
        const e = videoEase(u);
        frames.push({
          id: frameId(transition, palette, u),
          transition,
          palette,
          u,
          e,
          edgeX: transition === "edge" ? W * e : null,
        });
      }
    }
  }
  return frames;
}

/**
 * The full SVG reference atlas: one `<symbol>` per reference frame, each a
 * logical 2560×1440 viewBox with a stable id. A symbol bundle — nothing is
 * rendered at the root; consumers `<use>` a symbol by id. Deterministic.
 */
export function buildFramesSvg() {
  const symbols = referenceFrames().map(({ id, transition, palette, u }) => {
    const roles = COLOR_ROLES[palette];
    const body =
      transition === "edge"
        ? edgeFrameBody(id, roles, BAND_COLOR[palette], u)
        : fadeFrameBody(roles, u);
    return `  <symbol id="${id}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${body}</symbol>`;
  });
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<!-- GENERATED from src/video.js by scripts/build.mjs — do not edit by hand.\n` +
    `     ${CONTRACT.profile} reference atlas: ${symbols.length} stable frame symbols,\n` +
    `     edge sweep + bumper fade × dark/light/synthetic-test, logical ${W}×${H}. -->\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">\n` +
    symbols.join("\n") +
    `\n</svg>\n`
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * The machine-readable manifest (dist/video.json)
 * ──────────────────────────────────────────────────────────────────────── */

/** Exact reference table: u → E(u) and the edge X on the 2560-wide canvas. */
function referenceTable() {
  return {
    u: [...REFERENCE_U],
    easeE: REFERENCE_U.map((u) => videoEase(u)), // 0, 0.0625, 0.5, 0.9375, 1
    edgeX: REFERENCE_U.map((u) => W * videoEase(u)), // 0, 160, 1280, 2400, 2560
  };
}

/**
 * The declarative, renderer-independent manifest. Pure data derived from the
 * exact arithmetic above and the token snapshots — identical on every rebuild.
 */
export function buildVideoManifest() {
  const ref = referenceTable();
  return {
    schema: CONTRACT.schema,
    schemaVersion: CONTRACT.schemaVersion,
    protocol: CONTRACT.protocol,
    protocolVersion: CONTRACT.protocolVersion,
    profile: CONTRACT.profile,
    generator: "@protolabsai/design/src/video.js",
    easing: {
      name: "easeInOutCubic",
      form: "exact finite-clamped",
      samples: VIDEO_EASE_SAMPLES,
      // The exact runtime curve is videoEase(); this is the CSS linear()
      // APPROXIMATION reused verbatim from video-motion.js, not a second curve.
      css: videoEaseLinearStops(),
      referenceU: ref.u,
      referenceE: ref.easeE,
    },
    geometry: {
      canvas: { width: W, height: H },
      edgeSweep: {
        signature: true,
        edgeX: "W * E(u)",
        stationary: ["A", "B"],
        bClip: "[0, W*E) × [0, H)",
        opaqueBand: "[max(0, W*E - W/80), W*E)",
        bandWidth: "W/80",
        bandWidthPx: W / BAND_DIVISOR,
        openIntervalOnly: true,
        endpoints: { "0": "A-only", "1": "B-only" },
        referenceX: ref.edgeX,
      },
      bumperFade: {
        signature: false,
        dissolve: "C = (1-E)*A + E*B",
        opaqueShots: true,
        noDarkDip: true,
        referenceE: ref.easeE,
      },
    },
    routing: {
      signatureTransition: PROFILE.signatureTransition,
      transitionKinds: [...PROFILE.transitionKinds],
      bumperFadeBoundaries: [...PROFILE.bumperFadeBoundaries],
      montageBeats: PROFILE.montageBeats,
      segments: [...PROFILE.segments],
      intro: [...PROFILE.intro],
      outro: [...PROFILE.outro],
      transitions: PROFILE.transitions.map((t) => ({ ...t })),
      finalCaption: {
        minReadableSeconds: PROFILE.finalCaption.minReadableSeconds,
        minReadableFrames: PROFILE.finalCaption.minReadableFrames,
        beforeOutgoingSweep: PROFILE.finalCaption.beforeOutgoingSweep,
        noTransitionOverlap: PROFILE.finalCaption.noTransitionOverlap,
      },
    },
    durations: { shotMs: SHOT, bumperFadeMs: FADE },
    quantization: {
      frameCount: "N = max(1, floor(Dms*p/(1000q) + 0.5))",
      progress: "u = k/N for k in 0..N-1",
      endpointOwnership: "shot B owns u=1 as the next segment's frame 0; no duplicated endpoint",
      examples: {
        edgeSweep: { "24": 14, "30": 18, "60": 36 },
        bumperFade: { "24": 7, "30": 9, "60": 18 },
      },
      raster: {
        sampling: "pixel-center",
        intervals: "half-open",
        compositing: "source-over, encoded sRGB",
        aaTolerance: "within 1 output pixel of the analytic boundary (same fixture + engine)",
        wholeImagePass: false,
      },
    },
    reduced: {
      mode: "hard cut — no alpha or spatial animation",
      cutIndex: "ceil(N/2)",
      oddN: "shot A gets one frame more",
      n1: "A (B owns the next segment)",
      retainsInterval: true,
      holds: true,
    },
    colorRoles: {
      dark: { ...COLOR_ROLES.dark },
      light: { ...COLOR_ROLES.light },
      test: { ...COLOR_ROLES.test },
    },
    assets: {
      framesSvg: "video-frames.svg",
      canvas: { width: W, height: H },
      symbolCount: referenceFrames().length,
    },
    frames: referenceFrames(),
  };
}

export default buildVideoManifest;
