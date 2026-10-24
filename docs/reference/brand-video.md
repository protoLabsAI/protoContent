# Brand video — protoLabs bookends v1

The locked recipe for the brand's video bookends. This is a **design-system reference** — the *rules* for how an intro and an outro are routed, timed, and cut. It is not marketing copy and not a script: no editorial copy, no voiceover, no shot list lives here. Every number on this page is published by [`@protolabsai/design`](../../packages/design-system/) as a pure token/contract facility; this doc governs *how to assemble them*, the package governs *the exact values*. If a value here ever disagrees with the package, **the package wins**.

The pattern renders no production video in this repo and ships **no runtime video component**. The design system contributes two things only: the pure contract (geometry + routing, renderer-independent) and the three motion tokens. A renderer (Satori, WebCodecs, a headless ffmpeg filtergraph, a Remotion composition) derives its frames from the contract's exact arithmetic.

## Identity — contract vs. package version

Two kinds of version live on this page; keep them apart.

| Thing | Id | Version | Kind |
|---|---|---|---|
| **Profile** | `protoLabs bookends v1` | — | The named recipe (this page). |
| **Protocol** | `protolabs.bookends` | `1` | Routing/transition contract. Semantic — bumps when the *recipe* changes. |
| **Fixture schema** | `protolabs.video-contract` | `1` | Shape of the machine manifest. Semantic — bumps when the *manifest shape* changes. |
| **Package** | `@protolabsai/design` | *(installed release — read from your lockfile)* | The npm release that ships all of the above. Release artifact — bumps on every publish, independent of the two ids above. |

The protocol/schema ids are **not** the package version. The stable ids on this page (`protolabs.bookends@1`, `protolabs.video-contract@1`) are the contract; the `@protolabsai/design` **package version** is a release artifact that bumps on every publish, so this page deliberately does **not** name one — the video contract is an additive, pending-release facility, and the exact release that first carries the `./video*` exports is whatever version resolves them in your installed `package.json` / lockfile. Read the version there, never from this doc. A whole range of package releases can carry the same protocol `1` unchanged, until the *recipe* itself changes.

## Where it ships (published exports)

Every reference below resolves to a real, generated foundation asset — no invented path, no hand-maintained fixture.

