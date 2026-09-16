---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

ThemePanel: theme families with a preset gallery, replacing the 12 single-mode presets with 28 families that each ship a dark AND a light variant.

The old presets were each tuned for one mode, but the panel's light/dark toggle kept a preset's overrides and swapped only the base under them. So every non-default preset broke on toggle: Amber's link text went to 1.56:1 on the light ground, and Stone Light's links went to 2.05:1 on the dark one. Several also failed at rest. Teal's button text was 2.38:1, and Ocean's hover was 2.68:1. Amber, Ocean and Rose sat within 2–7° of hue of the warning, info and error status colors. And the accent swaps left the brand gradient ending on indigo.

- **Families** (`THEME_FAMILIES`, `ThemeFamily`). The toggle now moves to the active family's other variant and carries any tokens you edited across. The persisted blob gains an optional `preset` (the family id). `applyStoredTheme` and hosts that read only `mode` + `overrides` are unaffected.
- **Gallery.** The preset `<select>` is replaced by a Presets / Customize view switch. Presets shows grouped tiles (protoLabs, Classics, Moods, Saved), each previewing the variant for the current mode, with the active tile marked (and "edited" once you change a token).
- **28 families.** The protoLabs group (12) fixes the existing presets and adds Graphite, Plum and Forest; Walnut now pairs with the former Stone Light. Classics (10): Nord, Dracula, Solarized, Gruvbox, Catppuccin, Rosé Pine, Tokyo Night, One, Everforest, Kanagawa. Moods (6): Phosphor, Paper, Turf, Synthwave, Abyss, Sakura.
- **A shipping bar** (`auditThemeFamily`, `auditThemeVariant`). The unit suite checks every variant for:
  - WCAG AA text pairs, and 3:1 for accent, focus, status and chart colors;
  - surface ramp order and hover direction;
  - accent/status separation;
  - completeness: an accent swap must also set the gradient and chart series 1.

  A family only answers for the pairs it overrides. The stock light tokens' own debt (button text 4.47:1, warning 2.15:1, info 22° of hue from the accent) is pinned in the suite rather than hidden.
- `themeFamilyBlob(id, mode)` returns the `{mode, overrides, preset}` blob for hosts that store a theme per agent or user. `ThemePanel` also accepts `families` alongside `presets`.

`BUILTIN_PRESETS` is kept but now derived: two entries per family. The 11 variants that existed as presets keep their old ids (`pl-dark`, `pl-light`, `steel`, `walnut`, `stone-light` → Walnut light, `midnight`, `amber`, `teal`, `rose`, `ocean`, `claudia`), so existing lookups still resolve, now to the contrast-fixed values. New variants use `<family>-dark` / `<family>-light`.
