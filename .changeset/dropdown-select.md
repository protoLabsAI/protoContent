---
"@protolabsai/ui": minor
---

forms: add `DropdownSelect` — a themed, popover-backed single-select. The native `Select`'s *open* option list is OS-drawn and ignores `--pl-*` (an OS-dark popup in dark mode); `DropdownSelect` renders the list as a Radix-portaled `.pl-menu` popover, so it follows the theme and matches the console like `Menu` does. Controlled via `value` / `onValueChange` with an `options` array; the trigger reuses the `.pl-select` closed-control styling so it drops into a `FormField`, and `name` mirrors the value into a hidden input for native form submission. The native `Select` stays for plain forms where OS chrome is fine. (#274)
