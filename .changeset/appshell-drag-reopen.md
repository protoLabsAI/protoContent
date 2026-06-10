---
"@protolabsai/ui": minor
---

AppShell: drag-to-reopen + recoverable collapse, and a collapse that triggers further in. The divider gesture now runs on window listeners and commits collapse only on **pointer-up** — so if a panel closes mid-drag you can drag back out before releasing to recover it. Collapse now fires once a side is dragged below **half its min** (you have to bring it well in, not just nudge past the min), and the panel visibly shrinks past its min toward the edge as you drag. A collapsed side leaves a **reopen handle** at its edge: drag it inward to size the panel back open (VS Code style), or tap / press Enter to pop it to its min width.
