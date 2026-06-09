---
"@protolabsai/ui": minor
---

Add **`ThemePanel`** (`@protolabsai/ui/theming`) — a live, white-label theme editor and the control surface for the token system.

- **Live repaint** — every color + shape token (28: brand ramp, accent set, surfaces, text, status, borders, radius, border-width) gets a control; dragging a color picker writes the `--pl-*` var on `:root` and the whole document repaints in real time.
- **Registry auto-syncs** — derived from `@protolabsai/design/tokens.json` (same flatten as the build), so it always maps the current token set.
- **Light / dark** — segmented toggle over the existing `data-theme` mechanism.
- **Presets** — built-ins (protoLabs Dark/Light + example accents) plus user presets saved to `localStorage`; switch back anytime. **Copy CSS / JSON** to export the current overrides.
- **`applyStoredTheme()`** — helper to apply a user's persisted theme on app boot (call before first paint to avoid flash).

Persists the current theme to `localStorage` (`pl-theme`), so a chosen theme survives reloads.
