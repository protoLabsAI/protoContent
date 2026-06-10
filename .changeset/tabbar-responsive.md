---
"@protolabsai/ui": minor
---

**TabBar**: `responsive` prop — container-query collapse, parity with `Tabs` (#204).

- `responsive?: boolean` wraps the strip in `.pl-tabbar-wrap--responsive` (`container-type: inline-size`) and collapses it to a `<select>` + the add "+" below ~26rem of *container* width (the protoAgent chat-panel breakpoint). Switching and adding survive the collapse; per-tab close / inline rename degrade away while collapsed.
- String/number badges render in the collapsed options as ` (n)`.
- Opt-in — non-responsive output is byte-identical.

Unblocks protoAgent adopting `TabBar` for its chat session tabs (the bespoke frame existed only for the narrow-panel dropdown).
