---
"@protolabsai/ui": minor
---

Form controls render in the accent color when active. The switch (on), checkbox (checked), and radio (selected) previously filled with `--pl-color-fg` — the monochrome foreground, near-white on dark — so they ignored a consumer's brand/accent and read as "white." Their active fills now use `--pl-color-accent`, with `--pl-color-fg-on-accent` for the mark (switch thumb, checkmark, radio dot). Off/unchecked states stay monochrome.
