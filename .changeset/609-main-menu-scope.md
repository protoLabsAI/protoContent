---
"@protolabsai/ui": patch
---

Menu (#609 C): main portal content now stays inside the originating theme scope. The public `Menu` and the private `navigation-menu.internal` composition share a scoped-theme portal boundary so a menu opened from a locally-scoped theme — a light island in a dark page, a white-label consumer's `--pl-*` overrides — inherits that scope's tokens (color, spacing, font, radius, and custom properties) via the native cascade instead of painting from the root theme / `document.body`. Public API, content markup/classes, positioning, height and keyboard are unchanged; nested submenu portals are unaffected (deferred to a later slice).
