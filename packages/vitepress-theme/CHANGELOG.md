# @protolabsai/vitepress-theme

## 0.3.21

### Patch Changes

- Updated dependencies [486b14f]
  - @protolabsai/design@0.15.0

## 0.3.20

### Patch Changes

- 46e61dc: Add `--pl-color-status-warning-fg` (`status.warningFg`), a text-tone warning token that clears WCAG AA body-text contrast (≥4.5:1 on bg and bg-raised). Light: `oklch(0.52 0.11 94)` (5.50:1 on `#ffffff`, 5.13:1 on `#f6f7f9`); dark: `oklch(0.78 0.12 75)` (9.12:1). `--pl-color-status-warning` is unchanged — it stays the non-text accent for dots, borders, and badge tints. `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the new var.
- Updated dependencies [46e61dc]
  - @protolabsai/design@0.14.2

## 0.3.19

### Patch Changes

- Updated dependencies [67ba0e0]
  - @protolabsai/design@0.14.1

## 0.3.18

### Patch Changes

- Updated dependencies [3f9ea1f]
- Updated dependencies [ef41b9e]
  - @protolabsai/design@0.14.0

## 0.3.17

### Patch Changes

- Updated dependencies [243fdcc]
- Updated dependencies [ed4c907]
  - @protolabsai/design@0.13.0

## 0.3.16

### Patch Changes

- Updated dependencies [aabf6d3]
- Updated dependencies [2af1a9d]
  - @protolabsai/design@0.12.0

## 0.3.15

### Patch Changes

- Updated dependencies [e840ba5]
- Updated dependencies [5835ac6]
  - @protolabsai/design@0.11.0

## 0.3.14

### Patch Changes

- 51c56ef: Add a `"./package.json"` entry to the `exports` map so `require('@protolabsai/ui-css/package.json')` and `require('@protolabsai/vitepress-theme/package.json')` resolve. The exhaustive `exports` maps previously omitted it, making the manifest unreachable (`ERR_PACKAGE_PATH_NOT_EXPORTED`) — tooling that reads a dependency's own `package.json` now works.
- Updated dependencies [5de1c3f]
  - @protolabsai/design@0.10.1

## 0.3.13

### Patch Changes

- Updated dependencies [4eca8bb]
- Updated dependencies [9cdbba0]
  - @protolabsai/design@0.10.0

## 0.3.12

### Patch Changes

- 17a4f4e: Light mode: three token fixes so the stock light theme clears WCAG contrast. The ThemePanel rulebook now holds every theme to the same bar.
  - **Accent** `#6366f1` → `#6164ef` (`accent` and `focus`). White button text on the old fill was 4.47:1, just under AA; it is now 4.59:1. The change is L−.006 and reads the same. The brand mark `brand.indigo` stays `#6366f1`.
  - **Warning** `oklch(0.74 0.16 92)` → `oklch(0.645 0.132 94)`. The old yellow was 2.15:1 on `bg` and 2.31:1 on `bg-raised`, below the 3:1 that status dots, borders and badge tints need (WCAG 1.4.11). No brighter yellow reaches 3:1 on a near-white ground, so this is the lightest, most yellow gold that does: 3.08:1 on `bg`, 3.30:1 on raised. The hue moves toward yellow, away from brown.
  - **Info** `oklch(0.58 0.17 255)` → `oklch(0.58 0.133 240)`. The old info sat 22° of hue from the indigo accent at the same lightness, so an info badge read as an accent. It is now 37° clear, in line with the dark-mode info hue, at 3.93:1 on `bg`.

  `@protolabsai/vitepress-theme`'s hand-copied light block carries the same three values.

- Updated dependencies [17a4f4e]
  - @protolabsai/design@0.9.2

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
