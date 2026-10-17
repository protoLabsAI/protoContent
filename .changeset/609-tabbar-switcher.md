---
"@protolabsai/ui": patch
"@protolabsai/ui-css": patch
---

`TabBar` (responsive): the collapsed branch now opens a themed design-system `Menu` instead of the OS `<select>`. A quiet ghost trigger shows the active session (icon · ellipsized label · fixed down chevron) and opens a menu of radio rows (icon / label / badge / active check) that switch the active tab, plus a per-session management section — outside the radio selection group — that renames or closes a session without ever selecting it (each affordance appears only where its `onRename` / `onClose` callback exists). The existing add "+" stays beside the trigger, and `addDisabled` / `addDisabledLabel` / `addLabel` are unchanged.

Renaming routes through one shared `EditableText` editor mounted outside the menu and keyed to the editing session — a single mounted/autofocused editor, never one per hidden expanded/collapsed branch. An explicit close-autofocus handoff suppresses the menu's return-to-trigger focus for that one close and hands focus to the editor on mount (deterministic, no `requestAnimationFrame` guess); the editor sits outside both branches so it survives the responsive resize swap and is torn down safely if its session is removed mid-edit.

Additive and opt-in via `responsive`: no public props change, the non-responsive markup/classes/attributes/order are byte-for-byte unchanged (server output is deterministic and carries no switcher/menu), the responsive expanded strip is unchanged, and the 26rem container threshold is preserved. First navigation consumer of the private Radix `Menu` composition and the IME-safe `EditableText`. Refs #609.
