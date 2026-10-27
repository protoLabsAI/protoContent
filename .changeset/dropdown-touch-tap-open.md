---
"@protolabsai/ui": patch
---

Fix `DropdownSelect` and `Menu` closing immediately after a tap on touch devices (protoLabsAI/protoAgent#4534). Radix's trigger toggled open on `pointerdown`, so on a touch tap the same press's trailing `click` — which the non-modal `DismissableLayer` uses to resolve its outside-interaction dismissal — closed the just-opened menu; the only workaround was to hold and slide onto an option. Both triggers now open on `click` instead of `pointerdown` for touch pointers only (`pointerType === "touch"`), so the opening event can no longer also dismiss. Mouse and keyboard open/close and the a11y contract are unchanged. iOS Safari and Android Chrome still warrant a manual check.
