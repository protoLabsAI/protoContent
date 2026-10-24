---
"@protolabsai/ui": patch
"@protolabsai/ui-css": patch
---

ConfirmChip: the proposal preview scrolls in whole lines, with scroll shadows. Its box was a fixed height that cut the last visible row in half, and with overlay scrollbars (macOS) that read as clipped text rather than "scroll for more". It now holds exactly six lines, and a soft shade appears at the top or bottom edge only while there's more to scroll that way. A short proposal shows no shade.
