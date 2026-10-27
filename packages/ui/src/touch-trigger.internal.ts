// Touch/pen tap-to-open for Radix DropdownMenu triggers (protoAgent#4534). NOT a public
// export — consumed only by DropdownSelect (./forms) and Menu (./menu) and intentionally
// absent from the package's `exports` map.
//
// Radix's DropdownMenu.Trigger toggles open in its OWN `onPointerDown`, for every pointer
// type. On a touch device the rest of that same tap — the pointerup, the synthetic click,
// and the (non-modal) dismissable layer's outside-pointer handling — then dismisses the menu
// it just opened, so a one-finger tap flashed the menu shut and you had to press-slide-release
// to pick an option.
//
// The fix keeps mouse and keyboard behaviour byte-for-byte: for a touch (or pen) press we
// `preventDefault()` the pointerdown — Radix's `composeEventHandlers` skips its own toggle when
// `defaultPrevented` is set — and instead open on the trailing `click`, which lands AFTER the
// tap (and its outside-pointer dismissal) has finished. A mouse still opens on pointerdown as
// before; Enter / Space / ArrowDown still open on keydown (Radix), and because the click toggle
// here fires only for a press we actually deferred, a keyboard-synthesized click never double
// toggles.
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import { useRef } from "react";

export type TouchTriggerOptions = {
  /** Current open state, so the deferred click toggles. */
  open: boolean;
  /** The component's OWN controlled setter — DropdownSelect's `setOpen`, Menu's `setOpenState`
   *  — so opening this way still runs `onOpenChange` exactly once per tap. */
  setOpen: (open: boolean) => void;
  /** A disabled control must never open on a tap (mirrors native `<select disabled>`). */
  disabled?: boolean;
};

export type TouchTriggerProps = {
  onPointerDown: (event: ReactPointerEvent) => void;
  onClick: (event: ReactMouseEvent) => void;
};

/** Returns props to spread onto a Radix `DropdownMenu.Trigger`; they compose through
 *  Slot/asChild, so any `onPointerDown` / `onClick` a consumer put on a custom trigger element
 *  still fires alongside these. */
export function useTouchTriggerProps({ open, setOpen, disabled }: TouchTriggerOptions): TouchTriggerProps {
  // Remembers that the pending click came from a touch/pen press we deferred. Only that click
  // toggles — a bare mouse click, or the click a browser synthesizes for keyboard activation,
  // leaves this false and is ignored here (Radix already handled those paths).
  const pendingTouchOpen = useRef(false);
  return {
    onPointerDown(event) {
      if (disabled) return; // a disabled control arms nothing
      if (event.pointerType === "touch" || event.pointerType === "pen") {
        // Suppress Radix's own pointerdown toggle and carry the open to the click instead.
        event.preventDefault();
        pendingTouchOpen.current = true;
      }
    },
    onClick() {
      if (!pendingTouchOpen.current) return; // not a deferred touch tap — leave it to Radix
      pendingTouchOpen.current = false;
      if (!disabled) setOpen(!open);
    },
  };
}
