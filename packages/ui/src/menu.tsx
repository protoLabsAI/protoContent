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
import { createContext, forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import * as RDropdown from "@radix-ui/react-dropdown-menu";
import { cx } from "./internal";
import { Badge } from "./primitives";
import { Input } from "./forms";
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

/** Escape handler a MenuFilter registers with its enclosing Menu. Called from the
 *  Menu's `onEscapeKeyDown`; calling `preventDefault` keeps the menu open (the filter
 *  clears its text instead), leaving it alone lets Radix dismiss the menu. */
type FilterEscapeHandler = (event: { preventDefault: () => void }) => void;
const MenuFilterRegistryContext = createContext<((handler: FilterEscapeHandler | null) => void) | null>(null);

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
  // A MenuFilter child registers its two-step Escape here (clear text, then close). With
  // no filter nothing is registered, so Escape keeps Radix's default dismiss — existing
  // behaviour is unchanged.
  const filterEscapeRef = useRef<FilterEscapeHandler | null>(null);
  const registerFilterEscape = useCallback((handler: FilterEscapeHandler | null) => {
    filterEscapeRef.current = handler;
  }, []);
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
        <RDropdown.Content
          className={cx("pl-menu", className)}
          align={align}
          sideOffset={4}
          collisionPadding={8}
          loop
          onEscapeKeyDown={(event) => {
            // Delegate to a MenuFilter child if one is present: the first Escape with
            // text clears it and calls preventDefault to keep this menu open; an empty
            // box (or no filter) leaves the event alone, so Radix dismisses as before.
            filterEscapeRef.current?.(event);
          }}
        >
          {/* Publish this menu's in-scope mount node to descendant MenuSubs so their
              SubContent portals into the SAME node — inside the originating scope but
              OUTSIDE this scrolling content — instead of mounting beneath it (where the
              overflow would clip a side-opening submenu). Renders no DOM; markup unchanged. */}
          <MenuFilterRegistryContext.Provider value={registerFilterEscape}>
            <ScopedThemeContainerProvider container={container}>{children}</ScopedThemeContainerProvider>
          </MenuFilterRegistryContext.Provider>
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
          // Stop pointerup too: having stopped pointerdown, the Item would otherwise see a
          // pointerup with no pointerdown, which Radix answers with a synthetic click on the
          // Item, selecting the row (protoAgent#4732: starring an agent navigated to it).
          onPointerUp={(e) => e.stopPropagation()}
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

/** A collapsible section inside a Menu. The header is a focusable row (role="menuitem",
 *  `aria-expanded`) with a rotating chevron, the section `label`, and an optional `count`
 *  Badge; the section's rows are its children. Toggling the header NEVER closes the menu
 *  — Enter, Space and click toggle it; Left Arrow collapses, Right Arrow expands. When
 *  collapsed the children are not rendered, so Radix's arrow-key roving focus skips
 *  straight past them. Controlled via `collapsed` / `onCollapsedChange`, or uncontrolled
 *  from `defaultCollapsed`. */
export function MenuGroup({
  label,
  count,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  children,
}: {
  label: ReactNode;
  /** Optional count shown as a trailing `Badge` (e.g. the number of rows in the group). */
  count?: number;
  /** Controlled collapsed state. Omit to run uncontrolled from `defaultCollapsed`. */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  children: ReactNode;
}) {
  const [uncontrolled, setUncontrolled] = useState(defaultCollapsed);
  const collapsed = collapsedProp ?? uncontrolled;
  const setCollapsed = useCallback(
    (next: boolean) => {
      if (collapsedProp === undefined) setUncontrolled(next);
      onCollapsedChange?.(next);
    },
    [collapsedProp, onCollapsedChange],
  );
  return (
    <>
      <RDropdown.Item
        className="pl-menu__item pl-menu__group-head"
        aria-expanded={!collapsed}
        // Toggling must not dismiss the menu. Radix's MenuItem only closes the menu when
        // the select event is NOT defaultPrevented, so preventing it here toggles the
        // section and leaves the menu open. Enter, Space and click all route through here.
        onSelect={(event) => {
          event.preventDefault();
          setCollapsed(!collapsed);
        }}
        // Left Arrow collapses; Right Arrow expands. Each acts only when there is work to
        // do, so an open header still lets the next ArrowDown fall through to its first
        // child and a collapsed header leaves ArrowLeft to Radix.
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" && collapsed) {
            event.preventDefault();
            event.stopPropagation();
            setCollapsed(false);
          } else if (event.key === "ArrowLeft" && !collapsed) {
            event.preventDefault();
            event.stopPropagation();
            setCollapsed(true);
          }
        }}
      >
        <span className="pl-menu__group-chevron" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </span>
        <span className="pl-menu__label">{label}</span>
        {count != null && <Badge status="neutral">{count}</Badge>}
      </RDropdown.Item>
      {!collapsed && children}
    </>
  );
}

