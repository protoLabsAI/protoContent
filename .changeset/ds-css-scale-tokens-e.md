---
"@protolabsai/ui-css": patch
---

markdown / menu / tool-card / marketing partials: swap raw spacing literals onto the `--pl-space-*` scale (protoContent#547) — 2px → `--pl-space-0_5`, 6px → `--pl-space-1_5`, 10px → `--pl-space-2_5`, and any 8px in a touched declaration → `--pl-space-2`. Every swap is value-equal; the ruled-out values (1/3/5/7/9/14px), border widths, sizes and `50%` circles are untouched. No behavior change — spacing renders identically; the literals now reference the shared tokens.
