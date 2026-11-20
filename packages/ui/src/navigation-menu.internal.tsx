// Navigation menu — PRIVATE, pre-public foundation for protoContent#609.
//
// This module is intentionally NOT part of the package's public export surface: it has
// no entry in package.json `exports` and is not re-exported from any barrel
// (./navigation, ./menu, etc.), so — exactly like ./internal — it can only be imported
// from within @protolabsai/ui's own src (and its tests). Importing it into a public
// barrel or adding a public `exports` entry would widen this card's dispatch.
//
// What it provides:
//   • foundation A — a minimal, independently usable Radix DropdownMenu root/content
//     composition that adds a CONTROLLED single-select radio group on top of the SAME
//     visual + positioning contract the public Menu (./menu) already ships — `pl-menu`,
//     `modal={false}`, `sideOffset={4}`, `collisionPadding={8}`, `loop`, and the Radix
//     available-height cap — rather than a parallel visual system. Radix owns ALL
//     keyboard navigation, roving focus, typeahead and collision-aware positioning;
//     this file only wires slots, classes and accessible names. No custom key loop.
//   • foundation B — an opt-in close-autofocus editor handoff (`useEditorHandoff` +
//     `RenameMenuItem`) that, for an explicit rename, suppresses Radix's return-to-
//     trigger autofocus for a single close and hands focus to an editor mounted OUTSIDE
//     the menu. See the block comment on `useEditorHandoff`.
//   • foundation C — the MAIN content portal is routed through the shared scoped-theme
//     boundary (`useScopedThemePortal`, ./scoped-theme-portal.internal) so the portaled
//     content stays inside the ORIGINATING theme scope and inherits its --pl-* tokens via
//     the native cascade, instead of painting from the root theme / document.body.
//   • foundation D — that same scoped-theme boundary now also covers the NESTED submenu
//     portal: this menu publishes its resolved in-scope mount node to descendant submenus
//     (`ScopedThemeContainerProvider`, ./scoped-theme-portal.internal), and the public
//     MenuSub (./menu, reused here for management rows) portals its SubContent into THAT
//     shared node. A submenu opened from inside a scoped menu therefore resolves the
//     applicable --pl-* scope from the same originating scope as the main content — not
//     document.body / the root theme — while mounting OUTSIDE the scrolling main content, so
//     a side-opening submenu is never clipped by its overflow. The shared node sits at the
//     menu-root scope, so MenuSub additionally forwards any NEARER --pl-* override wrapped
//     around a submenu's own trigger inside the content onto its SubContent, resolving the
//     subtrigger's applicable scope (not only the menu-root scope). This completes the
//     white-label inheritance contract across BOTH portal boundaries. The file adds nothing
//     submenu-specific beyond publishing the node: it reuses the public MenuSub verbatim.
//
// It reuses the public Menu's own `MenuItem` / `MenuSub` (./menu) for management rows rather
// than parallel row components; the import is one-directional (./menu never imports this), so
// there is no circular dependency, and no new public dependency is added. The scoped-theme
// boundary it shares with the public Menu lives in its own private module
// (./scoped-theme-portal.internal) precisely so neither ./menu nor this file imports the
// other for it — no cycle.
//
// The public Menu's and MenuSub's output, API, markup and keyboard behavior are unchanged;
// only WHERE the main and submenu content mount moves into the originating scope. The
// complete scoped-portal guarantee across both boundaries now holds, while #609 stays open
// for the remaining non-foundation cards (downstream navigation consumers, ds-z33/ds-o0k).
import type { ReactNode } from "react";
import { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as RDropdown from "@radix-ui/react-dropdown-menu";
import { cx } from "./internal";
import { SCOPE_MOUNT_STYLE, ScopedThemeContainerProvider, useScopedThemePortal } from "./scoped-theme-portal.internal";
import { MenuItem } from "./menu";

export type NavigationMenuHandle = {
  /** Open the menu. Pass viewport coords (e.g. from a contextmenu event) to open at a
   *  point; omit to open at the default anchor. Mirrors the public Menu's handle. */
  open: (coords?: { x: number; y: number }) => void;
  close: () => void;
};

// ── Close-autofocus editor handoff (PRIVATE, #609 foundation B) ─────────────────────
// The default close behavior stays exactly Radix's: on dismiss — Escape, selecting a
// row, or an outside click — the DropdownMenu returns focus to its trigger. That is the
// accessible default (WCAG 2.4.3) and it is left untouched.
//
// A few management rows don't want it. "Rename" (editing a session LABEL, NOT renaming
// data attributes) closes the menu and immediately mounts an editor OUTSIDE the menu;
// returning focus to the trigger would steal it from the field the user is about to type
// in. `useEditorHandoff` arms a ONE-SHOT handoff for the next close. While armed, the
// menu's `onCloseAutoFocus` calls `event.preventDefault()`, which — through Radix's
// `composeEventHandlers` — skips the built-in return-to-trigger focus; focus is then
// handed to the editor's registered node EXACTLY ONCE, the moment both the handoff is
// armed and the node is present (whichever happens second). This is deterministic: no
// requestAnimationFrame guess, no close/reopen cycle, and never a `focus()` on an absent
// node. A fresh open discards any unconsumed handoff, so a stale arm can never suppress
// the default on a later, unrelated close.

/** A focusable editor node the handoff can hand focus to — an input, the EditableText
 *  input, any element (or object) exposing `focus()`. */
export type HandoffTarget = { focus: () => void };

export type EditorHandoff = {
  /** Arm a one-shot handoff for the NEXT menu close (call from the rename row's select —
   *  see `RenameMenuItem`). Does not move focus on its own; the handoff lands on close. */
  arm: () => void;
  /** Ref callback for the external editor's focusable node: pass the node on mount,
   *  `null` on unmount. When a handoff is armed, focus moves here once the node lands. */
  registerTarget: (node: HandoffTarget | null) => void;
  /** Menu `onCloseAutoFocus` handler. Suppresses the return-to-trigger autofocus only
   *  while a handoff is armed; otherwise it is a no-op and Radix's default stands. */
  handleCloseAutoFocus: (event: Event) => void;
  /** Drop any armed-but-unconsumed handoff — the composition calls this on open. */
  reset: () => void;
};

/** Create a close-autofocus handoff controller (see the block comment above). The
 *  returned controller is stable for the component's lifetime, so it is safe to pass as
 *  a prop, a ref callback, or an effect dependency. */
export function useEditorHandoff(): EditorHandoff {
  // `armed` governs whether the NEXT close suppresses the trigger autofocus; `owesFocus`
  // tracks whether the editor is still owed its one focus() for this handoff. They are
  // separate so consuming the focus never clears the suppression before the close event
  // has had its chance to preventDefault (the two can fire in either order).
  const armedRef = useRef(false);
  const owesFocusRef = useRef(false);
  const targetRef = useRef<HandoffTarget | null>(null);
  return useMemo(() => {
    // Hand focus to the editor once both are true — a handoff is owed and the target is
    // present — and never twice (owesFocus is cleared before focusing). Never focuses an
    // absent target.
    const handOff = () => {
      if (!owesFocusRef.current || !targetRef.current) return;
      owesFocusRef.current = false;
      targetRef.current.focus();
    };
    return {
      arm: () => {
        armedRef.current = true;
        owesFocusRef.current = true;
      },
      reset: () => {
        armedRef.current = false;
        owesFocusRef.current = false;
      },
      registerTarget: (node) => {
        targetRef.current = node;
        handOff(); // editor mounted after the close → hand off now
      },
      handleCloseAutoFocus: (event) => {
        if (!armedRef.current) return; // default close — let Radix refocus the trigger
        event.preventDefault(); // suppress the return-to-trigger steal, this close only
        armedRef.current = false; // close handled; a later close is not suppressed
        handOff(); // editor already mounted → hand off now; else registerTarget will
      },
    };
  }, []);
}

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
  /** Optional close-autofocus handoff (see `useEditorHandoff`). When supplied, the menu
   *  suppresses its return-to-trigger autofocus for an armed close and hands focus to an
   *  external editor; a fresh open clears any unconsumed handoff. Omit for the default
   *  Radix close behavior (which is also the behavior when no handoff is armed). */
  handoff?: EditorHandoff;
};

