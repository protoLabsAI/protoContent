---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Add `FlowNode` + `FlowPort` to `@protolabsai/ui/data`: a presentational, renderer-agnostic graph-node card for node editors (Workflows Studio). Kind tag (agent / code / condition), per-status borders (running/gated/failed/done; skipped is dashed and muted), shape-coded port anchors (text circle, json diamond, branch triangle, control dashed circle) exposed via `data-port-anchor` for a renderer's handles, and a native toggle-button variant with `aria-pressed` and a composed accessible name when `onClick` is passed. Styles ship as `.pl-flownode*` / `.pl-flowport*` in the ui-css data partial and the no-build plugin kit; width overrides via `--pl-flownode-width`.
