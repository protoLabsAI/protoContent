# Visual identity

The locked visual contract for protoLabs.studio. Source of truth for the **rules** — logos, color, typography, motion, usage.

> The token **values** are generated from [`@protolabsai/design`](../../packages/design-system/) (`src/tokens.js`) — that package is the machine source of truth consumed by every site (CSS custom properties + Tailwind preset + assets). This doc governs *when to use what* and *what we don't do*; the package governs the exact values. If a value here ever disagrees with the package, the package wins. Locked 2026-05-29: where this doc and the shipped site disagreed, the shipped site won (4px radius, `#0a0a0c` ground, `#ededed` foreground, bordered primary buttons).

> Note on lineage: this reference reflects the actual deployed brand as of 2026-05-20 (artwork in `docs/assets/brand/`, colors in production at `protolabs.studio` and `protolabs-icon.svg`). The token table in `reference/foundation.md` §13 originally documented a Linear-style indigo at hue 265 (`#5E6AD2`) — that was the **UI-system token** carried from the legacy automaker design philosophy. The **brand** uses the violet shipped in the actual logos. When the two disagreed, the deployed artwork won. Foundation §13 has been updated to match.

## Logo

The wordmark + bot icon is the primary mark.

![protoLabs wordmark](../assets/brand/protolabs-logo.svg)

Files in `docs/assets/brand/`:

| File | Size | Use |
|---|---|---|
| [`readme-banner.png`](../assets/brand/readme-banner.png) | 1250×333 | **GitHub README banner — current.** Neon-glow icon + `protoLabs` wordmark on dark ground. Use at the top of public repos. (Replaces `readme-banner.svg` below as the active banner.) |
| [`protolabs-icon-neon.png`](../assets/brand/protolabs-icon-neon.png) | 945×945 | **Current icon — neon-violet treatment.** Robot mark with violet glow on dark. Use for app icons, social avatars, anywhere a single square mark is needed at substantial size. |
| [`protolabs-icon-outline.svg`](../assets/brand/protolabs-icon-outline.svg) | 256×256 | **Face-only treatment.** Just the robot in violet strokes — no frame, no fill, transparent background. Sits as a figure on whatever ground the page provides. Use inline with text, on colored grounds, and anywhere a chip would feel heavy. |
| [`protolabs-logo.svg`](../assets/brand/protolabs-logo.svg) | 400×80 | **Wordmark — legacy flat treatment.** Wordmark + icon at small horizontal sizes (nav, business-card, signature). Kept for the cases where the neon glow would be heavy. |
| [`readme-banner.svg`](../assets/brand/readme-banner.svg) | 1200×330 | **Legacy GitHub README banner** (flat treatment, no glow). Superseded by `readme-banner.png` above; kept for fallback. |

### Which mark goes where

