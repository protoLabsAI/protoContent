// Menu / DropdownMenu — Radix owns keyboard nav, focus management, and
// collision-aware positioning (the reason this lives in the DS rather than being
// re-rolled per app). Styling is token-only over --pl-*. Supports a standard
// click trigger AND imperative open-at-coordinates for right-click / context menus.
//
// Both portal boundaries — the main content AND each nested MenuSub's SubContent —
// resolve the SAME in-scope mount node (./scoped-theme-portal.internal), so a menu opened
// from a locally-scoped theme (a light island in a dark page, a white-label consumer's
// --pl-* overrides) inherits that scope's tokens across every portal hop instead of
// painting from the root theme / document.body. The main menu resolves the node once and
// publishes it to its submenus, so nested SubContent mounts beside the main content —
// inside the originating scope but OUTSIDE the scrolling main content, never clipped by it.
// Because that shared node sits at the menu-root scope, a submenu additionally forwards any
// NEARER --pl-* override wrapped around its own trigger inside the main content onto the
// SubContent (see MenuSub), so the submenu resolves the subtrigger's applicable scope — not
// just the menu-root scope — across the second boundary.
import type { ReactNode } from "react";
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import * as RDropdown from "@radix-ui/react-dropdown-menu";
import { cx } from "./internal";
import { useTouchTriggerProps } from "./touch-trigger.internal";
import {
  collectScopedTokenOverrides,
  SCOPE_MOUNT_STYLE,
  ScopedThemeContainerProvider,
  useInheritedScopeContainer,
  useScopedThemePortal,
} from "./scoped-theme-portal.internal";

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
  // On touch/pen, open on the trailing click instead of Radix's pointerdown toggle, so a single
  // tap doesn't open-then-immediately-close the menu (protoAgent#4534). Routed through
  // setOpenState so onOpenChange still fires once per tap; composes with any handlers a consumer
  // put on a custom `trigger` element (Slot/asChild). Mouse/keyboard behaviour is unchanged, and
  // the anchor-only imperative open({x,y}) path is untouched.
  const touchTrigger = useTouchTriggerProps({ open, setOpen: setOpenState });
  return (
    <RDropdown.Root open={open} onOpenChange={setOpenState} modal={false}>
      {trigger != null ? (
        <RDropdown.Trigger asChild {...touchTrigger}>
          {trigger}
        </RDropdown.Trigger>
      ) : (
        <RDropdown.Trigger asChild {...touchTrigger}>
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
          {/* Publish this menu's in-scope mount node to descendant MenuSubs so their
              SubContent portals into the SAME node — inside the originating scope but
              OUTSIDE this scrolling content — instead of mounting beneath it (where the
              overflow would clip a side-opening submenu). Renders no DOM; markup unchanged. */}
          <ScopedThemeContainerProvider container={container}>{children}</ScopedThemeContainerProvider>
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
  // Portal the nested SubContent into the SHARED in-scope mount node published by the
  // enclosing Menu/NavigationMenu (see ./scoped-theme-portal.internal). That node lives in
  // the originating theme scope but OUTSIDE the scrolling main `.pl-menu` content, so the
  // submenu is a SIBLING of the main content rather than a descendant of its scroll
  // container — a side-opening submenu is never clipped by the main menu's `overflow`.
  //
  // A BARE MenuSub — composed inside a raw Radix dropdown with NO enclosing provider — keeps
  // Radix's ORIGINAL document.body portal (`container` resolves to undefined). It must NOT
  // resolve an own mount node next to the subtrigger: the subtrigger lives inside the raw
  // parent's scrolling content (`.pl-menu` is `overflow-y: auto`), so an own node beside it
  // would mount the SubContent INSIDE that scroll container and clip a side-opening submenu —
  // whereas Radix's default escapes to document.body. Only the menu ROOT can publish an
  // out-of-scroll node (its mount node sits next to the TRIGGER, outside the content); there
  // is no out-of-scroll node to resolve from beside a subtrigger, so the bare fallback is the
  // body portal, exactly as before this slice (usable with no scope present, nothing forwarded).
  //
  // The shared node commits at the MENU ROOT scope, though, which is OUTSIDE any nearer
  // scope a consumer may wrap around this submenu's trigger INSIDE the main content (e.g. a
  // management region that re-skins its own --pl-* tokens). Portaling to the shared node
  // alone would drop those nearer overrides. So on open we read the --pl-* overrides that
  // apply AT the actual subtrigger but would be lost by the portal (every applicable value —
  // color, spacing, radius, font, any custom consumer property — never a data-theme copy or
  // a color whitelist; discovered from the live computed cascade AND inline declarations, so
  // a stylesheet-defined nearer scope is not missed) and forward them onto the SubContent.
  // The submenu therefore resolves the subtrigger's APPLICABLE scope across this second portal
  // boundary exactly as it would in place: the shared scope by inheritance plus any nearer
  // override by this forward. We read live on each open, so a reopened submenu reflects a
  // changed override, never a stale value. Radix submenu positioning (side/align/collision),
  // the height cap and keyboard ownership are unchanged; the forward only adds inherited
  // --pl-* custom properties to the content, never a layout/positioning style or a class.
  const inheritedContainer = useInheritedScopeContainer();
  // A real published node → portal into it (shared out-of-scroll scope). `null` (still
  // resolving) or `undefined` (bare, no provider) → Radix's document.body default.
  const container = inheritedContainer ?? undefined;
  const subTriggerRef = useRef<HTMLDivElement>(null);
  const [forwardedScope, setForwardedScope] = useState<Record<string, string>>({});
  const onSubOpenChange = useCallback(
    (nextOpen: boolean) => {
      // Only (re)compute on OPEN, and only when a shared in-scope node was actually published
      // (a real element — not `undefined`/bare, not `null`/still-resolving): the subtrigger is
      // mounted and the live cascade reflects the current scope, so a reopen after a scope
      // re-skin uses the CURRENT values rather than a stale snapshot. A bare MenuSub portals to
      // body with no shared menu-root scope to escape, so there is nothing to forward.
      if (nextOpen && inheritedContainer && subTriggerRef.current) {
        setForwardedScope(collectScopedTokenOverrides(subTriggerRef.current, inheritedContainer));
      }
    },
    [inheritedContainer],
  );
  // Omit the style entirely when nothing needs forwarding so the SubContent's inline style /
  // class list are byte-for-byte unchanged in the common case (no nearer override).
  const forwardStyle = Object.keys(forwardedScope).length > 0 ? forwardedScope : undefined;
  return (
    <RDropdown.Sub onOpenChange={onSubOpenChange}>
      <RDropdown.SubTrigger ref={subTriggerRef} className="pl-menu__item pl-menu__subtrigger">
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
      {/* No own mount node is rendered here. Inside a Menu/NavigationMenu the SubContent
          reuses the shared OUT-OF-SCROLL node the root published, so nothing mounts inside the
          scrolling content. A bare MenuSub keeps Radix's document.body portal (an own node
          beside the subtrigger would sit INSIDE the parent's scroll container and clip the
          submenu — see the block comment above). */}
      <RDropdown.Portal container={container ?? undefined}>
        {/* `style` carries only the forwarded --pl-* custom properties — Radix merges it onto
            the content element (positioning lives on a separate floating wrapper), so the
            forward can never perturb placement, collision or the available-height cap. */}
        <RDropdown.SubContent
          className="pl-menu"
          style={forwardStyle}
          sideOffset={2}
          alignOffset={-4}
          collisionPadding={8}
        >
          {children}
        </RDropdown.SubContent>
      </RDropdown.Portal>
    </RDropdown.Sub>
  );
}
