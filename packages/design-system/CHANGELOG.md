# @protolabsai/design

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
