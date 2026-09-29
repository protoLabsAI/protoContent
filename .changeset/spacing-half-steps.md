---
"@protolabsai/design": minor
"@protolabsai/ui": minor
---

Add three spacing half-steps beside the unchanged integer ladder (1..12): `--pl-space-0_5` (2px, hairline/nudge — icon-to-text offsets, tight chip padding), `--pl-space-1_5` (6px, dense gaps), and `--pl-space-2_5` (10px, the rung between 8 and 12). The `_` in the var name is intentional — a custom-property name can't contain a dot. The Tailwind preset exposes these under the conventional dotted keys `0.5`/`1.5`/`2.5` (so `p-0.5`, `gap-1.5`, `mt-2.5` resolve), and every existing spacing key is preserved. Spacing is theme-invariant — none of these vars appear in the light / `[data-theme]` blocks.

Deliberately NOT added: 3px, 5px, 7px, 9px, 14px. Snap to a neighbour instead — 3→2|4, 5→4|6, 7→6|8, 9→8|10, 14→12|16.

`@protolabsai/ui` bumps because its committed no-build bundle `packages/ui/dist/plugin-kit.css` is regenerated to track the tokens, so consumers of that bundle gain the same three `--pl-space-*` vars (`@protolabsai/ui-css` moves with it via the `fixed` version group).