- **Public repo README → `readme-banner.png`.** The neon banner is the current studio mark for repo tops.
- **App icon / social avatar / discord webhook avatar → `protolabs-icon-neon.png`** (945×945; or downscaled). Looks sharpest at ≥128px.
- **In-app nav + favicon + inline-with-text → `protolabs-icon-outline.svg`** (face-only, violet strokes, transparent ground). Scales cleanly from 16px (favicon) up through nav heights (~22px) and into body text without losing detail. Pair with the wordmark text rendered as HTML alongside (don't bake the wordmark into the image at these sizes).
- **Print / business-card / signoff line → `protolabs-logo.svg`** (flat wordmark+icon combo) at moderate size.

The neon treatment is the *current brand mark* at moderate-to-large sizes; the outline treatment is the small-size and content-adjacent sibling — same mark, no visual weight, scales clean from 16px and sits next to text. The flat wordmark (`protolabs-logo.svg`) covers small horizontal lockups (nav, signature).

Two weights, one mark:

| Weight | Background | Robot | When |
|---|---|---|---|
| Neon | filled with glow | violet mark on dark, with halo | large-format brand presence |
| Outline-only | transparent | violet strokes | inline-with-text, favicon, small sizes |

(There is no solid-violet-background / white-mark icon variant — that asset doesn't exist and isn't used.)

### Usage rules

- **Never deform the wordmark.** `protoLabs.studio` — lowercase `p`, capital `L`, the dot is part of the mark, not punctuation. Same rule for the SVG: do not stretch, rotate, or recolor.
- **Recolor only the icon background**, and only when there's a compelling reason. The brand accent is lavender `#9b87f2`. *The SVG assets in `docs/assets/brand/` are recolored to lavender; the raster PNGs (`protolabs-icon-neon.png`, `readme-banner.png`) still bake the legacy violet `#7c3aed` and need regeneration from source — until then those raster marks lag the token.*
- **Padding.** Minimum clear space around the mark equals the width of the icon's rounded-square radius (14px in the 400×80 SVG, scale proportionally).
- **Dark backgrounds preferred.** The mark was designed for `#09090b` (zinc-950) ground. On light backgrounds it still works but verify legibility.

## Color

### Brand

| Token | Value | OKLCH | Use |
|---|---|---|---|
| **Brand lavender** | `#9b87f2` | `oklch(0.70 0.158 290)` | The brand accent. Icon background + the tagline gradient + brand moments. **Not** primary-button fills — buttons ship as a strong border (brand restraint); the lavender stays reserved. |
| **Brand lavender light** | `#b8a6f5` | `oklch(0.77 0.118 293)` | Hover states, link-lift on dark grounds. |
| **Brand indigo** | `#6366f1` | `oklch(0.59 0.207 277)` | Gradient end, secondary accent. |
| **Brand indigo bright** | `#818cf8` | `oklch(0.68 0.149 279)` | Gradient midpoint. |

### Brand gradient

```css
background: linear-gradient(135deg, #9b87f2 0%, #818cf8 50%, #6366f1 100%);
```

Used for hero text fills and large-format brand moments. Not for UI chrome. The 135° angle goes from lavender (top-left) through indigo (middle) to deeper indigo (bottom-right).

### Brand glow

```css
box-shadow: 0 0 80px rgba(155, 135, 242, 0.08);
```

Subtle lavender halo for hero containers, cards on dark grounds, brand moments. Never on dense UI — it adds visual noise.

### Ground

| Token | Value | Use |
|---|---|---|
| **Ground** | `#0a0a0c` | Default dark background. Body backgrounds, hero sections. |
| **Foreground** | `#ededed` | Default body text on dark ground. |
| **Surface raise** | `#131316` | Cards, slight elevation above ground. |
| **Border** | `rgba(255,255,255,0.08)` — strong `0.18` | Subtle dividers (1px, not 2px). Strong variant for buttons + emphasis. |

### Status colors

Low-chroma, never neon. Same hues across light/dark, lightness adjusted.

| Token | Hue | Use |
|---|---|---|
| **Success** | 145 | Done, passed, connected. |
| **Warning** | 75 | In progress, attention. |
| **Error** | 25 | Failed, blocked, danger. |
| **Info** | 230 | Review, informational. |

Status backgrounds at 15-20% opacity. Never use status colors for decoration — they mean something.

## Typography

| Token | Family | Weight stops | Use |
|---|---|---|---|
| **Sans** | `Geist` | 300, 400, 500, 600, 700 | Body, UI, headings. |
| **Mono** | `Geist Mono` | 400, 500 | Code, accents, metric tags. |

```html
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet" />
```

Base size: **14px** (`0.875rem`). Tools-grade density.

### Type scale

Theme-invariant steps — size doesn't change between light and dark, so the scale lives in `tokens.font.size` only and ships as `--pl-font-size-<step>` custom properties. Pick the **nearest step**; no half-pixel values and no ad-hoc font sizes — if a size isn't on this ladder, round to the closest step rather than inventing a new one.

| Token | Value | When to use |
|---|---|---|
| `--pl-font-size-3xs` | 10px | Tiny metric tags / counters. |
| `--pl-font-size-2xs` | 11px | Mono labels / captions. |
| `--pl-font-size-xs` | 12px | Dense UI — table cells, secondary rows, badges. |
| `--pl-font-size-sm` | 13px | Default console body / list rows. |
| `--pl-font-size-base` | 14px | Body / prose (= `--pl-font-base-size`). |
| `--pl-font-size-lg` | 16px | Section titles. |
| `--pl-font-size-xl` | 18px | Panel / page headings. |
| `--pl-font-size-display` | 28px | Single-value readouts only (pairing codes, big metrics). Never body text or headings. Pair with `--pl-font-mono` for codes. |

Text hierarchy (dark mode):

| Level | Token | Lightness | Use |
|---|---|---|---|
| Primary | `--foreground` | 0.93 | Body text, headings. |
| Secondary | `--foreground-secondary` | 0.65 | Labels, descriptions. |
| Muted | `--foreground-muted` | 0.50 | Placeholders, disabled text. |

## Geometry

### Border radius

The radius scale reads engineered — small, deliberate steps, nothing bubbly. Ships as `--pl-radius*` custom properties (theme-invariant).

| Token | Value | Use |
|---|---|---|
| `--pl-radius` | 4px | Base — controls, inputs, chips, most surfaces. |
| `--pl-radius-md` | 6px | Cards and panels needing slightly softer corners. |
| `--pl-radius-lg` | 8px | Dialogs, drawers, popovers. |
| `--pl-radius-xl` | 12px | **Large overlays only** — full-screen sheets, the launcher panel. |
| `--pl-radius-pill` | 999px | Badges, avatars, pills. Never on rectangles. |

**Locked rule:** never 0 (harsh); 12px only as `--pl-radius-xl` on large overlays; nothing above 12px except the pill.

Off-scale radii snap to the nearest token — don't invent a value:

| Wanted | Snap to |
|---|---|
| 2px / 3px / 5px | `--pl-radius` |
| 7px | `--pl-radius-md` or `--pl-radius-lg` |
| 9px / 10px | `--pl-radius-lg` |
| 999px | `--pl-radius-pill` |

### Spacing

4px grid with three half-steps that fill the gaps that kept forcing off-scale one-offs: 2 (`--pl-space-0_5`), 4, 6 (`--pl-space-1_5`), 8, 10 (`--pl-space-2_5`), 12, 16, 20, 24, 32, 48.

3/5/7/9/14px are ruled out — snap to the nearest step (3→2|4, 5→4|6, 7→6|8, 9→8|10, 14→12|16).

### Measure (widths)

Theme-invariant max-widths for columns and text (`--pl-measure-*`).

| Token | Value | Use |
|---|---|---|
| `--pl-measure-narrow` | 288px | Narrow columns: list or sidebar columns, in-list empty states, compact cards. |
| `--pl-measure-base` | 480px | Readable text column at the 14px base size (about 65 characters), dialogs, form columns. |
| `--pl-measure-wide` | 720px | Wide reading column, long-form content. |

**Rule:** build column and text max-widths from `--pl-measure-*`, never from `calc()` on a `--pl-space-*` token; padding and gaps stay on the spacing scale.

### Borders & density

- **Borders:** 1px solid, low contrast. Shadows reserved for popovers, command palette, toasts.
- **Density:** compact — rows 32-36px, card padding 12-16px. Power-user tooling.

## Motion

| What | Duration | Easing |
|---|---|---|
| Hover | 150ms | ease |
| Page transitions | 200ms | ease |
| Theme switch | 400ms | ease |
| Loading | 1000ms | linear |
| Status pulses | 2000ms | ease-in-out |

**No bounce, no spring, no overshoot.** Professional tools don't bounce. `prefers-reduced-motion: reduce` disables non-essential animation.

### Video bookends

The brand's intro/outro video recipe — **protoLabs bookends v1** (one signature Edge Sweep, the restricted bumper fade, 600/300 ms and the brand video easing) — is documented separately in [brand-video.md](brand-video.md). The motion tokens (`--pl-motion-duration-shot`, `--pl-motion-duration-bumper-fade`, `--pl-motion-ease-video`) and the pure contract ship from [`@protolabsai/design`](../../packages/design-system/); the adjacent Storybook recipe gallery lives under **Components → Splash**.

## Theming & white-label

The token **values** are the swap point — every surface is a `--pl-color-*` custom property, so a theme is just a different set of values. (Added 2026-06-09.)

**Light mode.** Light values ship in `@protolabsai/design`; the visitor's **OS preference drives it** (`@media (prefers-color-scheme: light)`), and **every surface inherits it — apps and marketing alike**. Marketing used to pin `data-theme="dark"`; that was reversed, and protolabs.studio, agent.protolabs.studio and joshmabry.dev all follow the reader's OS (confirmed 2026-08-14). A surface that ships a theme *picker* still forces a mode with `data-theme="light" | "dark"`, which beats the media query on specificity — see `applyMode` in `@protolabsai/ui` `theming.tsx`. It's a designed light theme, not an invert: **lavender leads on dark, indigo leads on light** — the interactive accent becomes indigo `#6366f1` (fills) / indigo-deep `#4f46e5` (links, accent text) on light, because lavender fails AA on white; cards become the *lightest* surface (raised > ground flips); surfaces are cool-neutral to match the cool-purple brand; status hues drop in lightness.

The brand palette carries a light / base / deep step per anchor — `--pl-color-brand-{lavender,indigo}-{light,,deep}` — and the deep steps (`#5b3fc9`, `#4f46e5`) clear AA on white.

**White-label.** Our values are the default; a consumer re-skins by overriding the `--pl-color-*` tokens (especially `--pl-color-accent`, `--pl-color-bg`, `--pl-color-fg`) under their own scope. The brand stays at the forefront because the defaults are ours and overriding is opt-in.

**Semantic tokens that components key off** (never literal colors, so a swap restyles everything for free): surfaces `--pl-color-bg` / `-raised` / `-subtle` / `-hover` / `-inset` / `--pl-color-overlay`; text `--pl-color-fg` / `-muted` / `-subtle` / `-on-accent`; lines `--pl-color-border` / `-strong`; interactive `--pl-color-accent` / `-hover` / `-fg` / `--pl-color-focus`; status `--pl-color-status-{success,warning,error,info}`. The **brand marks** (`--pl-color-brand-lavender` etc.) are theme-invariant.

## What we don't do

- No gradients on UI chrome — gradients live on hero text and brand moments only.
- No glass morphism (backdrop-blur) on UI surfaces. Solid colors, 1px borders.
- No high-chroma neutrals. Gray means gray (chroma < 0.01).
- No decorative shadows on flat content.
- No emoji as decoration (the brand has banned this at the lexicon level — see [reference/foundation.md §8](foundation.md)).
- No mascots in brand surfaces (P6 — de-center the founder; mascots are anti-de-centering).
- No rounded-full on rectangles — `--pl-radius-pill` (999px) is for badges and avatars only.

## When in doubt

> "Make it grayer and smaller."

(Carried verbatim from the legacy `automaker/docs/internal/dev/design-philosophy.md` — still the right answer.)
