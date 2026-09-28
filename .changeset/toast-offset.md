---
"@protolabsai/ui-css": patch
"@protolabsai/ui": patch
---

ui: add a `--pl-toast-offset-top` custom-property hook to the toast stack. Top-anchored stacks (`top-right`/`top-left`/`top-center`) now add this variable (default `0`) and the top safe-area inset to the DS top inset, so a host with a fixed header (e.g. protoAgent's 52px mobile app bar) can push toasts clear of it by setting the variable — no more overriding `.pl-toast-stack[data-position="top-right"]`. Unset, both extra terms are `0px`, so the stack computes to today's `--pl-space-4` inset and rendering is byte-for-byte unchanged; bottom-anchored stacks are untouched. Tokens/CSS only; the new rules ship in `plugin-kit.css`, and a Storybook story demonstrates the offset.
