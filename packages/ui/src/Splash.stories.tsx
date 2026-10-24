import type { Meta, StoryObj } from "@storybook/react";
import type { CSSProperties, ReactNode } from "react";
import { useState } from "react";
import { Splash, BootGate, BrandGradientDef } from "./splash";
import { Button } from "./primitives";

const meta: Meta = { title: "Components/Splash" };
export default meta;
type Story = StoryObj;

// A stand-in brand mark. Real apps pass their own logo; reference
// `url(#pl-brand-gradient)` to gradient-fill it to match the wordmark.
const Mark = ({ gradient }: { gradient?: boolean }) => (
  <svg viewBox="0 0 24 24" width="72" height="72" fill="none"
    stroke={gradient ? "url(#pl-brand-gradient)" : "var(--pl-color-accent)"}
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="8" width="16" height="12" rx="2" /><path d="M12 8V4H8" />
    <path d="M2 14h2M20 14h2M9 13v2M15 13v2" />
  </svg>
);

/** Brand bumper — gradient wordmark + matching gradient logo (the logo references
 *  the shipped `#pl-brand-gradient` def). Toggle the gradient off for solid. */
export const Brand: Story = {
  render: () => {
    function Demo() {
      const [gradient, setGradient] = useState(true);
      const [show, setShow] = useState(true);
      return (
        <div style={{ position: "relative", height: 360, border: "1px solid var(--pl-color-border)", borderRadius: 8, overflow: "hidden" }}>
          <BrandGradientDef />
          <div style={{ padding: 16, display: "flex", gap: 8 }}>
            <Button onClick={() => setShow((v) => !v)}>{show ? "Hide" : "Show"} splash</Button>
            <Button variant="ghost" onClick={() => setGradient((v) => !v)}>gradient: {String(gradient)}</Button>
          </div>
          {show && (
            <Splash gradient={gradient} word="protoLabs.studio" logo={<Mark gradient={gradient} />}
              className="pl-splash--demo" />
          )}
          <style>{`.pl-splash--demo{position:absolute}`}</style>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Self-dismissing: holds, then fades out (the ORBIS path). Click to replay. */
export const SelfDismiss: Story = {
  render: () => {
    function Demo() {
      const [k, setK] = useState(0);
      return (
        <div style={{ position: "relative", height: 360, border: "1px solid var(--pl-color-border)", borderRadius: 8, overflow: "hidden" }}>
          <BrandGradientDef />
          <div style={{ padding: 16 }}><Button onClick={() => setK((n) => n + 1)}>Replay</Button></div>
          <Splash key={k} word="protoLabs.studio" logo={<Mark gradient />} holdMs={1500} fadeMs={550}
            className="pl-splash--demo" />
          <style>{`.pl-splash--demo{position:absolute}`}</style>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Cold-start gate — mark + spinner + title + detail + an escape action. Toggle to
 *  the failed state: the spinner drops and the copy flips to error + Retry (announced
 *  via the gate's own `role="status"` live-region). */
export const Boot: Story = {
  render: () => {
    function Demo() {
      const [failed, setFailed] = useState(false);
      return (
        <div style={{ position: "relative", height: 360, border: "1px solid var(--pl-color-border)", borderRadius: 8, overflow: "hidden" }}>
          <div style={{ padding: 16, position: "relative", zIndex: 1 }}>
            <Button onClick={() => setFailed((v) => !v)}>state: {failed ? "failed" : "loading"}</Button>
          </div>
          <BootGate
            state={failed ? "failed" : "loading"}
            logo={<Mark gradient />}
            title={failed ? "ORBIS isn't responding" : "Starting ORBIS…"}
            detail={
              failed
                ? "The engine didn't come up. Check the logs, then retry."
                : "Warming up models — first launch can take a minute."
            }
            action={
              failed ? (
                <Button size="sm" onClick={() => setFailed(false)}>Retry</Button>
              ) : (
                <Button variant="ghost" size="sm">View logs</Button>
              )
            }
            className="pl-bootgate--demo"
          />
          <style>{`.pl-bootgate--demo{position:absolute}`}</style>
        </div>
      );
    }
    return <Demo />;
  },
};

/* ──────────────────────────────────────────────────────────────────────────
 * protoLabs bookends v1 — adjacent recipe gallery
 *
 * Documentation of the APPROVED composition, rendered on the REAL Splash /
 * BootGate APIs. Every value below is published by the pure video contract in
 * `@protolabsai/design` (schema `protolabs.video-contract`@1, protocol
 * `protolabs.bookends`@1, profile "protoLabs bookends v1") — this story cites it,
 * it does not re-derive it. Nothing here autoplays, mounts a video runtime, or
 * changes splash.tsx: the bumper frames are host-mounted, controlled, and static
 * (no `holdMs`, no `once`), captured deterministically — never off a
 * `navigator.webdriver` hack. The sibling reference doc is docs/reference/brand-video.md.
 * ──────────────────────────────────────────────────────────────────────── */

// Published identity — the stable contract/protocol/schema ids. The npm package
// VERSION is deliberately absent: it is a release artifact that bumps on every
// publish (the video contract ships as an additive, pending-release facility), so
// read it from the installed `@protolabsai/design` package.json / your lockfile,
// never pin it here. The ids below are the contract and stay fixed until the recipe
// changes.
const CONTRACT = {
  profile: "protoLabs bookends v1",
  protocol: "protolabs.bookends",
  protocolVersion: 1,
  schema: "protolabs.video-contract",
  schemaVersion: 1,
  pkg: "@protolabsai/design",
} as const;

// Published exports (every one resolves to a real generated foundation asset).
const EXPORTS: Array<[path: string, what: string]> = [
  ["@protolabsai/design/video", "pure contract module (geometry + routing)"],
  ["@protolabsai/design/video.json", "generated machine manifest"],
  ["@protolabsai/design/video/frames.svg", "generated 30-symbol reference atlas"],
  ["@protolabsai/design/tokens", "motion durations/easing as raw values"],
  ["@protolabsai/design/css/tokens", "the same as --pl-motion-* custom properties"],
];

// Canvas, band, durations, and the five pinned reference progresses (W = 2560).
const CANVAS = { width: 2560, height: 1440 } as const;
const BAND_PX = 32; // W / 80
const SHOT_MS = 600; // Edge Sweep
const FADE_MS = 300; // bumper fade
const REFERENCE = [
  { u: 0, e: 0, edgeX: 0 },
  { u: 0.25, e: 0.0625, edgeX: 160 },
  { u: 0.5, e: 0.5, edgeX: 1280 },
  { u: 0.75, e: 0.9375, edgeX: 2400 },
  { u: 1, e: 1, edgeX: 2560 },
] as const;

// The routing — exactly two motions; the fade is allowed on exactly two boundaries.
const ROUTING: Array<[from: string, to: string, kind: string, signature: boolean, ms: number]> = [
  ["splash", "title", "bumper-fade", false, FADE_MS],
  ["title", "content", "edge-sweep", true, SHOT_MS],
  ["content", "bumper", "edge-sweep", true, SHOT_MS],
  ["bumper", "endcard", "bumper-fade", false, FADE_MS],
];

// Final caption hold — ceil(4·p/q) fully-readable frames BEFORE the outgoing sweep.
const CAPTION_FRAMES: Array<[rate: string, frames: number]> = [
  ["24", 96],
  ["30", 120],
  ["60", 240],
];

// Frame-count examples at the integer rates (CFR, N = max(1, floor(Dms·p/1000q + 0.5))).
const FRAME_COUNTS: Array<[transition: string, f24: number, f30: number, f60: number]> = [
  ["Edge Sweep (600 ms)", 14, 18, 36],
  ["bumper fade (300 ms)", 7, 9, 18],
];

const label: CSSProperties = { fontFamily: "var(--pl-font-mono)", fontSize: "var(--pl-font-size-xs)", color: "var(--pl-color-fg-muted)" };
const cell: CSSProperties = { padding: "6px 10px", borderBottom: "1px solid var(--pl-color-border)", textAlign: "left", fontSize: "var(--pl-font-size-sm)" };
const th: CSSProperties = { ...cell, color: "var(--pl-color-fg-muted)", fontWeight: 600 };

// A bordered stage that holds a CONTROLLED, static Splash/BootGate recipe frame.
const Stage = ({ caption, children }: { caption: string; children: ReactNode }) => (
  <figure style={{ margin: 0 }}>
    <div style={{ position: "relative", height: 220, border: "1px solid var(--pl-color-border)", borderRadius: "var(--pl-radius-md)", overflow: "hidden" }}>
      {children}
    </div>
    <figcaption style={{ ...label, marginTop: 6 }}>{caption}</figcaption>
  </figure>
);

/** The full "protoLabs bookends v1" recipe, as documentation on the real APIs.
 *  Static and non-autoplay — nothing self-dismisses; the motion is described, not played. */
export const Bookends: Story = {
  render: () => (
    <div style={{ maxWidth: 1040, display: "flex", flexDirection: "column", gap: 24, color: "var(--pl-color-fg)" }}>
      <BrandGradientDef />

      <header style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <h2 style={{ margin: 0 }}>protoLabs bookends v1</h2>
        <p style={{ margin: 0, color: "var(--pl-color-fg-muted)", maxWidth: 760 }}>
          The locked video-bookend recipe. Design-system reference — the rules for how an intro and an outro
          are routed, timed, and cut — not marketing copy and not a script. Full reference:{" "}
          <code>docs/reference/brand-video.md</code>. This design system ships the pattern, the pure contract,
          and the motion tokens; it ships <strong>no runtime video component</strong> and nothing autoplays here.
        </p>
      </header>

      <section>
        <h3>Identity — contract vs. package version</h3>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <tbody>
            <tr><td style={th}>Profile</td><td style={cell}><code>{CONTRACT.profile}</code></td></tr>
            <tr><td style={th}>Protocol</td><td style={cell}><code>{CONTRACT.protocol}</code> v{CONTRACT.protocolVersion} — routing/transition contract (semantic)</td></tr>
            <tr><td style={th}>Fixture schema</td><td style={cell}><code>{CONTRACT.schema}</code> v{CONTRACT.schemaVersion} — manifest shape (semantic)</td></tr>
            <tr><td style={th}>Package</td><td style={cell}><code>{CONTRACT.pkg}</code> — the npm release that ships the above. Its version is a release artifact that bumps on every publish (distinct from the protocol/schema version); read it from your installed <code>package.json</code> / lockfile, not from this gallery.</td></tr>
          </tbody>
        </table>
      </section>

      <section>
        <h3>Where it ships</h3>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead><tr><th style={th}>Export</th><th style={th}>What</th></tr></thead>
          <tbody>
            {EXPORTS.map(([path, what]) => (
              <tr key={path}><td style={cell}><code>{path}</code></td><td style={cell}>{what}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h3>The recipe</h3>
        <p style={{ margin: "0 0 8px", maxWidth: 760 }}>
          Exactly two motions. <strong>Edge Sweep</strong> is the single signature transition (and the default
          for montage beats): a stationary shot B revealed under a clip that sweeps left→right at{" "}
          <code>x = W·E(u)</code>, led by a {BAND_PX}px opaque band ({CANVAS.width}×{CANVAS.height} canvas),
          over <strong>{SHOT_MS} ms</strong>. The <strong>bumper fade</strong> is the restricted opacity edit —
          not a signature motion — an opaque-shot cross-dissolve <code>C = (1−E)·A + E·B</code> with no dark dip,
          over <strong>{FADE_MS} ms</strong>, allowed on exactly two boundaries: <code>splash→title</code> and{" "}
          <code>bumper→endcard</code>. There is no third motion and no reveal / seam / portal construct.
        </p>
        <pre style={{ ...label, whiteSpace: "pre-wrap", background: "var(--pl-color-bg-raised)", padding: 12, borderRadius: "var(--pl-radius)" }}>{
`intro:  splash ──(${FADE_MS}ms bumper fade)──▶ title ──(${SHOT_MS}ms Edge Sweep)──▶ content
outro:  content (final caption fully readable ≥4 s BEFORE the edit)
        ──(${SHOT_MS}ms Edge Sweep)──▶ bumper ──(${FADE_MS}ms bumper fade)──▶ Star-on-GitHub end card`
        }</pre>
        <table style={{ borderCollapse: "collapse", width: "100%", marginTop: 8 }}>
          <thead><tr><th style={th}>Boundary</th><th style={th}>Transition</th><th style={th}>Signature?</th><th style={th}>Duration</th></tr></thead>
          <tbody>
            {ROUTING.map(([from, to, kind, sig, ms]) => (
              <tr key={`${from}-${to}`}>
                <td style={cell}><code>{from} → {to}</code></td>
                <td style={cell}>{kind}</td>
                <td style={cell}>{sig ? "yes" : "no"}</td>
                <td style={cell}>{ms} ms</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h3>Recipe frames (real APIs — controlled, static, non-autoplay)</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
          <Stage caption="splash / bumper — host-mounted Splash, no holdMs, no once (never driven off a navigator.webdriver hack)">
            <Splash word="protoLabs.studio" logo={<Mark gradient />} className="pl-splash--demo" />
          </Stage>
          <Stage caption="title card — Splash children slot, static">
            <Splash className="pl-splash--demo">
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                <div className="pl-splash__word pl-splash__word--gradient">protoLabs.studio</div>
                <div style={label}>We build systems that build themselves.</div>
              </div>
            </Splash>
          </Stage>
          <Stage caption="Star-on-GitHub end card — composed from existing primitives">
            <Splash className="pl-splash--demo">
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <Mark gradient />
                <div className="pl-splash__word pl-splash__word--gradient">protoLabs.studio</div>
                <Button>Star on GitHub</Button>
              </div>
            </Splash>
          </Stage>
        </div>
        <style>{`.pl-splash--demo{position:absolute}`}</style>
      </section>

      <section>
        <h3>Motion tokens &amp; easing reference</h3>
        <ul style={{ margin: "0 0 8px", paddingLeft: 18 }}>
          <li><code>--pl-motion-duration-shot</code> = {SHOT_MS}ms (Edge Sweep)</li>
          <li><code>--pl-motion-duration-bumper-fade</code> = {FADE_MS}ms (bumper fade)</li>
          <li><code>--pl-motion-ease-video</code> — a CSS <code>linear()</code> approximation of the exact easeInOutCubic <code>videoEase(u)</code> (not a cubic-bezier lookalike)</li>
        </ul>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead><tr><th style={th}>u</th><th style={th}>E(u)</th><th style={th}>Edge X (W = {CANVAS.width})</th></tr></thead>
          <tbody>
            {REFERENCE.map((r) => (
              <tr key={r.u}><td style={cell}>{r.u}</td><td style={cell}>{r.e}</td><td style={cell}>{r.edgeX}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h3>Final-caption hold</h3>
        <p style={{ margin: "0 0 8px", maxWidth: 760 }}>
          The outro's final caption must be fully readable for <strong>at least 4 s</strong> —{" "}
          <code>ceil(4·p/q)</code> frames — <strong>before</strong> the outgoing Edge Sweep begins. The hold is
          measured on clean, fully-opaque, non-transitioning caption frames only: it <strong>excludes</strong>{" "}
          any overlap with the transition and <strong>excludes</strong> partial-fade frames.
        </p>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead><tr><th style={th}>Rate</th><th style={th}>ceil(4·p/q) readable frames</th></tr></thead>
          <tbody>
            {CAPTION_FRAMES.map(([rate, frames]) => (
              <tr key={rate}><td style={cell}>{rate}</td><td style={cell}>{frames}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h3>Frame quantization &amp; constant frame rate</h3>
        <p style={{ margin: "0 0 8px", maxWidth: 760 }}>
          Frame rate is an exact rational <code>{"{p, q}"}</code>; <code>N = max(1, floor(D·p/(1000·q) + 0.5))</code>,
          progress <code>u = k/N</code> for <code>k = 0 … N−1</code>. <strong>Endpoint ownership:</strong> shot A owns{" "}
          <code>u = 0</code>; the outgoing <code>u = 1</code> is not emitted — the next segment's shot B owns it as
          its own frame 0, so consecutive segments never duplicate a boundary frame.
        </p>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead><tr><th style={th}>Transition</th><th style={th}>24</th><th style={th}>30</th><th style={th}>60</th></tr></thead>
          <tbody>
            {FRAME_COUNTS.map(([t, a, b, c]) => (
              <tr key={t}><td style={cell}>{t}</td><td style={cell}>{a}</td><td style={cell}>{b}</td><td style={cell}>{c}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h3>Reduced motion</h3>
        <p style={{ margin: 0, maxWidth: 760 }}>
          Under <code>prefers-reduced-motion: reduce</code>, <strong>both</strong> transitions — the Edge Sweep
          and the bumper fade — become <strong>hard cuts</strong> (no alpha, no spatial animation). The edit
          schedule is retained: the segment interval is kept and only the motion is dropped, with the cut at{" "}
          <code>ceil(N/2)</code> (odd N → shot A gets the extra frame; N = 1 → A). This keeps the reduced render
          frame-aligned with the full-motion render.
        </p>
      </section>

      <section>
        <h3>Reference atlas &amp; capture</h3>
        <p style={{ margin: 0, maxWidth: 760 }}>
          <code>@protolabsai/design/video/frames.svg</code> is a generated atlas of <strong>30</strong> stable-id{" "}
          <code>&lt;symbol&gt;</code>s — edge + fade × dark / light / synthetic-test palette × the five reference
          progresses — as font-independent abstract artwork (no <code>&lt;text&gt;</code>, no invented logo), logical{" "}
          {CANVAS.width}×{CANVAS.height}. Capture is controlled, static, and deterministic/offline: fixed canvas,
          self-hosted Geist fonts, token-driven color, reduced-motion honored, approved marks from{" "}
          <code>@protolabsai/design/assets/*</code> — and no <code>navigator.webdriver</code> hack. The manifest
          documents a rasterizer AA tolerance and sets <code>wholeImagePass: false</code>; no AA/contrast pass or
          whole-image pixel-diff is claimed here.
        </p>
      </section>
    </div>
  ),
};