/** A text box pinned at the top of a Menu — the supported way to filter a Menu's rows,
 *  where Radix's typeahead would otherwise swallow every keystroke. While the box has
 *  focus: typed characters stay in it (never the menu's typeahead); Down Arrow moves
 *  focus into the first row and Up Arrow from that first row comes back here; Enter calls
 *  `onSubmit` (the consumer typically switches to the top match); Escape clears the text
 *  first and closes the menu only once the box is already empty. Controlled via `value` /
 *  `onValueChange`; a clear button (DS `Input`) shows while there is text. */
export function MenuFilter({
  value,
  onValueChange,
  onSubmit,
  placeholder,
  clearLabel = "Clear",
  "aria-label": ariaLabel,
}: {
  value: string;
  onValueChange: (value: string) => void;
  /** Fires on Enter in the box. The consumer typically switches to the top match. */
  onSubmit?: () => void;
  placeholder?: string;
  /** Accessible name for the clear button (default "Clear"). */
  clearLabel?: string;
  /** Accessible name for the filter box. */
  "aria-label"?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const register = useContext(MenuFilterRegistryContext);
  // Keep the latest value / handler reachable from the stable listeners below (the Menu's
  // Escape delegate and the ArrowUp capture listener) without re-subscribing per keystroke.
  const valueRef = useRef(value);
  valueRef.current = value;
  const onValueChangeRef = useRef(onValueChange);
  onValueChangeRef.current = onValueChange;

  const menuContent = () =>
    wrapRef.current?.closest("[data-radix-menu-content]") ?? wrapRef.current?.closest('[role="menu"]') ?? null;
  const firstItem = () =>
    menuContent()?.querySelector<HTMLElement>(
      '[role="menuitem"]:not([data-disabled]),[role="menuitemradio"]:not([data-disabled]),[role="menuitemcheckbox"]:not([data-disabled])',
    ) ?? null;

  // Register the two-step Escape with the enclosing Menu (see Menu's onEscapeKeyDown): a
  // first Escape with text clears it and keeps the menu open; an empty box leaves the
  // event to Radix, which closes the menu and returns focus to the trigger. Outside a Menu
  // (no provider) this is a no-op.
  useEffect(() => {
    if (!register) return;
    const handler: FilterEscapeHandler = (event) => {
      if (valueRef.current) {
        event.preventDefault();
        onValueChangeRef.current("");
      }
    };
    register(handler);
    return () => register(null);
  }, [register]);

  // Up Arrow from the first row hands focus back to the box. The first row is a Radix
  // roving-focus item whose own handler would move focus between rows, so this is caught
  // in the capture phase on the menu content — before that handler runs — and only when
  // the first row is the focused one, leaving navigation between all other rows untouched.
  useEffect(() => {
    const content = menuContent();
    const input = wrapRef.current?.querySelector("input");
    if (!content || !input) return;
    const onCapture = (event: Event) => {
      const ke = event as KeyboardEvent;
      if (ke.key !== "ArrowUp") return;
      const first = firstItem();
      if (first && content.ownerDocument.activeElement === first) {
        ke.preventDefault();
        ke.stopPropagation();
        input.focus();
      }
    };
    content.addEventListener("keydown", onCapture, { capture: true });
    return () => content.removeEventListener("keydown", onCapture, { capture: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const searchIcon = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );

  return (
    <div className="pl-menu__filter" ref={wrapRef}>
      <Input
        type="text"
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoComplete="off"
        spellCheck={false}
        icon={searchIcon}
        clearLabel={clearLabel}
        onClear={
          value
            ? () => {
                onValueChange("");
                wrapRef.current?.querySelector("input")?.focus();
              }
            : undefined
        }
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            event.stopPropagation();
            firstItem()?.focus();
            return;
          }
          if (event.key === "Enter") {
            event.preventDefault();
            event.stopPropagation();
            onSubmit?.();
            return;
          }
          // Printable keys stay in the box: stop them reaching the menu's typeahead, which
          // would otherwise jump roving focus to a matching row. Escape is owned by the
          // Menu's onEscapeKeyDown delegate (clear-then-close); modifier combos pass through.
          if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.stopPropagation();
          }
        }}
      />
    </div>
  );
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
