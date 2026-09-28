---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

ui/CommandPalette: add `align` (`"top"` default | `"center"`) and `scrim` (default `true`) presentation options, plus `--pl-cmdk-list-max-height` / `--pl-cmdk-list-min-height` CSS hooks on the results list.

`align="center"` vertically centers the panel and `scrim={false}` makes the overlay transparent — the frameless desktop-launcher shape — via first-class `.pl-cmdk-overlay--center` / `.pl-cmdk-overlay--no-scrim` classes ordered after the base overlay, so hosts no longer need `!important` to re-declare `.pl-cmdk-overlay` / `.pl-cmdk__panel`. The results list now caps and floors its height from the two CSS variables (unset → the DS defaults: `max-height: 340px`, no floor), so a host can keep the panel from jumping as the match count changes without forking `.pl-cmdk-commands__list`. Defaults are byte-for-byte identical to today; the new rules ship in `plugin-kit.css`, and a Storybook "Launcher" story demonstrates the presentation.
