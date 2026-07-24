---
"@protolabsai/ui": minor
---

`Button` gains a dense `xs` size — a 20px icon square for packed toolbars.

The size scale was `sm` (26px) / `md` (30px), so surfaces that wanted a tighter icon
button hand-rolled the chrome instead of adopting `Button` — three console toolbars had
independently converged on a bespoke ~20px button. `xs` closes that gap.

The glyph scales to 14px so it doesn't crowd the smaller box, and the 20px visual square
keeps a 24×24 pointer target (WCAG 2.5.8, AA) via a transparent centered overlay — so the
dense look doesn't cost the touch/click target. Toolbars should still space `xs` buttons
≥4px apart so adjacent targets don't fully overlap.
