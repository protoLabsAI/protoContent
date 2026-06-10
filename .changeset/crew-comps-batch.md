---
"@protolabsai/ui": minor
---

Three components the protoAgent console crew kept hand-rolling (audit #176 re-sweep):

- **Grid** (#184) — responsive card grid. `min` (auto-fill floor — packs as many columns as fit) or `cols` (a fixed count, or a per-breakpoint `{ base, sm, md, lg, xl }` that cascades) + a token-scale `gap`. Replaces the bespoke `archetype-/subagent-/metric-grid`.
- **TabBar** (#186) — browser-style session tabs: per-tab close ✕, double-click inline rename, add-new "+". Every callback is optional — absence hides its affordance, degrading to a plain strip. Overflow-scrolls on a narrow window (it does NOT collapse to a `<select>` like `Tabs`, since that can't carry close/rename/add).
- **Empty** (#188) — additive `icon` / `title` / `description` / `action` slots for the standard centered scaffold; bare `<Empty>body</Empty>` is unchanged.
