---
"@protolabsai/ui": minor
---

`ThemePanel` gains live WCAG contrast guardrails.

As the operator edits colors (or switches presets), the panel now computes WCAG 2.x
contrast ratios via culori luminance for the four pairings body text actually renders
in — fg/bg, fg-muted/bg, fg-on-accent/accent, and fg/bg-raised — and shows a compact
badge per pair with the pass level (AAA / AA / AA-large / FAIL) and the ratio. Failing
pairs get the warning badge tone; the badges are advisory only and never block a pick.

`contrastRatio`, `wcagLevel`, and `CONTRAST_PAIRS` are exported from
`@protolabsai/ui/theming` so hosts can run the same checks programmatically.
