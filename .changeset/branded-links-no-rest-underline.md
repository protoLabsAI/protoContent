---
"@protolabsai/design": minor
---

Links: brand color + transparent-at-rest underline. The base `a` style now uses
the brand lavender for color and draws the underline transparently at rest
(revealed on hover) instead of a faint always-on underline. Links stay
discoverable inline via color, the rest-state underline is gone fleet-wide, and
the behavior matches `@protolabsai/vitepress-theme`. Consumers can drop local
`a { text-decoration: none }` overrides.
