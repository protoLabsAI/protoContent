# @protolabsai/vitepress-theme

## 0.3.11

### Patch Changes

- Updated dependencies [5688871]
  - @protolabsai/design@0.9.1

## 0.3.10

### Patch Changes

- Updated dependencies [9d77095]
  - @protolabsai/design@0.9.0

## 0.3.9

### Patch Changes

- Updated dependencies [e0158cd]
  - @protolabsai/design@0.8.0

## 0.3.8

### Patch Changes

- Updated dependencies [575945d]
  - @protolabsai/design@0.7.2

## 0.3.7

### Patch Changes

- Updated dependencies [6a7664c]
  - @protolabsai/design@0.7.1

## 0.3.6

### Patch Changes

- Updated dependencies [28eb226]
  - @protolabsai/design@0.7.0

## 0.3.5

### Patch Changes

- Updated dependencies [d1cbc61]
  - @protolabsai/design@0.6.0

## 0.3.4

### Patch Changes

- Updated dependencies [29ba44a]
  - @protolabsai/design@0.5.1

## 0.3.3

### Patch Changes

- ff58e0c: Doc links no longer show a persistent underline. VitePress hard-codes `text-decoration: underline` on `.vp-doc a`; the theme now paints the decoration transparent at rest and reveals it on hover (via `text-decoration-color`, so the underline box stays put — no layout shift).

## 0.3.2

### Patch Changes

- Updated dependencies [b6e8213]
  - @protolabsai/design@0.5.0

## 0.3.1

### Patch Changes

- Updated dependencies [8d73a36]
  - @protolabsai/design@0.4.0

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

### Patch Changes

- Updated dependencies [9ffc140]
- Updated dependencies [fd423f2]
  - @protolabsai/design@0.3.0

## 0.2.0

### Minor Changes

- 89666c9: First registry publish of the brand packages. `@protolabsai/design` (the `--pl-*`
  token system, base CSS, Tailwind preset, assets), `@protolabsai/ui` (React
  primitives), and `@protolabsai/vitepress-theme` are now installable from npm
  (restricted scope, `NPM_TOKEN`) so external repos consume the one brand source
  instead of vendoring token CSS. Unblocks the protoWorkstacean rebrand (protoContent#69).

### Patch Changes

- Updated dependencies [89666c9]
  - @protolabsai/design@0.2.0
