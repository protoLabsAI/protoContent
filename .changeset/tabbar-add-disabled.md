---
"@protolabsai/ui": minor
---

`TabBar` gains `addDisabled` (and `addDisabledLabel` for the tooltip).

The "+" previously took `onAdd` with no way to disable it, so a host where adding is
sometimes a no-op had no way to say so — the button stayed live and the click silently did
nothing, which reads as broken rather than unavailable.

The motivating case: a chat tab strip that reuses an existing pristine blank tab instead of
creating a duplicate. When the blank is already the current tab there is nothing to create,
and "+" should dim. `addDisabledLabel` lets the host explain why ("This chat is already
empty") rather than repeating the generic add label.