| Export | Resolves to | What |
|---|---|---|
| `@protolabsai/design/video` | `packages/design-system/src/video.js` | The pure, renderer-independent contract module (geometry, routing, quantization). Imports nothing that touches a DOM, React, canvas, or ffmpeg. |
| `@protolabsai/design/video.json` | `packages/design-system/dist/video.json` | The machine-readable manifest — schema/protocol/profile, easing, geometry, routing, quantization, reduced-motion, token-resolved color roles, and the exact reference table. **Generated** from `src/video.js` by `scripts/build.mjs`; never hand-edited. |
| `@protolabsai/design/video/frames.svg` | `packages/design-system/dist/video-frames.svg` | The reference atlas — 30 stable-id `<symbol>`s. **Generated**; see [Reference assets](#reference-assets). |
| `@protolabsai/design/tokens` | `packages/design-system/src/tokens.js` | The motion durations/easing as raw values. |
| `@protolabsai/design/css/tokens` | `packages/design-system/dist/tokens.css` | The same as `--pl-motion-*` CSS custom properties. |

The easing and the two durations have a single pure source, [`src/video-motion.js`](../../packages/design-system/src/video-motion.js); `src/video.js` reuses it and never re-derives the curve.

## The recipe

Exactly **two** motions exist, and only two:

- **Edge Sweep** — the single **signature** transition, and the default for montage beats. A stationary shot B is revealed under a hard clip that sweeps left→right, led by a thin opaque band. Neither shot translates; the clip moves. Duration **600 ms**.
- **Bumper fade** — the restricted opacity edit. **Not** a second signature motion. A straight opaque-shot cross-dissolve, allowed on **exactly two boundaries**: `splash→title` and `bumper→endcard`. Duration **300 ms**.

There is no third motion, and no reveal / seam / portal construct of any kind — no such token, geometry, alias, or asset exists in the contract, and none should ever be added.

### Intro

```
splash ──(300ms bumper fade)──▶ title card ──(600ms Edge Sweep)──▶ content
```

The splash bumper dissolves into the title card over the brand-eased 300 ms fade; the title card then Edge-Sweeps into content.

### Outro

```
content (final caption fully readable ≥4 s BEFORE the edit)
   ──(600ms Edge Sweep)──▶ bumper ──(300ms bumper fade)──▶ Star-on-GitHub end card
```

Content holds its final caption fully readable for at least four seconds **before** the outgoing Edge Sweep begins, then sweeps to the bumper, which fades to the Star-on-GitHub end card.

### Routing table

| Boundary | Transition | Signature? | Duration |
|---|---|---|---|
| `splash → title` | bumper fade | no | 300 ms |
| `title → content` | Edge Sweep | **yes** | 600 ms |
| `content → bumper` | Edge Sweep | **yes** | 600 ms |
| `bumper → endcard` | bumper fade | no | 300 ms |

Segments, in order: `splash`, `title`, `content`, `bumper`, `endcard`. The **bumper fade is legal on only the two boundaries above** (`splash→title`, `bumper→endcard`); the Edge Sweep is the signature motion and is the correct choice everywhere else, including montage beats.

## Motion tokens & easing

| Token | Value | What |
|---|---|---|
| `--pl-motion-duration-shot` | `600ms` | Edge Sweep ("shot") duration. |
| `--pl-motion-duration-bumper-fade` | `300ms` | Bumper fade in/out. |
| `--pl-motion-ease-video` | `linear(…)` | The brand video easing. |

The easing is the **exact `easeInOutCubic`** over a finite, clamped progress `u ∈ [0, 1]`:

```
E(u) = 4·u³                for u < 0.5
     = 1 − (−2u + 2)³ / 2  for u ≥ 0.5
```

`--pl-motion-ease-video` is a CSS `linear()` **approximation** of that exact curve, serialized from 65 uniform samples (≤ 4e-4 error, exact `0`/`1` endpoints). It is deliberately a `linear()`, never a `cubic-bezier()` lookalike. The exact curve is `videoEase(u)` from `@protolabsai/design/video`; use it for runtime/JS-driven motion, and the `linear()` token for CSS.

Reference values at the five pinned progresses:

| `u` | `E(u)` | Edge X (at W = 2560) |
|---|---|---|
| 0 | 0 | 0 |
| 0.25 | 0.0625 | 160 |
| 0.5 | 0.5 | 1280 |
| 0.75 | 0.9375 | 2400 |
| 1 | 1 | 2560 |

## Edge Sweep geometry

On a W×H canvas (logical **2560×1440**), at progress `u`:

- **Both shots are stationary.** Nothing translates — the clip edge moves.
- The clip edge sits at `x = W · E(u)`.
- Shot B is revealed under the half-open clip `[0, W·E) × [0, H)`.
- A thin **opaque leading band** precedes the edge: `[max(0, W·E − W/80), W·E)`. Its width is `W/80` = **32 px** at 2560. The band exists **only on the open interval** `0 < u < 1`.
- **Endpoints carry no band and no partial reveal:** `u = 0` is A-only (edge at 0); `u = 1` is B-only (edge at W).

A rasterizer samples at pixel centers over half-open intervals: the pixel in column `px` shows B iff `px + 0.5 < W·E`.

## Bumper fade

The fade is a straight opaque-shot cross-dissolve of the two shots:

```
C = (1 − E)·A + E·B
```

Because both shots are opaque and the blend is a convex combination, `C` stays between `A` and `B` at every `u` — there is **no dark dip**, no fade-to-black midpoint. The fade is restricted to the two boundaries named above; it is not a signature motion and is never used for a montage beat.

## Final-caption hold

Before the outgoing Edge Sweep of the outro begins, content's **final caption must be fully readable for at least 4 seconds** — `minReadableSeconds = 4`, i.e. **`ceil(4 · p / q)` frames** at a rate `p/q`.

This hold is measured on clean, fully-opaque, non-transitioning caption frames **only**:

- It is **before** the outgoing sweep (`beforeOutgoingSweep: true`).
- It **excludes any overlap with the transition** (`noTransitionOverlap: true`).
- It **excludes partial-fade frames** — a frame where the caption is mid-dissolve or being swept does not count toward the four seconds.

| Rate | `ceil(4·p/q)` readable frames |
|---|---|
| 24 | 96 |
| 30 | 120 |
| 60 | 240 |

Fractional broadcast rates round up the same way: 23.976 (24000/1001) → 96, 29.97 (30000/1001) → 120, 59.94 (60000/1001) → 240.

## Frame quantization & constant frame rate

Frame rate is an exact rational `{p, q}` of positive integers, so fractional broadcast rates stay exact rather than lossy floats:

| Name | `{p, q}` |
|---|---|
| 24 | `{24, 1}` |
| 30 | `{30, 1}` |
| 60 | `{60, 1}` |
| 23.976 | `{24000, 1001}` |
| 29.97 | `{30000, 1001}` |
| 59.94 | `{60000, 1001}` |

- **Frame count** for a duration `D` ms: `N = max(1, floor(D·p / (1000·q) + 0.5))` — nearest whole frame, never below one.
- **Progress samples** of an N-frame transition: `u = k/N` for `k = 0 … N−1`.
- **Endpoint ownership:** the incoming shot A owns `k = 0` (`u = 0`); the outgoing endpoint `u = 1` is **not** emitted — the next segment's shot B owns it as its own frame 0. Consecutive segments never duplicate a boundary frame.

Frame-count examples:

| Transition | 24 | 30 | 60 |
|---|---|---|---|
| Edge Sweep (600 ms) | 14 | 18 | 36 |
| Bumper fade (300 ms) | 7 | 9 | 18 |

Raster rules: pixel-center sampling, half-open intervals, `source-over` compositing in encoded sRGB.

## Reduced motion

Under `prefers-reduced-motion: reduce`, **both** transitions — the Edge Sweep *and* the bumper fade — become **hard cuts**. No alpha, no spatial animation.

- **The edit schedule is retained.** The segment interval (`N` frames) is kept; only the motion inside it is dropped. The cut lands at `ceil(N/2)`.
- Frames before the cut hold shot A; frames at and after it hold shot B.
- For odd `N`, shot A gets the extra frame. For `N = 1`, the lone frame is A (B owns the next segment).

This keeps a reduced-motion render frame-aligned with the full-motion render — same number of frames per segment, same boundaries — so captions, audio, and downstream edits stay in sync.

## Capture & production rules

- **Controlled, static bumper capture.** Capture the splash/bumper by host-mounting the design system's [`Splash`](../../packages/ui/src/splash.tsx) as a **controlled, static** overlay — omit `holdMs` (so it never self-dismisses) and omit `once`. Do **not** drive capture off the live self-dismiss timer, and **do not use a `navigator.webdriver` hack** to gate it. (`Splash`'s built-in `once`/automation skip is a runtime concern for apps and is untouched by this recipe; capture simply doesn't opt into `once`.) The adjacent Storybook gallery — **Storybook → Components → Splash** — renders exactly these controlled, non-autoplay recipe frames on the real `Splash`/`BootGate` APIs.
- **Deterministic, offline capture.** Fix the canvas at **2560×1440**, self-host the fonts (no network at capture time), draw colors from the tokens, and honor reduced motion. A capture run is reproducible: same inputs → same frames.
- **Approved assets & clear space.** Use only the approved marks from `@protolabsai/design/assets/*` and the brand type (Geist / Geist Mono). The wordmark is sacred — `protoLabs.studio`, lowercase `p`, capital `L`, the dot is part of the mark; never stretch, rotate, or recolor it. Keep the minimum clear space from [visual-identity](visual-identity.md#usage-rules) (the icon's rounded-square radius width).
- **Safe bands & readability.** Keep captions and the title card inside title-safe and action-safe margins, and the final caption fully readable for the full hold above.
- **White-label tokens.** Every color role is a `--pl-color-*` semantic token (`bg`, `bgRaised`, `fg`, `fgMuted`, `accent`, `accentFg`, `fgOnAccent`, `border`), so a white-label consumer re-skins the bookends by overriding tokens — the geometry and routing are unchanged. The manifest also carries a deliberately **synthetic, non-purple** test palette (orange/cyan/green on teal) so a reference fixture can never be mistaken for the live brand, and so no contrast check silently rides on an arbitrary white-label text color.
- **Endpoint ownership.** Author each segment to own its own frame 0 and leave the shared boundary frame to the next segment (see above) — no duplicated boundary frame between segments.

## Reference assets

`@protolabsai/design/video/frames.svg` is a generated atlas of **30** stable-id `<symbol>`s — `edge` + `fade` × `dark` / `light` / synthetic-`test` palette × the five reference progresses `u ∈ {0, 0.25, 0.5, 0.75, 1}`. Each symbol is a logical 2560×1440 viewBox of **font-independent abstract artwork** — pure geometry, no `<text>`, no font references, no invented logo — so the still reads the sweep reveal and the dissolve without pulling a typeface. Symbol ids are stable, e.g. `edge-dark-u000`, `fade-test-u050`. Consumers `<use>` a symbol by id; nothing renders at the atlas root.

The machine manifest `@protolabsai/design/video.json` carries the same frames plus the exact easing, geometry, routing, quantization, reduced-motion schedule, and token-resolved color roles — everything on this page, in data form. Both files are a **deterministic rebuild** of `src/video.js`; they cannot drift from the arithmetic.

## What this contract is not

- **No third motion.** Only the Edge Sweep (signature) and the bumper fade (restricted) exist.
- **No fade outside the two boundaries.** The bumper fade is legal only on `splash→title` and `bumper→endcard`.
- **No reveal / seam / portal construct.** There is no third transition and no reveal-, seam-, or portal-type token, geometry, section, alias, or asset of any kind — none exists in the package, and none should be added.
- **No autoplay and no runtime video component.** The design system ships the pattern, the pure contract, and the motion tokens — not a player.
- **No contrast or pixel-diff claim.** The manifest documents a rasterizer AA tolerance ("within one output pixel of the analytic boundary, for the same fixture and engine") and sets `wholeImagePass: false`; **this doc asserts no AA pass, no contrast (AA) pass on any palette, and no whole-image pixel-diff was run.** The numbers here are the generated foundation's own values.

## See also

- [Visual identity](visual-identity.md) — logo, color, typography, and the general motion rules.
- **Storybook → Components → Splash** — the adjacent recipe gallery, on the real `Splash` / `BootGate` APIs.
- [`@protolabsai/design`](../../packages/design-system/) — the package that ships the contract and tokens.
