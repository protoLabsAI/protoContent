---
"@protolabsai/ui": minor
---

DS additions:

- **`Checkbox` / `Switch` now spread `...rest`** onto the inner input (`id`, `name`, `aria-*`, `data-*`), so an external `<label htmlFor>` can associate — unblocks the label/control-grid a11y pattern. Additive, backwards-compatible. (#155)
- **`Avatar`** (+ `AvatarGroup`) — image or initials-from-`name`; overlapping stack. **`Tag`** — interactive token / removable chip (`onRemove`). Both in `@protolabsai/ui/primitives`, className-only.
- **AppShell `utilityBar` slot** + **`UtilityBar`** container — the bottom 40px track (third shell row) for global utility actions / status / tickers. Presentation-only slot the host fills; `UtilityBar` is a flex chrome (start cluster · spacer · end cluster) you compose shipped primitives into (StatusDot, Badge, Spinner, Menu). Desktop only — it does not render in the mobile shell.
