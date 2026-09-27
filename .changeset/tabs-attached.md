---
"@protolabsai/ui": minor
"@protolabsai/ui-css": patch
---

Tabs: add an opt-in `attached` prop that fuses the strip onto the panel below it.

`<Tabs attached>` adds `.pl-tabs--attached` to its root — the standard tabbed-surface layout (an AppShell tabbed column). The strip becomes a top-radiused `bg-raised` card bordered on every side but the bottom (`padding: var(--pl-space-2) var(--pl-space-3) 0`, `border-radius: var(--pl-radius) var(--pl-radius) 0 0`), and its immediate next sibling (the panel) loses its own top border and top radii via `.pl-tabs--attached + *`, so the two read as one continuous surface. When `responsive`, the class lands on the `.pl-tabs-wrap` root (the element adjacent to the panel) instead of the inner strip. New token-only rules land in `navigation.css` and the regenerated `plugin-kit.css`; omitting the prop leaves the markup and CSS exactly as before.
