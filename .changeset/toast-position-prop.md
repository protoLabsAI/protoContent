---
"@protolabsai/ui": minor
---

`ToastProvider`: add a `position` prop to anchor the toast stack to any corner — `"top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"` (default `"bottom-right"`, unchanged behavior). The newest toast always appears nearest the anchored edge (top-anchored stacks grow downward, bottom-anchored grow upward). Apps no longer have to override `.pl-toast-stack` in their own CSS to move toasts. Exports a `ToastPosition` type.
