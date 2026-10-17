// Scoped-theme portal boundary — PRIVATE, pre-public foundation for protoContent#609.
//
// Like ./internal and ./navigation-menu.internal, this module is intentionally NOT part
// of the package's public export surface: it has no `exports` entry and is not
// re-exported from any barrel, so it can only be imported from within @protolabsai/ui's
// own src (and its tests). It imports from neither ./menu nor ./navigation-menu.internal,
// so both can consume it without a circular import — it is the shared seam that lets the
// public Menu (./menu) and the private NavigationMenu (./navigation-menu.internal) reuse
// ONE boundary rather than each rolling its own.
//
// Why it exists: a Radix menu/popover portals its content to document.body by default,
// which escapes any locally-scoped theme the trigger lived under — a light island inside
// a dark page, a white-label consumer's --pl-* overrides. The floating content would then
// paint from the ROOT theme (or document.body) instead of the ORIGINATING scope, so the
// menu would read the wrong background, text, spacing, radius, font, and any custom
// consumer token.
import type { RefObject } from "react";
import { useLayoutEffect, useRef, useState } from "react";

/** Style for the in-scope mount node rendered next to the trigger. `display: contents`
 *  generates no box, so the node has ZERO layout/visual impact while still carrying the
 *  local --pl-* cascade to its portaled descendant (inheritance follows the DOM tree, not
 *  layout). It must NOT be `display: none`, which would hide the portaled content.
 *
 *  Deliberately NO `pointer-events: none`: generating no box, the node cannot capture
 *  pointer events itself, so it needs no opting out — and `pointer-events` is an INHERITED
 *  property, so setting `none` here would cascade onto the portaled menu content and make
 *  its items uninteractive (the `.pl-menu` content does not reset it). Shared so the public
 *  Menu and the private NavigationMenu render an identical, inert mount node. */
export const SCOPE_MOUNT_STYLE = { display: "contents" } as const;

export type ScopedThemePortal<T extends HTMLElement = HTMLSpanElement> = {
  /** Ref for an in-scope mount node. Render the node (a zero-box element) next to the
   *  trigger so it commits INSIDE the local theme scope, wherever the menu is used. Do NOT
   *  mark it aria-hidden: the portaled menu content becomes its DOM descendant, and
   *  aria-hidden would remove the whole open menu from the accessibility tree. The empty
   *  node carries no role or content, so it contributes nothing to the a11y tree on its own. */
  scopeRef: RefObject<T | null>;
  /** The resolved Radix Portal `container`: the in-scope mount node once it has committed,
   *  else null (Radix then falls back to document.body — only while the menu is still
   *  closed and nothing is portaled). */
  container: T | null;
};

/**
 * Resolve a Radix Portal container that lives in the ORIGINATING theme scope.
 *
 * Render the returned `scopeRef` node next to the trigger (it mounts wherever the menu is
 * used, i.e. inside the local theme scope), then hand `container` to the Radix Portal. The
 * floating content becomes a DOM descendant of that in-scope node, so EVERY applicable
 * inherited --pl-* custom property — color, spacing, font, radius, and any custom consumer
 * property — reaches it through the native CSS cascade. Nothing is snapshotted or
 * enumerated: no token is hardcoded, data-theme is not copied, and because the cascade is
 * live a changed override is picked up on the NEXT open (never a stale root/body value).
 *
 * Positioning / height / collision are unchanged: Radix still measures the trigger and
 * renders the content `position: fixed`, so the zero-box mount node does not participate
 * in layout and the existing pl-menu rules — min-width, the
 * --radix-dropdown-menu-content-available-height cap, overflow — still apply. Like any
 * fixed-positioned content this assumes the originating scope does not itself establish a
 * containing block via `transform`/`filter`/`perspective`; DS theme scopes are token-only,
 * so this holds. The same hook is reused for NESTED submenu portals (MenuSub's SubContent,
 * #609 D): its mount node commits inside the already-scoped main content, so the submenu
 * resolves the applicable scope from the actual submenu trigger / main content, not the
 * root/body — one boundary covering both portal hops.
 */
export function useScopedThemePortal<T extends HTMLElement = HTMLSpanElement>(): ScopedThemePortal<T> {
  const scopeRef = useRef<T | null>(null);
  // State (not just the ref) so resolving the container re-renders the Portal into it. The
  // mount node is stable for the component's lifetime; the cascade is live, so reopening
  // after a scope override changes needs no re-resolve. Runs in a layout effect so the
  // container is set before paint — a programmatic open never flashes content to body.
  const [container, setContainer] = useState<T | null>(null);
  useLayoutEffect(() => {
    setContainer(scopeRef.current);
  }, []);
  return { scopeRef, container };
}
