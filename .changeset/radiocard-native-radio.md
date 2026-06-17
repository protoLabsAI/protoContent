---
"@protolabsai/ui": patch
---

RadioCard now renders a real (visually hidden) `<input type="radio">` instead of a `role="radio"` button — restoring native keyboard arrow-key navigation, roving focus, and form submission via the group's `name`. The card is the input's label.
