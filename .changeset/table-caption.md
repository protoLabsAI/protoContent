---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Add optional `caption`, `source` and `sourceLabel` props to `Table` in `@protolabsai/ui/data` (ADR 0118 S1). When either `caption` or `source` is set, the Table renders a single native `<caption class="pl-table__caption">` as its first child — the table's accessible name, with the provenance pinned under the data via `caption-side: bottom`. The caption text lands in `.pl-table__caption-title` and the source in `.pl-table__source` behind a visible "Source:" prefix (override with `sourceLabel`). There is no wrapper element, so when both props are absent the markup is byte-identical to before.

Provenance now belongs to the DS Table rather than consumer CSS, so every table renders attribution the same way. Styled by new token-only `.pl-table__caption*` rules in `@protolabsai/ui-css/styles/data.css` (`--pl-font-size-xs` + `--pl-color-fg-muted` for the source, `--pl-color-fg` for the title), with a long source wrapping via `overflow-wrap: anywhere`.
