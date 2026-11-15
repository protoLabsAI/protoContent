---
"@protolabsai/ui-css": patch
---

`.pl-dot` no longer shrinks as a flex item (`flex: none`). In a flex row beside
text that wraps, the dot's width was squeezed below 8px while its height held,
so it rendered as an oval (seen in the protoAgent GitHub view's issue list at
narrow widths). The regenerated plugin-kit.css bundle carries the same rule.
`@protolabsai/ui` bumps alongside via the fixed group.
