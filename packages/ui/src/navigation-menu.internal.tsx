// Navigation menu — PRIVATE, pre-public foundation A for protoContent#609.
//
// This module is intentionally NOT part of the package's public export surface: it has
// no entry in package.json `exports` and is not re-exported from any barrel
// (./navigation, ./menu, etc.), so — exactly like ./internal — it can only be imported
// from within @protolabsai/ui's own src (and its tests). Importing it into a public
// barrel or adding a public `exports` entry would widen this card's dispatch.
//
// What it provides: a minimal, independently usable Radix DropdownMenu root/content
// composition that adds a CONTROLLED single-select radio group on top of the SAME
// visual + positioning contract the public Menu (./menu) already ships — `pl-menu`,
// `modal={false}`, `sideOffset={4}`, `collisionPadding={8}`, `loop`, and the Radix
// available-height cap — rather than a parallel visual system. Radix owns ALL keyboard
// navigation, roving focus, typeahead and collision-aware positioning; this file only
// wires slots, classes and accessible names. No custom key loop, no new dependency.
//
// Scope boundaries (deliberately deferred to later #609 cards): scoped portals and
// explicit autofocus / focus handoff are NOT implemented here. The public Menu is
// unchanged.
import type { ReactNode } from "react";
import { forwardRef, useCallback, useImperativeHandle, useState } from "react";
import * as RDropdown from "@radix-ui/react-dropdown-menu";
import { cx } from "./internal";

export type NavigationMenuHandle = {
  /** Open the menu. Pass viewport coords (e.g. from a contextmenu event) to open at a
   *  point; omit to open at the default anchor. Mirrors the public Menu's handle. */
  open: (coords?: { x: number; y: number }) => void;
  close: () => void;
};

export type NavigationMenuProps = {
  /** Standard trigger (click to open). Omit and drive via the ref's open({x,y}) for
   *  right-click / imperative menus. */
  trigger?: ReactNode;
  /** Accessible name for the menu surface itself (role="menu"). Required so the menu is
   *  meaningfully named rather than anonymous. */
  label: string;
  children: ReactNode;
  align?: "start" | "center" | "end";
  /** Fires on open/close. */
  onOpenChange?: (open: boolean) => void;
  /** Extra class(es) merged onto the menu content alongside `pl-menu`. */
  className?: string;
};

/** Root + collision-aware content, matching the public Menu's positioning contract. */
export const NavigationMenu = forwardRef<NavigationMenuHandle, NavigationMenuProps>(function NavigationMenu(
  { trigger, label, children, align = "start", onOpenChange, className },
  ref,
) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  const setOpenState = useCallback(
    (o: boolean) => {
      setOpen(o);
      onOpenChange?.(o);
    },
    [onOpenChange],
  );
  useImperativeHandle(
    ref,
    () => ({
      open: (c) => {
        setCoords(c ?? null);
        setOpenState(true);
      },
      close: () => setOpenState(false),
    }),
    [setOpenState],
  );
  return (
    <RDropdown.Root open={open} onOpenChange={setOpenState} modal={false}>
      {trigger != null ? (
        <RDropdown.Trigger asChild>{trigger}</RDropdown.Trigger>
      ) : (
        <RDropdown.Trigger asChild>
          <span
            aria-hidden
            className="pl-menu__anchor"
            style={coords ? { position: "fixed", left: coords.x, top: coords.y } : undefined}
          />
        </RDropdown.Trigger>
      )}
      <RDropdown.Portal>
        <RDropdown.Content
          className={cx("pl-menu", className)}
          aria-label={label}
          align={align}
          sideOffset={4}
          collisionPadding={8}
          loop
        >
          {children}
        </RDropdown.Content>
      </RDropdown.Portal>
    </RDropdown.Root>
  );
});

export type RadioGroupProps = {
  /** Accessible name for this selection group (role="group"). */
  label: string;
  /** Controlled selected value — the one `RadioItem` whose `value` matches is checked. */
  value: string;
  /** Fires with the selected value when an enabled row is activated. */
  onValueChange: (value: string) => void;
  children: ReactNode;
};

/** Controlled, single-select radio group. Radix sets role="group" and threads the
 *  value/onValueChange contract down to each `RadioItem` (role="menuitemradio"). Put
 *  ONLY RadioItems here; ordinary management rows (MenuItem/MenuSub from ./menu) belong
 *  OUTSIDE the group so they are not part of the selection set. */
export function RadioGroup({ label, value, onValueChange, children }: RadioGroupProps) {
  return (
    <RDropdown.RadioGroup
      className="pl-menu__radio-group"
      aria-label={label}
      value={value}
      onValueChange={onValueChange}
    >
      {children}
    </RDropdown.RadioGroup>
  );
}

export type RadioItemProps = {
  /** The value this row selects. */
  value: string;
  /** Plain, label-only text. Radix uses it for typeahead so matching tracks the label
   *  and NOT the badge, check indicator or icon. Keep it to the visible label text. */
  textValue: string;
  /** Leading decorative icon (excluded from the accessible name + typeahead). */
  icon?: ReactNode;
  /** Trailing decorative badge — e.g. a count or "New" (excluded from name + typeahead). */
  badge?: ReactNode;
  disabled?: boolean;
  /** Rich primary label slot — may be any ReactNode (emphasis, truncation, etc.). */
  children: ReactNode;
};

/** A single radio row. Radix emits role="menuitemradio" + aria-checked and owns
 *  selection on pointer / Enter / Space (skipping disabled rows). The check indicator,
 *  icon and badge are `aria-hidden` so only the primary label contributes to the
 *  accessible name; `textValue` keeps typeahead label-only for the same reason. */
export function RadioItem({ value, textValue, icon, badge, disabled, children }: RadioItemProps) {
  return (
    <RDropdown.RadioItem
      className="pl-menu__item pl-menu__item--radio"
      value={value}
      textValue={textValue}
      disabled={disabled}
    >
      <span className="pl-menu__radio-check" aria-hidden>
        <RDropdown.ItemIndicator>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </RDropdown.ItemIndicator>
      </span>
      {icon != null && (
        <span className="pl-menu__icon" aria-hidden>
          {icon}
        </span>
      )}
      <span className="pl-menu__label">{children}</span>
      {badge != null && (
        <span className="pl-menu__badge" aria-hidden>
          {badge}
        </span>
      )}
    </RDropdown.RadioItem>
  );
}
