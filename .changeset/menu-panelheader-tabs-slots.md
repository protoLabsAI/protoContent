---
"@protolabsai/ui": minor
---

Add three console components from the protoAgent DS-adoption audit (#131, #132, #133):

- **`Menu` / `MenuItem` / `MenuSeparator` / `MenuLabel` / `MenuSub`** — a dropdown/context-menu primitive backed by `@radix-ui/react-dropdown-menu` (the package's first Radix dependency). Radix owns keyboard nav, focus, and collision-aware positioning; styling is token-only over `--pl-*`. Supports a standard click `trigger` **and** imperative open-at-coordinates via a ref (`menuRef.current.open({ x, y })`) for right-click menus. `MenuItem` takes an `icon`, `disabled`, and `destructive` tone; `MenuSub` nests. Closes #131.
- **`PanelHeader`** — dense operator-console panel header: `title` + optional `kicker` eyebrow + right-aligned `actions` slot, with a `compact` variant for nested panels. className-only. Closes #132.
- **`Tabs`** — `TabItem` gains optional `icon` (leading) and `badge` (trailing) slots. Additive and backwards-compatible. Closes #133.

Decision: hard interactive primitives (menus, popovers) adopt unstyled Radix for behavior and our CSS for styling; simple components stay className-only. No Tailwind.
