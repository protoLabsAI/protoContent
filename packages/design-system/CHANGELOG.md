# @protolabsai/design

## 0.15.0

### Minor Changes

- 486b14f: Add theme-invariant measure (width) tokens for max-widths of columns and text: `--pl-measure-narrow` (288px — list/sidebar columns, in-list empty states, compact cards), `--pl-measure-base` (480px — readable ~65ch text column at the 14px base size, dialogs, form columns) and `--pl-measure-wide` (720px — wide reading column, long-form content). `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the new vars.

## 0.14.2

### Patch Changes

- 46e61dc: Add `--pl-color-status-warning-fg` (`status.warningFg`), a text-tone warning token that clears WCAG AA body-text contrast (≥4.5:1 on bg and bg-raised). Light: `oklch(0.52 0.11 94)` (5.50:1 on `#ffffff`, 5.13:1 on `#f6f7f9`); dark: `oklch(0.78 0.12 75)` (9.12:1). `--pl-color-status-warning` is unchanged — it stays the non-text accent for dots, borders, and badge tints. `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the new var.

## 0.14.1

### Patch Changes

- 67ba0e0: Ship the MIT `LICENSE` file in the repo root and in each published package tarball (`@protolabsai/ui`, `@protolabsai/ui-css`, `@protolabsai/design`). The manifests already declared `"license": "MIT"` but shipped no license text, so downstream bundles could not satisfy MIT's notice requirement. No code, token, or CSS changes.

## 0.14.0

### Minor Changes

