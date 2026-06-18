---
"@protolabsai/ui": minor
---

Add `CommandPalette` — a morphing ⌘K command palette on a plugin-extensible registry.

Commands, async search providers, and views register into `createPaletteRegistry()`; the body morphs between views (framer-motion layout). Views are native React (`commandsView`/`chatView`/`notepadView`) or sandboxed iframes via `pluginView()`, which runs the `protoagent:init`/`theme` handshake so a plugin's own page themes itself inside the palette. `presentation` serves three shells from one component: `overlay`, `inline`, `fullscreen`. Adds `framer-motion` as a dependency.
