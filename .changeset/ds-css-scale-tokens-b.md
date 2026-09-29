---
"@protolabsai/ui-css": patch
---

ui-css data + command-palette: swap radius/spacing literals onto the #525 radius and #547 half-step tokens (value-preserving). `data.css`: the progress track pill (`999px` → `var(--pl-radius-pill)`) and the alert dismiss/title-gap spacing (`2px` → `var(--pl-space-0_5)`, negative margins via `calc(-1 * …)`). `command-palette.css`: the `.pl-cmdk__kbd` corner (`4px` → `var(--pl-radius)`), the source/chip key-hint pill (`999px` → `var(--pl-radius-pill)`), and the hint gap + chip padding (`6px` → `var(--pl-space-1_5)`). Every swap is byte-equal to the token value; `dist/plugin-kit.css` is regenerated to match.