- 3f9ea1f: Add the pure video contract and generated reference frames for the protoLabs bookends (protoLabs bookends v1, #606 slice 2). A new renderer-independent `src/video.js` — no DOM/React/ffmpeg — reuses the canonical easing and 600/300ms durations from `src/video-motion.js` (never re-derived) and exposes the exact edge-sweep geometry (x = W·E(u), stationary shots, the half-open [0,W·E) reveal clip and W/80 opaque leading band), the opaque-shot bumper-fade dissolve C = (1−E)·A + E·B, the frame quantization (N = max(1, floor(Dms·p/1000q + 0.5)), u = k/N), reduced-motion cut (ceil(N/2)), and the named routing profile (`protolabs.bookends`/1): one signature transition (edge-sweep) with the fade restricted to the splash→title and bumper→endcard boundaries.

  `scripts/build.mjs` now GENERATES `dist/video.json` (the machine-readable manifest — schema/protocol/profile, easing, geometry, routing, quantization, reduced, token-resolved color roles, and the exact u 0/.25/.5/.75/1 → edge X 0/160/1280/2400/2560 and fade E 0/.0625/.5/.9375/1 reference table) and `dist/video-frames.svg` (a 30-symbol reference atlas: edge + fade × dark/light/synthetic-test, each a stable-id logical 2560×1440 symbol of font-independent abstract artwork). The package adds `./video`, `./video.json`, and `./video/frames.svg` exports. Additive only — no existing token, CSS, or component behavior changes, and nothing consumes the contract at runtime yet.

- ef41b9e: Add the video-bookend motion-token foundation (protoLabs bookends v1, #606 slice 1). Three additive canonical tokens ship: `--pl-motion-duration-shot` (600ms), `--pl-motion-duration-bumper-fade` (300ms), and `--pl-motion-ease-video` — a CSS `linear()` easing serialized from 65 uniform samples of the exact easeInOutCubic. A new pure, acyclic `src/video-motion.js` is the single source for the easing: `videoEase(u)` is the exact finite-clamped runtime curve, and the emitted `linear()` is a faithful approximation of it (≥ 8-dp stops, exact 0/1 endpoints, ≤ 4e-4 error), never a cubic-bezier lookalike. Existing UI motion and all other tokens are unchanged; the new durations/easing are theme-invariant and have no renderer consumer yet (that lands in a later slice). The published `@protolabsai/ui` plugin-kit.css (the no-build DS bundle, which inlines the design tokens) is regenerated so its `--pl-*` set stays in sync — a patch-level additive change, no component behavior touched.

## 0.13.0

### Minor Changes

- ed4c907: Add the static 28px display font-size token and text-ui-display Tailwind utility for single-value readouts. Document its restricted usage and show a monospace pairing-code example in Foundations.

### Patch Changes

- 243fdcc: Lower the Vega axis label limit to 120 pixels so category labels take less space in narrow charts. Keep a static limit for consistent behavior across single and composed views.

## 0.12.0

### Minor Changes

- aabf6d3: Add `@protolabsai/design/embed` — the base layer for handing the host theme into a sandboxed frame as literal values. `EMBED_TOKENS` is the frozen, sorted list of `--pl-*` names (colour palette, type scale, radius and spacing scales, chart._ included) generated from the token tree via `flatten()` — a superset of the protoAgent artifact shell's hand-rolled `THEME_TOKENS`. `themeTokenSnapshot(el, names)` reads the live computed values off an element via `el.ownerDocument.defaultView` (no DOM at import time, SSR-safe), omitting empties and adding a `color-scheme` key. `snapshotToCss(snapshot, selector)` serialises a snapshot to a CSS rule, dropping any value containing `<`, `{`, `}` or `;` and any name that isn't a well-formed `--pl-_` custom property (frame-injection guard).
- 2af1a9d: Add `@protolabsai/design/vega` — a pure Vega-Lite chart theme derived from the DS tokens. `vegaTheme(snapshot, { mode })` returns a Vega-Lite `config`; `vegaTooltipTheme(snapshot)` picks the tooltip's dark/light skin from the ground's luminance (no DOM); `buildVegaConfig(tok)` is the self-contained core a CSP-locked sandbox can vendor via `toString()`; `VEGA_THEME_TOKENS` lists the `--pl-*` names it reads. Sequential/diverging ramps are emitted as sRGB hex so Vega's d3-color interpolator can read them.

## 0.11.0

### Minor Changes

- e840ba5: Add a radius scale beside the unchanged base `--pl-radius: 4px`: `--pl-radius-md` (6px, cards/panels), `--pl-radius-lg` (8px, dialogs/drawers/popovers), `--pl-radius-xl` (12px), and `--pl-radius-pill` (999px, badges/avatars/pills — never on rectangles). 12px is sanctioned only as `--pl-radius-xl` on large overlays (full-screen sheets, launcher panel). The Tailwind preset now exposes `borderRadius` `md`/`lg`/`xl`/`full` beside `DEFAULT`. Radius is theme-invariant — none of these vars appear in the light / `[data-theme]` blocks.
- 5835ac6: Add three spacing half-steps beside the unchanged integer ladder (1..12): `--pl-space-0_5` (2px, hairline/nudge — icon-to-text offsets, tight chip padding), `--pl-space-1_5` (6px, dense gaps), and `--pl-space-2_5` (10px, the rung between 8 and 12). The `_` in the var name is intentional — a custom-property name can't contain a dot. The Tailwind preset exposes these under the conventional dotted keys `0.5`/`1.5`/`2.5` (so `p-0.5`, `gap-1.5`, `mt-2.5` resolve), and every existing spacing key is preserved. Spacing is theme-invariant — none of these vars appear in the light / `[data-theme]` blocks.

  Deliberately NOT added: 3px, 5px, 7px, 9px, 14px. Snap to a neighbour instead — 3→2|4, 5→4|6, 7→6|8, 9→8|10, 14→12|16.

  `@protolabsai/ui` bumps because its committed no-build bundle `packages/ui/dist/plugin-kit.css` is regenerated to track the tokens, so consumers of that bundle gain the same three `--pl-space-*` vars (`@protolabsai/ui-css` moves with it via the `fixed` version group).

## 0.10.1

### Patch Changes

- 5de1c3f: Add a `"./package.json"` entry to the `exports` map so `require('@protolabsai/design/package.json')` and `require('@protolabsai/ui/package.json')` resolve. The exhaustive `exports` maps previously omitted it, making the manifest unreachable (`ERR_PACKAGE_PATH_NOT_EXPORTED`) — tooling that reads a dependency's own `package.json` now works.

## 0.10.0

### Minor Changes

- 9cdbba0: Add `--pl-font-size-*` type scale (3xs..xl = 10..18px).

  A theme-invariant type scale so consumers stop inventing their own: `3xs` 10px, `2xs` 11px, `xs` 12px, `sm` 13px, `base` 14px, `lg` 16px, `xl` 18px. Because size doesn't vary by theme, it lives in `tokens.font.size` only (not in `light`), and `size.base` is anchored at 14px to match the existing `--pl-font-base-size` — no existing token is renamed or re-valued.

### Patch Changes

- 4eca8bb: Tailwind preset: text-ui-3xs..text-ui-xl.

  The `theme.extend.fontSize` map now exposes the `tokens.font.size` type scale as `ui-3xs`, `ui-2xs`, `ui-xs`, `ui-sm`, `ui-base`, `ui-lg`, `ui-xl` (sourced from `dist/tokens.json`, so `text-ui-sm` etc. resolve to the locked 10..18px steps). The `ui-` prefix is deliberate: it never shadows Tailwind's default `xs`/`sm`/`lg`/`xl`, so existing consumers keep their current sizing. The existing `base` key is unchanged.

## 0.9.2

### Patch Changes

- 17a4f4e: Light mode: three token fixes so the stock light theme clears WCAG contrast. The ThemePanel rulebook now holds every theme to the same bar.
  - **Accent** `#6366f1` → `#6164ef` (`accent` and `focus`). White button text on the old fill was 4.47:1, just under AA; it is now 4.59:1. The change is L−.006 and reads the same. The brand mark `brand.indigo` stays `#6366f1`.
  - **Warning** `oklch(0.74 0.16 92)` → `oklch(0.645 0.132 94)`. The old yellow was 2.15:1 on `bg` and 2.31:1 on `bg-raised`, below the 3:1 that status dots, borders and badge tints need (WCAG 1.4.11). No brighter yellow reaches 3:1 on a near-white ground, so this is the lightest, most yellow gold that does: 3.08:1 on `bg`, 3.30:1 on raised. The hue moves toward yellow, away from brown.
  - **Info** `oklch(0.58 0.17 255)` → `oklch(0.58 0.133 240)`. The old info sat 22° of hue from the indigo accent at the same lightness, so an info badge read as an accent. It is now 37° clear, in line with the dark-mode info hue, at 3.93:1 on `bg`.

  `@protolabsai/vitepress-theme`'s hand-copied light block carries the same three values.

## 0.9.1

### Patch Changes

- 5688871: Correct the theming comments that still claimed marketing pins `data-theme="dark"`.

  Marketing was dark-locked once, but that was reversed and shipped — the changelog
  for the 10-starter-themes release already records "Marketing site and VitePress
  docs theme now follow OS `prefers-color-scheme` instead of being locked to dark",
  and `apps/payload/src/app/(frontend)/layout.tsx` has shipped a bare `<html lang="en">`
  since. The generator comments were never updated to match, so
  `@protolabsai/design`'s own emitted `dist/tokens.css` has been telling every reader
  to do the opposite of what the brand actually does — as did the flattened
  `@protolabsai/ui` `plugin-kit.css` that inlines it.

  Both comment sites in `packages/design-system/scripts/build.mjs` (the JSDoc
  theme-emission table and the emitted light-mode banner) now say what is true: OS
  preference drives light mode on every surface, apps and marketing alike, and the
  `[data-theme]` force is for surfaces that ship a theme picker — `applyMode` in
  `@protolabsai/ui` `theming.tsx`. `docs/reference/visual-identity.md` is corrected
  the same way.

  Comments only. `dist/tokens.json` is untouched and `dist/tokens.css` is otherwise
  byte-identical — same 67 vars and 33 light overrides, no token values changed.
  `plugin-kit.css` is regenerated so the bundle stays in sync.

## 0.9.0

### Minor Changes

- 9d77095: Add resolved-value exports for renderers with no CSS-variable layer:
  `brandGradientCss`, `brandGradientCssLight`, `brandGradientStops`, plus the
  `resolveTokenVars()` / `flatten()` / `kebab()` helpers they are built from.

  Server-side image renderers (Satori / `@vercel/og`) rasterize inline styles with
  no cascade and no custom properties, so they cannot read `var(--pl-*)` and have
  to bake in literal values. That made them the one surface the single-source
  guarantee did not reach — and they had already drifted to a pre-lavender
  `#a78bfa` lead. These exports derive the literals from the same token objects
  the CSS layer uses, so a brand change still lands in one edit.

  `flatten()`/`kebab()` move here from `scripts/build.mjs` (the emitted `--pl-*`
  vocabulary is a property of the token tree, not of the build script); the build
  now imports them. Generated `dist/tokens.css` and `dist/tokens.json` are
  byte-identical.

## 0.8.0

### Minor Changes

- e0158cd: Add `--pl-shadow-card`, a resting-card elevation shadow, alongside the existing lofted `--pl-shadow-popover` — turning "the one UI shadow" into a 2-step scale. Use `card` for an in-flow raised block that sits _in_ the document (report cards, system notes); `popover` stays for surfaces floating _over_ it (menus, dialogs, drawers, toasts). Themed for both light and dark. Closes #457.

## 0.7.2

### Patch Changes

- 575945d: Add `chart` color palette tokens: 8 categorical series (OKLCH, low-chroma, spanning distinguishable hues) plus `grid` and `axis` helpers for both dark and light grounds. Dark series anchor on brand lavender with luminance ≥ 0.65; light series use the same hues with lower luminance to read on white.

## 0.7.1

### Patch Changes

- 6a7664c: Brand gradient tokens (`gradient.brand` / `gradient.brandLight`) now derive from the `--pl-color-*` CSS variables instead of literal hex, so the splash/bumper wordmark and any brand-gradient surface follow the active theme (including agent-set accent themes) rather than staying locked to the default palette.

## 0.7.0

### Minor Changes

- 28eb226: Links: brand color + transparent-at-rest underline. The base `a` style now uses
  the brand lavender for color and draws the underline transparently at rest
  (revealed on hover) instead of a faint always-on underline. Links stay
  discoverable inline via color, the rest-state underline is gone fleet-wide, and
  the behavior matches `@protolabsai/vitepress-theme`. Consumers can drop local
  `a { text-decoration: none }` overrides.

## 0.6.0

### Minor Changes

- d1cbc61: Drop the flat-violet standalone-icon variants from the published assets: `protolabs-icon.svg`, `protolabs-icon-256.png`, `protolabs-icon-512.png`, `favicon.svg`. The standalone icon mark — favicon, in-app, inline-with-text — is now `protolabs-icon-outline.svg` on a transparent ground.

  Downstream `brand-assets.config.json` setups that synced `favicon.svg` should switch the source to `protolabs-icon-outline.svg`.

## 0.5.1

### Patch Changes

- 29ba44a: Add OS-adaptive light theme and 7 new theme presets.

  **@protolabsai/design**: fix two missing tokens — `--pl-space-5` (20px) and `--pl-font-weight-semibold` (600), both were referenced in `splash.css` with no definition.

  **@protolabsai/ui**: export `BUILTIN_PRESETS` and expand from 4 to 10 starter themes — Steel, Walnut, Midnight, Rose, Ocean, Stone Light, and Claudia (warm charcoal + coral accent, a tribute to Claude Code desktop). Marketing site and VitePress docs theme now follow OS `prefers-color-scheme` instead of being locked to dark.

## 0.5.0

### Minor Changes

- b6e8213: Widen the semantic token set for white-label theming, and add a **light mode**.

  **New semantic color tokens** (components key off these, never literal colors, so a theme swap restyles everything for free):
  - Interactive accent — `--pl-color-accent`, `--pl-color-accent-hover`, `--pl-color-accent-fg` (the white-label swap point; = brand lavender by default).
  - `--pl-color-focus` — focus-visible ring.
  - Text — `--pl-color-fg-subtle` (3rd tier), `--pl-color-fg-on-accent` (text on accent fills).
  - Surface — `--pl-color-bg-inset` (sunken: code wells, deep inputs).

  **Brand palette widened.** Each anchor now has a light / base / deep step: `--pl-color-brand-lavender-deep` (#5b3fc9) and `--pl-color-brand-indigo-deep` (#4f46e5) join the existing light/base steps.

  **Light mode.** A designed light palette (not an invert) ships alongside dark. The visitor's **OS preference drives it** (`@media (prefers-color-scheme: light)`) — apps inherit automatically. Explicit override via `:root[data-theme="light" | "dark"]` (beats the media query on specificity). **Marketing stays dark** by pinning `data-theme="dark"`. Design decisions: **lavender leads on dark, indigo leads on light** — the interactive accent becomes indigo `#6366f1` (fills) / indigo-deep `#4f46e5` (links/accent text) on light, since lavender fails AA on white; cards become the lightest surface (elevation flips); cool-neutral surfaces match the cool-purple brand; status hues darken for contrast. `color-scheme` is set so native controls/scrollbars match.

  **White-label.** Our values are the default; consumers re-skin by overriding `--pl-color-*` (esp. `--pl-color-accent` / `-bg` / `-fg`) under their own scope. Brand-marks (`--pl-color-brand-*`) stay theme-invariant.

  No breaking change — all existing tokens keep their names and dark values; this is purely additive plus the light/data-theme blocks.

## 0.4.0

### Minor Changes

- 8d73a36: Add app-grade component primitives (and the tokens they need) so studio dashboards stop hand-rolling the same chrome.

  **`@protolabsai/design` — new semantic surface/overlay tokens** (dark-first, authored semantically so a future light theme can reassign them without touching component CSS):
  - `--pl-color-bg-subtle` — one step above raised; table stripes, list hover targets.
  - `--pl-color-bg-hover` — interactive hover wash on raised/ground surfaces.
  - `--pl-color-overlay` — modal / drawer scrim.
  - `--pl-shadow-popover` — the one UI shadow family (visual-identity reserves shadows for popovers/command palette/dialogs/drawers/toasts).

  **`@protolabsai/ui` — new components**, all className-only over `--pl-*`, theme-ready, with `prefers-reduced-motion` guards:
  - Overlays & feedback: `Dialog`, `ConfirmDialog`, `Drawer`, `ToastProvider` + `useToast`, `Tooltip`.
  - Data & status: `Table`/`THead`/`TBody`/`Tr`/`Th`/`Td`, `StatusDot`, `Spinner`, `ScrollArea`.
  - Form controls: `Input`, `Textarea`, `Select`, `Switch`, `Checkbox`.

  No app adoption in this release — these are staged for protoAgent / protoWorkstacean to consume in a later round.

## 0.3.0

### Minor Changes

- 9ffc140: Brand accent shifts from violet to lavender. **Breaking** for anyone referencing the brand color tokens by name.

  The accent moves from the saturated violet `#7c3aed` to lavender `#9b87f2` (`oklch(0.70 0.158 290)`); indigo `#6366f1` stays as the second anchor / gradient end. The brand gradient is now `#9b87f2 → #818cf8 → #6366f1` and the glow halo is re-tinted to the lavender.

  The tokens were renamed to match the brand truth, so the CSS custom properties and Tailwind keys changed:

  | Before                                      | After                                  |
  | ------------------------------------------- | -------------------------------------- |
  | `--pl-color-brand-violet`                   | `--pl-color-brand-lavender`            |
  | `--pl-color-brand-violet-light`             | `--pl-color-brand-lavender-light`      |
  | Tailwind `brand.violet` / `bg-brand-violet` | `brand.lavender` / `bg-brand-lavender` |
  | Tailwind `brand.violet-light`               | `brand.lavender-light`                 |
  | JS `tokens.color.brand.violet`              | `tokens.color.brand.lavender`          |

  Indigo tokens (`--pl-color-brand-indigo`, `--pl-color-brand-indigo-bright`) are unchanged.

  **Migration:** search your repo for `brand-violet` / `brand.violet` and rename to the `lavender` equivalents. If you only consume `--pl-gradient-brand`, `--pl-shadow-glow`, or the `bg-brand-gradient` utility, no code change is needed — the values updated automatically. Note: the SVG assets bundled in `@protolabsai/design/assets` are recolored to lavender; the raster PNGs (neon icon, README banner, 256/512 icons) still carry the legacy violet pending regeneration from source.

- fd423f2: Add a `protolabs-sync-assets` bin so consuming repos no longer vendor an asset-copy script.

  The package's `assets/` is the source of truth for brand marks, but each surface needs the mark in its own served dir (a browser can't load a favicon from `node_modules`). The new bin reads a repo-root `brand-assets.config.json` (found by walking up from cwd) and copies the declared marks into each surface's dir — gitignored generated copies for served dirs, or a committed mirror (map value `"*"`) for GitHub-rendered galleries, guardable in CI with `git diff --exit-code`.

  Usage:

  ```jsonc
  // brand-assets.config.json
  {
    "surfaces": { "docs": { "docs/public": { "favicon.svg": "favicon.svg" } } },
  }
  ```

  ```jsonc
  // package.json
  "docs:build": "protolabs-sync-assets docs && vitepress build docs"
  ```

## 0.2.0

### Minor Changes

- 89666c9: First registry publish of the brand packages. `@protolabsai/design` (the `--pl-*`
  token system, base CSS, Tailwind preset, assets), `@protolabsai/ui` (React
  primitives), and `@protolabsai/vitepress-theme` are now installable from npm
  (restricted scope, `NPM_TOKEN`) so external repos consume the one brand source
  instead of vendoring token CSS. Unblocks the protoWorkstacean rebrand (protoContent#69).