/** Root + collision-aware content, matching the public Menu's positioning contract. */
export const NavigationMenu = forwardRef<NavigationMenuHandle, NavigationMenuProps>(function NavigationMenu(
  { trigger, label, children, align = "start", onOpenChange, className, handoff },
  ref,
) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  // Portal the MAIN content into a node inside the originating theme scope (see
  // ./scoped-theme-portal.internal) so it inherits the local --pl-* cascade rather than
  // the root theme / document.body. Positioning/height/collision are unchanged.
  const { scopeRef, container } = useScopedThemePortal();
  const setOpenState = useCallback(
    (o: boolean) => {
      // A fresh open discards any armed-but-unconsumed handoff so it can never suppress
      // the default trigger autofocus on a later, unrelated close.
      if (o) handoff?.reset();
      setOpen(o);
      onOpenChange?.(o);
    },
    [handoff, onOpenChange],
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
      {/* Zero-box mount node — commits here, inside the originating scope, and hosts the
          portaled content so the local token cascade reaches it. It carries no layout (the
          content is position:fixed). It is deliberately NOT aria-hidden: the portaled menu
          content is its DOM descendant, so aria-hidden would hide the whole open menu from
          assistive technology; the empty node contributes nothing to the a11y tree itself. */}
      <span ref={scopeRef} style={SCOPE_MOUNT_STYLE} />
      <RDropdown.Portal container={container ?? undefined}>
        <RDropdown.Content
          className={cx("pl-menu", className)}
          aria-label={label}
          align={align}
          sideOffset={4}
          collisionPadding={8}
          loop
          // No handoff (or an unarmed one) → undefined / a no-op, so Radix's default
          // return-to-trigger autofocus stands unchanged. An armed handoff preventDefaults
          // here to suppress that steal for a single close.
          onCloseAutoFocus={handoff?.handleCloseAutoFocus}
        >
          {/* Publish this menu's in-scope mount node to descendant management MenuSubs so
              their SubContent portals into the SAME node — inside the originating scope but
              OUTSIDE this scrolling content — rather than beneath it (where the overflow
              would clip a side-opening submenu). Renders no DOM; markup unchanged. */}
          <ScopedThemeContainerProvider container={container}>{children}</ScopedThemeContainerProvider>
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
  /** Accessible name for the row. Overrides the name built from the primary label — use it to
   *  fold the (aria-hidden) badge's meaning into the name, e.g. "Home, 3 new". Typeahead still
   *  follows `textValue`. Omitted → no `aria-label` attribute is rendered. */
  ariaLabel?: string;
  disabled?: boolean;
  /** Rich primary label slot — may be any ReactNode (emphasis, truncation, etc.). */
  children: ReactNode;
};

/** A single radio row. Radix emits role="menuitemradio" + aria-checked and owns
 *  selection on pointer / Enter / Space (skipping disabled rows). The check indicator,
 *  icon and badge are `aria-hidden` so only the primary label contributes to the
 *  accessible name; `textValue` keeps typeahead label-only for the same reason. */
export function RadioItem({ value, textValue, icon, badge, ariaLabel, disabled, children }: RadioItemProps) {
  return (
    <RDropdown.RadioItem
      className="pl-menu__item pl-menu__item--radio"
      value={value}
      textValue={textValue}
      aria-label={ariaLabel}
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

export type RenameMenuItemProps = {
  /** The handoff controller shared with the external editor (from `useEditorHandoff`). */
  handoff: EditorHandoff;
  /** Leading decorative icon, forwarded to the underlying MenuItem. */
  icon?: ReactNode;
  disabled?: boolean;
  /** Runs right after the handoff is armed — flip the app state that mounts the editor
   *  here (e.g. start an EditableText session on the session label). */
  onSelect?: () => void;
  children: ReactNode;
};

/** A management row that edits a session label ("Rename…"). Selecting it arms a one-shot
 *  focus handoff and then runs `onSelect` (which mounts the editor). The menu closes
 *  EXACTLY ONCE via the public MenuItem's default select behavior; because the close is
 *  armed, the return-to-trigger autofocus is suppressed and the mounted editor keeps
 *  focus. This reuses the public MenuItem's markup and keyboard behavior verbatim — no
 *  parallel row — and adds no public export. Place it OUTSIDE any RadioGroup, like other
 *  management rows. */
export function RenameMenuItem({ handoff, icon, disabled, onSelect, children }: RenameMenuItemProps) {
  return (
    <MenuItem
      icon={icon}
      disabled={disabled}
      onSelect={() => {
        handoff.arm();
        onSelect?.();
      }}
    >
      {children}
    </MenuItem>
  );
}
