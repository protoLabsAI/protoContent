---
"@protolabsai/ui": minor
---

Add the **white-label AppShell top bar** (#159):

- **`Header`** (app-shell companion, like `UtilityBar`) — the 48px top bar: brand lockup (logo · `name` · `org` subline) on the left, `status` + `actions` on the right. `name`/`org` are props (white-label by design); `dragRegion` marks it as the desktop window drag region (Tauri `data-tauri-drag-region`).
- **`Logo`** (primitives) — a token-sized, contained `<img>` brand-mark atom (`src`/`alt`/`size`), the right semantic vs `Avatar` (person/initials).
- **AppShell `header` slot** — the 48px top row, completing the 3-row shell (header · content · utilityBar). Renders on both desktop and mobile. Presentation-only; the host composes a `Header`.
