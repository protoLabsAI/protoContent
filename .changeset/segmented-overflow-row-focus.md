---
"@protolabsai/ui": patch
---

Fix two consumer-reported CSS gaps in `Tabs` and `Table`:

- **`Tabs variant="segmented"` now scrolls instead of spilling.** The strip was
  an `inline-flex` with no `max-width` and no overflow handling, so a set of
  pills wider than its container escaped it entirely (measured: 14 pills, 1249px
  of content in a 760px container, 506px past the edge and unreachable). The
  `responsive` collapse could not cover this — it is a *container* query, so it
  fires when the container is narrow, never when the content overflows a wide
  one. The strip is now bounded and scrollable, and pills no longer shrink.
- **Interactive `Tr` has a `:focus-visible` style (WCAG 2.4.7).** A `Tr` with an
  `onClick` styled `:hover` but not keyboard focus, so consumers making rows
  keyboard-operable (`role="button"` + `tabIndex={0}`) got no focus indicator
  and had to hand-roll one. It now draws the standard `--pl-color-focus` ring,
  inset so it does not overlap adjacent rows.
