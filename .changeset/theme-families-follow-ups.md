---
"@protolabsai/ui": minor
---

Follow-ups to 0.61.0's theme families: a stricter rulebook, a retune of the Classics that fail it, and panel fixes so a family look survives saving, exporting and importing.

**Rulebook** (`auditThemeVariant` / `auditThemeFamily`)

- **Muted text on `bg-subtle` and `bg-inset` must clear 4.5:1.** The design system renders secondary text on both (`.pl-count`, avatars, `⌘K` key chips). The stock themes clear it at 6.6–7.9:1. Several Classics variants didn't: Catppuccin dark was 3.00:1 and Kanagawa light 3.42:1.
- **Text tiers stay tiers.** `fg` vs `muted` must be ≥ 1.4:1 and `muted` vs `faint` ≥ 1.3:1. The stock themes sit at ~2.2 and ~1.9. Without this, the muted rule above can be met by pushing `muted` up next to `fg`.
- **The Classics are retuned** to pass both rules. Surfaces move first, preferring a remap to another official palette color over a lightness nudge, and every change is commented at the value.
- **Borders.** `border` must be ≥ 1.1:1 and `border-strong` ≥ 1.4:1 against `bg` and `bg-raised`, and `border-strong` must read stronger than `border`. The stock themes sit at 1.18–1.25 and 1.60–1.72. One dark's `border-strong` was *weaker* than its `border` on cards.
- **Look-alikes.** The accent and each status color, and the statuses among themselves, must be at least 0.06 apart in OKLab. The hue rules couldn't separate near-gray colors or neighbors that differ in hue alone; Everforest dark's accent sat 0.045 from its success color.
- **Measured as painted.** A translucent surface, fill or status color is composited over the page before contrast, ramp order or distance is measured, and out-of-gamut colors are clipped to sRGB first. `bg` must be opaque. A failure over a translucent fill also implicates `bg`, so a family that repaints `bg` answers for it.

**ThemePanel**

- **Saved presets keep their family.** Saving a family look records `family` and `edits` on the preset, so re-applying it and toggling moves within the family. Before, the toggle only swapped the base under it.
- **Copy JSON → Import round-trips a family look.** The export includes `preset` and `edits`, and `parseImportedPalette` accepts and validates both.
- **A host preset is never mistaken for a family.** A preset from the `presets` prop, even one whose id matches a family id (the legacy `BUILTIN_PRESETS` ids do), is tracked as `saved`, not as the active family. It moves with the toggle only when it declares `family`, which `BUILTIN_PRESETS` entries now do.
- **Edits are recorded, never inferred.** The stored blob gains `edits`, the tokens changed on top of the family, so an edit survives a toggle round trip even when it equals the other variant's value. Setting a token back to the family's own value is no longer an edit. A 0.61 blob has no `edits`, so its edits are recovered by elimination: a token counts as an edit only if it matches neither the family's current value nor the value 0.61.0 shipped (a frozen table, `themes/legacy.ts`). A plain diff against the family would misread this release's retuned Classics colors as user edits and carry dark-tuned text into the light variant.
- **0.61 saved looks migrate.** 0.61 stored a saved preset's own id in `preset`; on load that becomes `saved`, so its tile stays marked.
- **Copy DTCG** takes each mode from the active family: the light tree is the family's light variant, not the dark overrides laid over the light base.
- **Switching looks clears every inline `--pl-*` token**, including ones a host painted after the panel mounted.

The stored blob is additive (`preset`, `edits`, `saved`). Hosts that read only `mode` + `overrides` are unaffected.
