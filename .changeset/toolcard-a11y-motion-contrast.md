---
"@protolabsai/ui-css": patch
---

ToolCard a11y: the running spinner (`.pl-toolcard__spin`) now stops under
`@media (prefers-reduced-motion: reduce)` — matching data.css's opt-out for
`.pl-spinner` and friends — while the static arc glyph plus its
`aria-label="running"` still signals the call is in flight. The 10px mono section
labels (`.pl-toolcard__label`, "input"/"result") move from `--pl-color-fg-subtle`
to `--pl-color-fg-muted`: fg-subtle on `--pl-color-bg-raised` measured 3.84:1
(dark) / 3.42:1 (light), below WCAG 2.2 SC 1.4.3's 4.5:1 for small text; fg-muted
clears it (7.24:1 / 7.73:1). Tokens only — `--pl-color-fg-subtle` is unchanged and
the decorative caret keeps it. The regenerated plugin-kit.css bundle carries both
rules. `@protolabsai/ui` bumps alongside via the fixed group.
