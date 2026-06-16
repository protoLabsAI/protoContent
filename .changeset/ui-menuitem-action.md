---
"@protolabsai/ui": minor
---

menu: `MenuItem` gains an optional `action` slot — a trailing secondary control (icon + `aria-label` + `onClick`) for rows that carry a primary action (the row's `onSelect`) plus a second one, e.g. "switch to agent" vs. "open in a new window". Activating the action does NOT trigger the row's `onSelect` or close the menu. Closes #241; unblocks adopting DS `Menu` in consumers that hand-rolled a row with a primary + secondary action (e.g. an agent switcher).
