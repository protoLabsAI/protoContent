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
//
// The deferred-open flag is armed on a touch/pen pointerdown and consumed by the trailing click,
// but NOT every touch produces that click: a scroll that starts on the trigger fires
// `pointercancel`, and a slide-off or long-press lifts with no click at all. If the flag were
// left armed it would carry into the NEXT open — on a hybrid (touch + mouse/keyboard) device a
// following mouse or keyboard open, which Radix performs on pointerdown/keydown, would be toggled
// straight back shut by its own trailing click. So the flag is disarmed in every path that ends a
// gesture without our click: `pointercancel`, and — as a backstop for the no-event cases — the
// start of the next `pointerdown` (any pointer type) and the next `keydown`. Only an enabled
// touch/pen press re-arms it, so mouse and keyboard opens are never interfered with.
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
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
  onPointerCancel: (event: ReactPointerEvent) => void;
  onKeyDown: (event: ReactKeyboardEvent) => void;
  onClick: (event: ReactMouseEvent) => void;
};

/** Returns props to spread onto a Radix `DropdownMenu.Trigger`; they compose through
 *  Slot/asChild, so any `onPointerDown` / `onPointerCancel` / `onKeyDown` / `onClick` a consumer
 *  put on a custom trigger element still fires alongside these. */
export function useTouchTriggerProps({ open, setOpen, disabled }: TouchTriggerOptions): TouchTriggerProps {
  // Remembers that the pending click came from a touch/pen press we deferred. Only that click
  // toggles — a bare mouse click, or the click a browser synthesizes for keyboard activation,
  // leaves this false and is ignored here (Radix already handled those paths).
  const pendingTouchOpen = useRef(false);
  return {
    onPointerDown(event) {
      // Any fresh press first disarms a flag a prior, never-consumed touch gesture may have left
      // set (slide-off / long-press leave no click to clear it) — so a mouse press here, which
      // Radix opens on pointerdown, can't be toggled shut by its own trailing click.
      pendingTouchOpen.current = false;
      if (!disabled && (event.pointerType === "touch" || event.pointerType === "pen")) {
        // Suppress Radix's own pointerdown toggle (composeEventHandlers skips it when
        // defaultPrevented) and carry the open to the trailing click instead.
        event.preventDefault();
        pendingTouchOpen.current = true;
      }
    },
    onPointerCancel() {
      // Scroll / gesture aborted before any click — disarm so the open can't leak into the next
      // tap or a later mouse/keyboard open.
      pendingTouchOpen.current = false;
    },
    onKeyDown() {
      // Keyboard activation opens via Radix on keydown; disarm so the click the browser
      // synthesizes for Enter/Space can't toggle through onClick below. No preventDefault here —
      // this composes BEFORE Radix's own keydown-open, which must still run.
      pendingTouchOpen.current = false;
    },
    onClick() {
      if (!pendingTouchOpen.current) return; // not a deferred touch tap — leave it to Radix
      pendingTouchOpen.current = false;
      if (!disabled) setOpen(!open);
    },
  };
}
