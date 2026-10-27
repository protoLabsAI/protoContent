// Touch-tap open for Radix dropdown/menu triggers. NOT part of the public export
// surface — shared by DropdownSelect (forms.tsx) and Menu (menu.tsx), the two DS
// surfaces whose trigger is a Radix DropdownMenu.Trigger.
//
// The bug (protoLabsAI/protoAgent#4534): Radix's trigger toggles open inside its
// `onPointerDown` handler for EVERY pointer type. On a touch tap the browser fires
// `pointerdown` → `pointerup` → `click` from the one finger press; because our menus
// are non-modal, the open content's DismissableLayer resolves its outside-interaction
// dismissal on that trailing `click`. So a single tap opens on pointerdown and the
// same tap's click closes it a few milliseconds later. The only way through is to keep
// the finger down and release over an option — the reported "hold and slide" workaround.
//
// The fix: for touch pointers only, suppress Radix's pointerdown-open and open on the
// `click` instead, so the opening event is the same click the dismiss layer would act
// on and can't re-close the menu. `preventDefault()` on our pointerdown makes Radix's
// internal handler skip — the trigger wires it as `composeEventHandlers(props.onPointerDown,
// internal)`, and compose bails once the event's default is prevented. Mouse pointerdown
// and keyboard open (Enter/Space/ArrowDown) never enter the touch branch, so desktop and
// a11y behaviour are unchanged.
//
// Spread the returned handlers onto the Radix *Trigger* (NOT the inner `asChild`
// element): only there does Radix compose our pointerdown ahead of its own and honour
// `defaultPrevented`.
import { useRef } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";

export type TouchTriggerHandlers = {
  onPointerDown: (event: ReactPointerEvent) => void;
  onClick: (event: ReactMouseEvent) => void;
};

/** Trigger handlers that open a Radix dropdown/menu on a single tap on touch devices,
 *  without changing mouse or keyboard behaviour. `toggle` flips the controlled open
 *  state (e.g. `() => setOpen((o) => !o)`). */
export function useTouchTrigger(toggle: () => void, disabled?: boolean): TouchTriggerHandlers {
  // Did the pending click originate from a touch pointerdown we suppressed? A ref, not
  // state: flipping it must not re-render between the pointerdown and its click.
  const openedByTouch = useRef(false);
  return {
    onPointerDown: (event) => {
      openedByTouch.current = event.pointerType === "touch";
      // Skip Radix's pointerdown-toggle for touch; the click below opens instead.
      if (openedByTouch.current && !disabled) event.preventDefault();
    },
    onClick: () => {
      // Consume the flag on every click so a stray flag can't linger past this tap.
      const wasTouch = openedByTouch.current;
      openedByTouch.current = false;
      // Mouse already toggled on pointerdown; keyboard toggled on keydown. Only a
      // touch tap (whose pointerdown we suppressed) opens here.
      if (wasTouch && !disabled) toggle();
    },
  };
}
