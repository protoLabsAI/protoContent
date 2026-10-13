# @protolabsai/design

The protoLabs.studio brand, as code. One canonical token set → CSS custom properties, a Tailwind preset, and the brand assets. Every studio site consumes this so the brand can't drift across surfaces.

Source of truth for the *values*; [`docs/reference/visual-identity.md`](../../docs/reference/visual-identity.md) is the source of truth for the *rules* (when to use what, what we don't do).

## Install

```bash
pnpm add @protolabsai/design
```

(Workspace-internal today; published to GitHub Packages when a non-monorepo site needs it.)

## Use it

**Plain CSS** (the marketing site, any framework) — import the bundle once at the root. It sets the `--pl-*` custom properties and base element styles:

```css
@import "@protolabsai/design/css";
```

Then reference tokens anywhere:

```css
.card {
  background: var(--pl-color-bg-raised);
  border: var(--pl-border-width) solid var(--pl-color-border);
  border-radius: var(--pl-radius);
}
```

**Tailwind** — add the preset; utilities like `bg-bg`, `text-fg-muted`, `rounded`, `font-mono`, `shadow-glow`, `bg-brand-gradient` resolve to the locked values:

```js
// tailwind.config.js
module.exports = { presets: [require("@protolabsai/design/tailwind")] };
```

**Tokens in JS/TS** — for anywhere you need the raw values (OG images, canvas, emails):

```js
import { tokens } from "@protolabsai/design/tokens";
tokens.color.brand.lavender; // "#9b87f2"
```

## Vega-Lite theme

`@protolabsai/design/vega` renders [Vega-Lite](https://vega.github.io/vega-lite/) charts in the brand palette, from the same tokens — so a chart in chat, in the console, and in an OG image all read identically. It's a **pure** module: no DOM, no `getComputedStyle`. Live values come from the caller's `--pl-*` token snapshot; the defaults come from `tokens.js`.

```js
import { vegaTheme, vegaTooltipTheme } from "@protolabsai/design/vega";
import vegaEmbed from "vega-embed";

// `snapshot` is a flat { "--pl-color-bg": "...", ... } map of the live theme.
vegaEmbed(el, spec, {
  config: vegaTheme(snapshot, { mode }),         // mode: "dark" | "light"
  tooltip: { theme: vegaTooltipTheme(snapshot) }, // "dark" | "light" from the ground
});
```

Exports:

| Export | What |
|---|---|
| `vegaTheme(tokens?, { mode? })` | The wrapper most callers want. Builds the DS defaults for `mode` (`"dark"` default), overlays your snapshot, returns a Vega-Lite `config`. |
| `buildVegaConfig(tok)` | The self-contained core: a flat `--pl-*` map in, a `config` out. |
| `vegaTooltipTheme(tok)` | `"dark"` \| `"light"` from the luminance of `--pl-color-bg` (parses hex / `rgb()` / `oklch()`); `"dark"` if unparseable. |
| `VEGA_THEME_TOKENS` | Frozen list of the `--pl-*` names the config reads — the snapshot's input contract. |

**Vendoring into a sandbox.** `buildVegaConfig` is written to be fully self-contained — no imports, no module-scope references, plain ES2017. A CSP-locked sandbox with no module loader (the artifact shell) can inline it verbatim with `buildVegaConfig.toString()` and call it on a token snapshot pushed in by message. Keep it that way: don't reach out to module scope from inside it.

**oklch → hex for ramps.** Categorical colours stay as token strings (`oklch()` paints fine in SVG). But Vega interpolates sequential/diverging scales with d3-color, which can't parse `oklch()` — so `range.ramp` / `heatmap` / `diverging` stops are converted to sRGB `#rrggbb` inside `buildVegaConfig`. (These ramps are derived for now, operator decision (a) on #571; designed ramp tokens land in #579.)

**What a spec must NOT set** — so it inherits the theme instead of fighting it, leave these out of your Vega-Lite spec:

- colour / fill / stroke values on marks, encodings, or conditions;
- `scale.range` or `scale.scheme` on a colour encoding (the theme supplies `category` / `ramp` / `diverging`);
- `font`, `background`, or a top-level `config` block (vega-embed merges a spec's `config` *over* this one, so any key you set there wins — and drifts from the brand).

**Assets** — logos, icon treatments, banner, favicon:

```
@protolabsai/design/assets/protolabs-icon-outline.svg
@protolabsai/design/assets/readme-banner.png
```

`assets/` is the **one source of truth** for the brand marks, same as `src/tokens.js`
is for the values. A browser can't load a favicon from `node_modules`, so each
surface needs the mark in its own served dir — but those copies are *generated, not
committed*. This package ships a bin, **`protolabs-sync-assets`**, that copies from
`assets/` into the served dirs a repo declares; the copies are gitignored, so there's
nothing to drift. Recolor/replace a mark **here**, re-sync, and every surface follows.

The fleet pattern — any repo consuming this package:

1. Add a `brand-assets.config.json` at the repo root mapping surfaces → dest dirs:
   ```json
   {
     "surfaces": {
       "docs": { "docs/public": { "protolabs-icon-outline.svg": "protolabs-icon-outline.svg" } },
       "gallery": { "docs/assets/brand": "*" }
     }
   }
   ```
   A map of `"*"` mirrors every asset (for a GitHub-rendered gallery, kept committed).
2. Prefix builds with the sync: `"docs:build": "protolabs-sync-assets docs && vitepress build docs"`.
3. Gitignore the generated served copies; for a committed mirror, guard it in CI with
   `protolabs-sync-assets gallery && git diff --exit-code -- <dir>`.

The bin finds the config by walking up from cwd, so it works from the repo root or a
nested app's `prebuild`. See this repo's `brand-assets.config.json` for a live example.

**Fonts** — Geist + Geist Mono (self-host or):

```html
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet" />
```

## Type scale

A theme-invariant type scale (size doesn't vary by theme, so it lives in `tokens.font.size` only) ships as `--pl-font-size-*` custom properties. Reach for the nearest step instead of inventing an ad-hoc size:

| Token | Value | When |
|---|---|---|
| `--pl-font-size-3xs` | 10px | Tiny metric tags / counters. |
| `--pl-font-size-2xs` | 11px | Mono labels / captions. |
| `--pl-font-size-xs` | 12px | Dense UI — table cells, secondary rows, badges. |
| `--pl-font-size-sm` | 13px | Default console body / list rows. |
| `--pl-font-size-base` | 14px | Body / prose — the anchor, equal to `--pl-font-base-size`. |
| `--pl-font-size-lg` | 16px | Section titles. |
| `--pl-font-size-xl` | 18px | Panel / page headings. |
| `--pl-font-size-display` | 28px | Single-value readouts only (pairing codes, big metrics). Never body text or headings. Pair with `--pl-font-mono` for codes. |

```css
.metric-tag { font-size: var(--pl-font-size-3xs); }
```

In Tailwind, the base step is available as the `text-base` utility (`14px`, from `tokens.font.baseSize`). See [`docs/reference/visual-identity.md`](../../docs/reference/visual-identity.md) for the full usage rules.

## What's in the box

| Path | What |
|---|---|
| `src/tokens.js` | **The source of truth.** Edit here. |
| `dist/tokens.css` | Generated `--pl-*` custom properties. |
| `dist/tokens.json` | Generated token tree (preset + tooling read this). |
| `css/base.css` | Reset + element defaults built on the tokens. |
| `css/index.css` | The bundle (`tokens.css` + `base.css`). |
| `tailwind/preset.cjs` | Tailwind theme mapping. |
| `assets/` | Logos, icon treatments, banner. The favicon/in-app mark is `protolabs-icon-outline.svg` (transparent ground). |

## Changing a token

Edit `src/tokens.js`, then regenerate — never hand-edit `dist/`:

```bash
pnpm --filter @protolabsai/design build
```

The generated CSS + JSON are committed so consumers don't need a build step. Keeping `dist/` generated (not authored) is the anti-drift guarantee: the CSS the sites use and the values the preset reads come from the same object.

## Locked values (2026-05-29)

Where the spec (`visual-identity.md`) and the shipped site (`styles.css`) disagreed, the **shipped site won**: `4px` radius, `#0a0a0c` ground, `#ededed` foreground, bordered (not filled) primary buttons. Status colors are low-chroma OKLCH. Dark-first; the gradient swaps to a saturated variant under `prefers-color-scheme: light`. Full rationale in `visual-identity.md` and `foundation.md` §13.

> When in doubt: make it grayer and smaller.
