// Menu / DropdownMenu — Radix owns keyboard nav, focus management, and
// collision-aware positioning (the reason this lives in the DS rather than being
// re-rolled per app). Styling is token-only over --pl-*. Supports a standard
// click trigger AND imperative open-at-coordinates for right-click / context menus.
//
// Both portal boundaries — the main content AND each nested MenuSub's SubContent —
// route through the SAME shared scoped-theme boundary (./scoped-theme-portal.internal),
// so a menu opened from a locally-scoped theme (a light island in a dark page, a
// white-label consumer's --pl-* overrides) inherits that scope's tokens across every
// portal hop instead of painting from the root theme / document.body.
import type { ReactNode } from "react";
import { forwardRef, useCallback, useImperativeHandle, useState } from "react";
import * as RDropdown from "@radix-ui/react-dropdown-menu";
import { cx } from "./internal";
import { SCOPE_MOUNT_STYLE, useScopedThemePortal } from "./scoped-theme-portal.internal";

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
  /** Extra class(es) merged onto the menu content alongside `pl-menu`. */
  className?: string;
};

export const Menu = forwardRef<MenuHandle, MenuProps>(function Menu(
  { trigger, children, align = "start", onOpenChange, className },
  ref,
) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  // Portal the content into a node inside the originating theme scope (shared with the
  // private NavigationMenu, see ./scoped-theme-portal.internal) so a menu opened from a
  // locally-scoped theme — a light island in a dark page, a white-label consumer's --pl-*
  // overrides — inherits that scope's tokens instead of the root theme / document.body.
  // The public API, content markup/classes, positioning, height and keyboard are unchanged;
  // only the portal's mount location moves into scope.
  const { scopeRef, container } = useScopedThemePortal();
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
      {/* Zero-box mount node — commits inside the originating scope and hosts the portaled
          content so the local token cascade reaches it (see ./scoped-theme-portal.internal).
          `display: contents` means no layout/visual impact; it is purely a cascade carrier.
          It is deliberately NOT aria-hidden: the portaled menu content is its DOM descendant,
          so aria-hidden would hide the whole open menu from assistive technology; the empty
          node contributes nothing to the a11y tree on its own. */}
      <span ref={scopeRef} style={SCOPE_MOUNT_STYLE} />
      <RDropdown.Portal container={container ?? undefined}>
        {/* The public Menu intentionally keeps Radix's default close-autofocus: on
            dismiss, focus returns to the trigger (WCAG 2.4.3). The opt-in editor
            handoff that suppresses that return for a single close lives in the private
            navigation-menu.internal composition (#609), not here — this surface's
            behavior, markup and keyboard contract are unchanged. The scoped-theme portal
            boundary (#609 C) only moves WHERE the content mounts (into the originating
            scope), never its class list, positioning or keyboard. */}
        <RDropdown.Content className={cx("pl-menu", className)} align={align} sideOffset={4} collisionPadding={8} loop>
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
  action,
  children,
}: {
  icon?: ReactNode;
  disabled?: boolean;
  /** Error-toned (delete, remove, etc.). */
  destructive?: boolean;
  onSelect?: () => void;
  /** Optional trailing secondary action — its own click target (with `aria-label`),
   *  rendered after the label. Activating it runs `action.onClick` WITHOUT triggering
   *  the row's `onSelect` (and without closing the menu). For rows that carry a primary
   *  action (the row) plus a secondary one — e.g. navigate vs. "open in a new window".
   *  a11y note: mouse + Enter/Space on the action work; it's Tab-reachable but, like any
   *  nested control in a roving-focus menu, not part of the arrow-key item cycle. */
  action?: { icon: ReactNode; label: string; onClick: () => void; disabled?: boolean };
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
      {action && (
        <span
          className="pl-menu__action"
          role="button"
          tabIndex={action.disabled ? -1 : 0}
          aria-label={action.label}
          aria-disabled={action.disabled || undefined}
          title={action.label}
          // This is a SECOND action on the same row — keep the row's onSelect (and the
          // menu's close-on-select) from firing by stopping the event before it reaches
          // the Radix Item; Enter/Space activate the action directly.
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (!action.disabled) action.onClick();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.stopPropagation();
              e.preventDefault();
              if (!action.disabled) action.onClick();
            }
          }}
        >
          {action.icon}
        </span>
      )}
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
  // Route the nested SubContent through the SAME shared scoped-theme boundary the main
  // content uses (see ./scoped-theme-portal.internal). The mount node commits next to the
  // SubTrigger — which itself lives INSIDE the already-scoped main content — so the
  // applicable --pl-* scope is resolved from the actual submenu trigger / main scoped
  // content, NEVER document.body or the root theme. The full inherited cascade (color,
  // spacing, radius, font, any custom consumer property, and local overrides) therefore
  // reaches the submenu across this second portal boundary, exactly as it does the first.
  // Radix submenu positioning (side/align/collision), the height cap and keyboard
  // ownership are unchanged; only WHERE the content mounts moves into scope. MenuSub stays
  // usable outside any radio group / scope: with no local scope the mount node sits in the
  // trigger's cascade (document.body when there is none), i.e. Radix's original behavior.
  const { scopeRef, container } = useScopedThemePortal();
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
      {/* Zero-box, display:contents mount node committed inside the main content (which is
          itself in the originating scope), hosting the portaled SubContent so the local
          cascade reaches it. Like the main portal's node it is deliberately NOT aria-hidden
          (it is an ancestor of the open submenu, which must stay in the a11y tree) and sets
          no pointer-events — it is a pure, inert cascade carrier. */}
      <span ref={scopeRef} style={SCOPE_MOUNT_STYLE} />
      <RDropdown.Portal container={container ?? undefined}>
        <RDropdown.SubContent className="pl-menu" sideOffset={2} alignOffset={-4} collisionPadding={8}>
          {children}
        </RDropdown.SubContent>
      </RDropdown.Portal>
    </RDropdown.Sub>
  );
}
