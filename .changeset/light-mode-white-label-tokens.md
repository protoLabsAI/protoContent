---
"@protolabsai/design": minor
---

Widen the semantic token set for white-label theming, and add a **light mode**.

**New semantic color tokens** (components key off these, never literal colors, so a theme swap restyles everything for free):
- Interactive accent — `--pl-color-accent`, `--pl-color-accent-hover`, `--pl-color-accent-fg` (the white-label swap point; = brand lavender by default).
- `--pl-color-focus` — focus-visible ring.
- Text — `--pl-color-fg-subtle` (3rd tier), `--pl-color-fg-on-accent` (text on accent fills).
- Surface — `--pl-color-bg-inset` (sunken: code wells, deep inputs).

**Brand palette widened.** Each anchor now has a light / base / deep step: `--pl-color-brand-lavender-deep` (#5b3fc9) and `--pl-color-brand-indigo-deep` (#4f46e5) join the existing light/base steps.

**Light mode.** A designed light palette (not an invert) ships alongside dark. The visitor's **OS preference drives it** (`@media (prefers-color-scheme: light)`) — apps inherit automatically. Explicit override via `:root[data-theme="light" | "dark"]` (beats the media query on specificity). **Marketing stays dark** by pinning `data-theme="dark"`. Design decisions: **lavender leads on dark, indigo leads on light** — the interactive accent becomes indigo `#6366f1` (fills) / indigo-deep `#4f46e5` (links/accent text) on light, since lavender fails AA on white; cards become the lightest surface (elevation flips); cool-neutral surfaces match the cool-purple brand; status hues darken for contrast. `color-scheme` is set so native controls/scrollbars match.

**White-label.** Our values are the default; consumers re-skin by overriding `--pl-color-*` (esp. `--pl-color-accent` / `-bg` / `-fg`) under their own scope. Brand-marks (`--pl-color-brand-*`) stay theme-invariant.

No breaking change — all existing tokens keep their names and dark values; this is purely additive plus the light/data-theme blocks.
