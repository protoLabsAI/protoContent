// Menu / DropdownMenu — Radix owns keyboard nav, focus management, and
// collision-aware positioning (the reason this lives in the DS rather than being
// re-rolled per app). Styling is token-only over --pl-*. Supports a standard
// click trigger AND imperative open-at-coordinates for right-click / context menus.
import type { ReactNode } from "react";
import { forwardRef, useCallback, useImperativeHandle, useState } from "react";
import * as RDropdown from "@radix-ui/react-dropdown-menu";
import { cx } from "./internal";

export type MenuHandle = {
  /** Open the menu. Pass viewport coords (e.g. from a contextmenu event) to
   *  open at a point; omit to open at the default anchor. */
  open: (coords?: { x: number; y: number }) => void;
  close: () => void;
};

export type MenuProps = {
  /** Standard trigger (click to open). Omit and drive via the ref's
   *  open({x,y}) for right-click / imperative menus. */
  trigger?: ReactNode;
  children: ReactNode;
  align?: "start" | "center" | "end";
  /** Fires on open/close — e.g. to clear the app's context state on dismiss. */
  onOpenChange?: (open: boolean) => void;
};

export const Menu = forwardRef<MenuHandle, MenuProps>(function Menu(
  { trigger, children, align = "start", onOpenChange },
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
        <RDropdown.Content className="pl-menu" align={align} sideOffset={4} collisionPadding={8} loop>
          {children}
        </RDropdown.Content>
      </RDropdown.Portal>
    </RDropdown.Root>
  );
});

export function MenuItem({
  icon,
  disabled,
  destructive,
  onSelect,
  children,
}: {
  icon?: ReactNode;
  disabled?: boolean;
  /** Error-toned (delete, remove, etc.). */
  destructive?: boolean;
  onSelect?: () => void;
  children: ReactNode;
}) {
  return (
    <RDropdown.Item
      className={cx("pl-menu__item", destructive && "pl-menu__item--destructive")}
      disabled={disabled}
      onSelect={onSelect}
    >
      {icon != null && (
        <span className="pl-menu__icon" aria-hidden>
          {icon}
        </span>
      )}
      <span className="pl-menu__label">{children}</span>
    </RDropdown.Item>
  );
}

export function MenuSeparator() {
  return <RDropdown.Separator className="pl-menu__sep" />;
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <RDropdown.Label className="pl-menu__group-label">{children}</RDropdown.Label>;
}

/** Nested submenu — put MenuItem/MenuSeparator children inside. */
export function MenuSub({
  label,
  icon,
  children,
}: {
  label: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <RDropdown.Sub>
      <RDropdown.SubTrigger className="pl-menu__item pl-menu__subtrigger">
        {icon != null && (
          <span className="pl-menu__icon" aria-hidden>
            {icon}
          </span>
        )}
        <span className="pl-menu__label">{label}</span>
        <span className="pl-menu__subarrow" aria-hidden>
          ›
        </span>
      </RDropdown.SubTrigger>
      <RDropdown.Portal>
        <RDropdown.SubContent className="pl-menu" sideOffset={2} alignOffset={-4} collisionPadding={8}>
          {children}
        </RDropdown.SubContent>
      </RDropdown.Portal>
    </RDropdown.Sub>
  );
}
