---
"@protolabsai/design": patch
"@protolabsai/vitepress-theme": patch
---

Light mode: three token fixes so the stock light theme clears WCAG contrast. The ThemePanel rulebook now holds every theme to the same bar.

- **Accent** `#6366f1` → `#6164ef` (`accent` and `focus`). White button text on the old fill was 4.47:1, just under AA; it is now 4.59:1. The change is L−.006 and reads the same. The brand mark `brand.indigo` stays `#6366f1`.
- **Warning** `oklch(0.74 0.16 92)` → `oklch(0.645 0.132 94)`. The old yellow was 2.15:1 on `bg` and 2.31:1 on `bg-raised`, below the 3:1 that status dots, borders and badge tints need (WCAG 1.4.11). No brighter yellow reaches 3:1 on a near-white ground, so this is the lightest, most yellow gold that does: 3.08:1 on `bg`, 3.30:1 on raised. The hue moves toward yellow, away from brown.
- **Info** `oklch(0.58 0.17 255)` → `oklch(0.58 0.133 240)`. The old info sat 22° of hue from the indigo accent at the same lightness, so an info badge read as an accent. It is now 37° clear, in line with the dark-mode info hue, at 3.93:1 on `bg`.

`@protolabsai/vitepress-theme`'s hand-copied light block carries the same three values.
