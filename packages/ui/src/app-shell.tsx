// The operator-console shell, converged from protoAgent's production ADR 0035
// dual-rail layout. All three are dumb + props-driven; persistence (rail order,
// widths, active surfaces) stays app-side — AppShell is controlled.
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from "react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cx } from "./internal";
import { Drawer } from "./overlays";
import { Count } from "./primitives";

export type RailItem = {
  id: string;
  label: string;
  icon: ReactNode;
  /** Count badge (caps at "9+"). Mutually exclusive with `dot`. */
  badge?: number;
  /** Pulsing indicator, no count (e.g. a background stream). */
  dot?: boolean;
};

/** Icon + label + badge/dot — shared by the rail buttons and the drag overlay
 *  (so a dragged item keeps its count/dot). */
function RailItemInner({ item }: { item: RailItem }) {
  return (
    <>
      <span className="pl-rail__icon" aria-hidden>
        {item.icon}
      </span>
      <span className="pl-rail__label">{item.label}</span>
      {item.badge ? (
        <Count variant="rail">{item.badge > 9 ? "9+" : item.badge}</Count>
      ) : item.dot ? (
        <span className="pl-rail__dot" aria-label="active" />
      ) : null}
    </>
  );
}

type RailButtonProps = {
  item: RailItem;
  active: boolean;
  onSelect: (id: string) => void;
  onContextMenu?: (e: ReactMouseEvent, id: string) => void;
};

// Fire a rail-*background* context-menu handler only when the right-click misses an
// icon button — right-clicks on a `.pl-rail__btn` belong to the per-item handler
// (which shares the same bubbling event), so the two never both fire.
function railBackgroundContextMenu(handler?: (e: ReactMouseEvent) => void) {
  if (!handler) return undefined;
  return (e: ReactMouseEvent) => {
    if (!(e.target as HTMLElement).closest(".pl-rail__btn")) handler(e);
  };
}

/** Vertical icon rail — both the left and right rails render through this.
 *  `onContextMenu` is the integration point for the DS `Menu` (right-click →
 *  host calls menuRef.open({x,y})); the menu's registry/keying stays app-side. */
export function SurfaceRail({
  side,
  ariaLabel,
  items,
  activeId,
  onSelect,
  onContextMenu,
  onBackgroundContextMenu,
}: {
  side: "left" | "right" | "bottom";
  ariaLabel: string;
  items: RailItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onContextMenu?: (e: ReactMouseEvent, id: string) => void;
  /** Right-click on empty rail space (not an icon button) — e.g. a "restore hidden
   *  views" menu. Fires only when the click misses a `.pl-rail__btn`. */
  onBackgroundContextMenu?: (e: ReactMouseEvent) => void;
}) {
  return (
    <aside
      className={cx("pl-rail", side === "right" && "pl-rail--right", side === "bottom" && "pl-rail--bottom")}
      aria-label={ariaLabel}
      onContextMenu={railBackgroundContextMenu(onBackgroundContextMenu)}
    >
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          className={cx("pl-rail__btn", it.id === activeId && "pl-rail__btn--active")}
          title={it.label}
          aria-label={it.label}
          aria-current={it.id === activeId ? "page" : undefined}
          onClick={() => onSelect(it.id)}
          onContextMenu={onContextMenu ? (e) => onContextMenu(e, it.id) : undefined}
        >
          <RailItemInner item={it} />
        </button>
      ))}
    </aside>
  );
}

// ── Drag-and-drop rails (dnd-kit) — used by AppShell when onRailReorder is set ──

const railDropId = (side: "left" | "right" | "bottom") => `__rail__:${side}`;

function SortableRailButton({ item, active, onSelect, onContextMenu }: RailButtonProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <button
      ref={setNodeRef}
      type="button"
      style={
        transform !== null && (transform.x !== 0 || transform.y !== 0)
          ? { transform: CSS.Translate.toString(transform), transition }
          : undefined
      }
      className={cx("pl-rail__btn", active && "pl-rail__btn--active", isDragging && "pl-rail__btn--dragging")}
      title={item.label}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      onClick={() => onSelect(item.id)}
      onContextMenu={onContextMenu ? (e) => onContextMenu(e, item.id) : undefined}
      {...attributes}
      {...listeners}
    >
      <RailItemInner item={item} />
    </button>
  );
}

function SortableRail({
  side,
  ariaLabel,
  items,
  activeId,
  onSelect,
  onContextMenu,
  onBackgroundContextMenu,
}: {
  side: "left" | "right" | "bottom";
  ariaLabel: string;
  items: RailItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onContextMenu?: (e: ReactMouseEvent, id: string) => void;
  onBackgroundContextMenu?: (e: ReactMouseEvent) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: railDropId(side) });
  return (
    <aside
      ref={setNodeRef}
      className={cx(
        "pl-rail", "pl-rail--sortable",
        side === "right" && "pl-rail--right",
        side === "bottom" && "pl-rail--bottom",
        isOver && "pl-rail--over",
      )}
      aria-label={ariaLabel}
      onContextMenu={railBackgroundContextMenu(onBackgroundContextMenu)}
    >
      <SortableContext items={items.map((i) => i.id)} strategy={side === "bottom" ? horizontalListSortingStrategy : verticalListSortingStrategy}>
        {items.map((it) => (
          <SortableRailButton
            key={it.id}
            item={it}
            active={it.id === activeId}
            onSelect={onSelect}
            onContextMenu={onContextMenu}
          />
        ))}
      </SortableContext>
    </aside>
  );
}

export type MobileItem = { id: string; label: string; icon: ReactNode };

/** Mobile shell (<768px): a bottom quick-bar (first 5 pinned surfaces) + a
 *  "More" button that opens the full surface list in a DS `Drawer`. Hosts that
 *  unify "more" into their own chrome can drop the built-in tab with
 *  `moreTab={false}`. */
export function MobileNav({
  items,
  activeId,
  onSelect,
  quickBarIds,
  moreTab = true,
}: {
  items: MobileItem[];
  activeId: string;
  onSelect: (id: string) => void;
  /** Surfaces pinned to the bottom bar (first 5 used). */
  quickBarIds: string[];
  /** Render the built-in "All surfaces" (More) tab + its overflow sheet.
   *  Default true. Set false when the host provides its own "more" affordance
   *  (e.g. protoAgent's header drawer) instead of the DS one. */
  moreTab?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const byId = new Map(items.map((i) => [i.id, i] as const));
  const quick = quickBarIds
    .map((id) => byId.get(id))
    .filter((i): i is MobileItem => Boolean(i))
    .slice(0, 5);
  const pick = (id: string) => {
    onSelect(id);
    setOpen(false);
  };
  return (
    <>
      <nav className="pl-mobilenav" aria-label="Quick surfaces">
        {quick.map((it) => (
          <button
            key={it.id}
            type="button"
            className={cx("pl-mobilenav__tab", it.id === activeId && "pl-mobilenav__tab--active")}
            onClick={() => pick(it.id)}
          >
            <span className="pl-mobilenav__icon" aria-hidden>
              {it.icon}
            </span>
            <span>{it.label}</span>
          </button>
        ))}
        {moreTab && (
          <button type="button" className="pl-mobilenav__tab" onClick={() => setOpen(true)} aria-label="All surfaces">
            <span className="pl-mobilenav__icon" aria-hidden>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
            </span>
            <span>More</span>
          </button>
        )}
      </nav>
      {moreTab && (
        <Drawer open={open} onClose={() => setOpen(false)} side="right" title="Surfaces" width={280}>
          <div className="pl-mobilenav__list">
            {items.map((it) => (
              <button
                key={it.id}
                type="button"
                className={cx("pl-mobilenav__list-item", it.id === activeId && "pl-mobilenav__list-item--active")}
                onClick={() => pick(it.id)}
              >
                <span className="pl-mobilenav__icon" aria-hidden>
                  {it.icon}
                </span>
                <span>{it.label}</span>
              </button>
            ))}
          </div>
        </Drawer>
      )}
    </>
  );
}

/** True below `breakpoint` px (client-only; false on first paint). */
function useIsMobile(breakpoint: number) {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [breakpoint]);
  return mobile;
}

// `bottom` is the optional third dock (a full-width panel above the pinned util bar).
// Always populated in the callback (`[]` when no bottom dock) so consumers that don't
// use it can ignore it. (#bottom-dock)
type RailOrder = { left: string[]; right: string[]; bottom: string[] };

// An active divider/reopen gesture. `move`/`up` are the window listeners for this
// gesture (stored so they can be detached) — see the drag block in AppShell.
type DragKind = "divider" | "reopen-right" | "reopen-left";
type DragSession = { kind: DragKind; move: (e: PointerEvent) => void; up: (e: PointerEvent) => void };

export type AppShellProps = {
  leftItems: RailItem[];
  rightItems: RailItem[];
  activeLeft: string;
  activeRight: string;
  onSelect: (side: "left" | "right" | "bottom", id: string) => void;
  /** Right-click on a rail icon — wire to a DS `Menu` for move/reorder etc. */
  onRailContextMenu?: (side: "left" | "right" | "bottom", e: ReactMouseEvent, id: string) => void;
  /** Right-click on *empty* rail space (not an icon) — e.g. a "restore hidden views"
   *  menu. Fires only when the click misses a rail icon, so it never overlaps
   *  `onRailContextMenu`. Additive; omit for no background menu. */
  onRailBackgroundContextMenu?: (side: "left" | "right" | "bottom", e: ReactMouseEvent) => void;
  /** Provide to make the rails drag-to-reorder + cross-rail draggable (dnd-kit).
   *  Controlled: the host receives the new id order per side and persists it.
   *  A dragged item keeps its badge/dot in the drag overlay. */
  onRailReorder?: (next: RailOrder) => void;
  leftContent: ReactNode;
  rightContent: ReactNode;
  /** Controlled right-column width (px). */
  rightWidth: number;
  onRightWidthChange: (width: number) => void;
  rightCollapsed?: boolean;
  onCollapse?: (collapsed: boolean) => void;
  minRightWidth?: number;
  maxRightWidth?: number;
  /** Controlled left-column collapse — drives the left close button and the
   *  overdrag-left snap. Mirrors `rightCollapsed`/`onCollapse`. */
  leftCollapsed?: boolean;
  onLeftCollapse?: (collapsed: boolean) => void;
  /** Min left-column width (px). The single divider holds the left column here
   *  on the way in; dragging `OVERDRAG` px further snaps the left column closed
   *  (it stays `leftCollapsed` until the host restores it). */
  minLeftWidth?: number;
  /** Mobile (<breakpoint) config. Omit to disable the mobile shell. */
  mobileItems?: MobileItem[];
  mobileActiveId?: string;
  onMobileSelect?: (id: string) => void;
  quickBarIds?: string[];
  mobileBreakpoint?: number;
  /** Render `MobileNav`'s built-in "All surfaces" (More) tab + overflow sheet.
   *  Default true; set false when the host unifies "more" into its own chrome. */
  moreTab?: boolean;
  /** Top 48px bar — brand lockup + status/actions. Presentation only; the host
   *  fills it (compose a `Header`). Renders on both desktop and mobile. */
  header?: ReactNode;
  /** Bottom 40px track — global utility actions / status / tickers. Presentation
   *  only; the host fills it (compose a `UtilityBar`). Desktop only. */
  utilityBar?: ReactNode;
  // ── Bottom dock (third dock — a full-width panel ABOVE the pinned util bar) ──
  /** Surfaces docked at the bottom (ids only used for DnD bookkeeping; the host
   *  renders their tabs + body in `bottomContent`). Empty/omitted ⇒ no bottom dock,
   *  but the centered util-bar drop zone still accepts the first drop. */
  bottomItems?: RailItem[];
  /** Active bottom-dock surface id (highlights its icon in the bottom rail; the host
   *  renders that surface's body in `bottomContent`). */
  activeBottom?: string;
  /** The active bottom surface's body — ONE surface (like left/right content), not tabs. */
  bottomContent?: ReactNode;
  /** Controlled bottom-panel height (px) + collapse — mirrors `rightWidth`/`rightCollapsed`,
   *  on the vertical axis. The handle on top of the panel drives both. */
  bottomHeight?: number;
  onBottomHeightChange?: (height: number) => void;
  bottomCollapsed?: boolean;
  onBottomCollapse?: (collapsed: boolean) => void;
  minBottomHeight?: number;
  maxBottomHeight?: number;
  className?: string;
};

// A stable default for the item props: a fresh `[]` per render changes `propOrder`
// every render, and the rail-order re-sync effect then re-renders forever in a host
// that omits the prop (measuring the shell on mount re-triggers it every time).
const NO_RAIL_ITEMS: RailItem[] = [];

/** The full dual-rail operator shell:
 *  `[left rail][left column][resize handle][right column][right rail]`,
 *  collapsing to `MobileNav` below `mobileBreakpoint`. Controlled — the host
 *  owns the surface registry and persists rail order / widths / active state. */
export function AppShell({
  leftItems,
  rightItems,
  activeLeft,
  activeRight,
  onSelect,
  onRailContextMenu,
  onRailBackgroundContextMenu,
  onRailReorder,
  leftContent,
  rightContent,
  rightWidth,
  onRightWidthChange,
  rightCollapsed = false,
  onCollapse,
  minRightWidth = 280,
  maxRightWidth = 720,
  leftCollapsed = false,
  onLeftCollapse,
  minLeftWidth = 280,
  mobileItems,
  mobileActiveId,
  onMobileSelect,
  quickBarIds,
  mobileBreakpoint = 768,
  moreTab,
  header,
  utilityBar,
  bottomItems = NO_RAIL_ITEMS,
  activeBottom = "",
  bottomContent,
  bottomHeight = 0,
  onBottomHeightChange,
  bottomCollapsed = false,
  onBottomCollapse,
  minBottomHeight = 120,
  maxBottomHeight = 600,
  className,
}: AppShellProps) {
  const isMobile = useIsMobile(mobileBreakpoint);

  // ── bottom dock: present when it has surfaces OR is mid-resize; open = not collapsed
  // and tall enough. The handle on top of the panel drives the vertical resize/collapse
  // (mirrors the side divider, on the Y axis). The util bar stays pinned below it. ──
  const hasBottom = bottomItems.length > 0;
  const bottomOpen = hasBottom && !bottomCollapsed && bottomHeight > 8;
  // Bottom dock maximized: dragged past the content-collapse point — the content row AND
  // the util bar hide, and the panel fills to the bottom edge. Drag the handle down to exit.
  const [bottomFull, setBottomFull] = useState(false);
  // Maximized only matters while the dock is open.
  const bfull = bottomFull && bottomOpen;
  const COLLAPSE_BOTTOM = Math.round(minBottomHeight * 0.5);
  // Measure the frame so the panel can grow to the real available space — not a fixed
  // viewport fraction. `maxOpen`: tallest with the content row at 0 but the util bar still
  // shown. `maxFull`: util bar also hidden (the panel's height when maximized).
  const measureBottomBounds = useCallback(() => {
    const frame = frameRef.current;
    const frameH = frame?.clientHeight ?? (typeof window !== "undefined" ? window.innerHeight : 800);
    const headerH = (frame?.querySelector(".pl-appshell__header") as HTMLElement | null)?.offsetHeight ?? 0;
    // The util bar is `display:none` while maximized (offsetHeight 0) — fall back to its
    // resting height so exiting full doesn't over-size the panel and overflow the frame.
    const utilEl = frame?.querySelector(".pl-appshell__utility") as HTMLElement | null;
    const utilH = utilEl ? utilEl.offsetHeight || 40 : 0;
    const HANDLE = 8;
    const maxOpen = Math.max(minBottomHeight, frameH - headerH - utilH - HANDLE);
    return { maxOpen, maxFull: Math.max(maxOpen, frameH - headerH - HANDLE) };
  }, [minBottomHeight]);
  const beginBottomDrag = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      e.preventDefault();
      const startY = e.clientY;
      const { maxOpen, maxFull } = measureBottomBounds();
      const frameTop = frameRef.current?.getBoundingClientRect().top ?? 0;
      const FULL_GRAB = 24; // overshoot past content-collapse to maximize (hosts with header slack)
      const MAXIMIZE_ZONE = 12; // ...or pull the handle to the top of the frame (header-less hosts)
      const startH = bottomFull ? maxFull : bottomCollapsed ? 0 : bottomHeight;
      onBottomCollapse?.(false);
      const desired = (clientY: number) => startH + (startY - clientY);
      // Maximize on EITHER signal so it works regardless of host chrome: an overshoot past
      // maxOpen (only reachable when the shell renders a header — slack above the content
      // row) OR the handle dragged to the frame's top edge (the only signal a header-less
      // host like protoAgent can produce — its topbar lives outside the shell, so there is
      // no slack and the overshoot alone can never fire).
      const wantsFull = (clientY: number) => clientY <= frameTop + MAXIMIZE_ZONE || desired(clientY) >= maxOpen + FULL_GRAB;
      const move = (ev: PointerEvent) => {
        if (wantsFull(ev.clientY)) {
          setBottomFull(true);
        } else {
          setBottomFull(false);
          onBottomHeightChange?.(Math.max(0, Math.min(maxOpen, desired(ev.clientY))));
        }
      };
      const up = (ev: PointerEvent) => {
        const raw = desired(ev.clientY);
        if (wantsFull(ev.clientY)) {
          setBottomFull(true);
        } else if (onBottomCollapse && raw < COLLAPSE_BOTTOM) {
          setBottomFull(false);
          onBottomCollapse(true);
          onBottomHeightChange?.(Math.max(minBottomHeight, Math.min(maxOpen, startH || minBottomHeight))); // sane height for next open
        } else {
          setBottomFull(false);
          onBottomHeightChange?.(Math.max(minBottomHeight, Math.min(maxOpen, raw)));
        }
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        setDragging(false);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
      setDragging("y");
    },
    [bottomHeight, bottomCollapsed, bottomFull, minBottomHeight, measureBottomBounds, onBottomHeightChange, onBottomCollapse, COLLAPSE_BOTTOM],
  );

  // Keep the maximized flag consistent: a collapsed or empty dock is never "full".
  useEffect(() => {
    if (bottomCollapsed || !hasBottom) setBottomFull(false);
  }, [bottomCollapsed, hasBottom]);

  // ── divider + collapse/reopen drag ──
  // One divider, zero-sum: the right column is width-controlled and the left flexes,
  // so dragging grows one column as it shrinks the other. The gesture runs on WINDOW
  // listeners so it survives the layout change when a side closes — collapse is only
  // COMMITTED on pointer-up (drag back out before releasing to recover an accidental
  // close), the panel can shrink past its min toward the edge, and a collapsed side
  // exposes a reopen handle you can drag (or tap) back open. Collapse fires once the
  // side is dragged below half its min — you have to bring it well in, not just nudge.
  const COLLAPSE_RIGHT = Math.round(minRightWidth * 0.5);
  const COLLAPSE_LEFT = Math.round(minLeftWidth * 0.5);
  const leftColRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<DragSession | null>(null);
  // Drag axis: "x" = the side divider (col-resize), "y" = the bottom handle (row-resize).
  const [dragging, setDragging] = useState<false | "x" | "y">(false);

  // ── bound the right column to the space actually available (protoAgent#4686) ──
  // `rightWidth` is the user's STORED size and stays verbatim — AppShell is
  // controlled, so re-clamping the store would break drag-to-collapse. But the panel
  // must never render wider than the row can hold, or it + the right rail run off-screen and
  // the main column drops to 0px. A ResizeObserver measures the content row's inner
  // span minus its fixed siblings (the rails, the resize handle, any reopen strip —
  // all peers in the flex row); the right column then renders at
  // `min(rightWidth, span − minLeftWidth)`, so the left column keeps ≥ minLeftWidth
  // and the right edge stays inside the window. The store is NEVER written for a
  // resize, so widening the window restores the stored width verbatim. A zero span
  // (SSR / no ResizeObserver / hidden shell) means "unmeasured" → no bound, as before.
  const rowRef = useRef<HTMLDivElement | null>(null);
  const [columnSpan, setColumnSpan] = useState(0);
  // A live divider drag is EXEMPT from the bound: the gesture is already capped to the
  // real span, and the left must stay free to overdrag past its min into the collapse
  // zone. Lifted on the first pointer MOVE (not on press) so a press alone can't jump
  // the panel, and never commits the bounded width over the stored one (see `up`).
  const [freeDrag, setFreeDrag] = useState(false);
  // The px the two columns share: the row minus everything else in it (rails, the
  // divider, reopen strips). Measured, not hardcoded — which of those render, and their
  // widths, depend on collapse state and host CSS. `width` comes from the RO entry when
  // present (happy-dom has no layout), else the live DOM.
  const measureColumnSpan = useCallback((row: HTMLElement, width?: number) => {
    let s = width ?? row.clientWidth;
    if (!(s > 0)) return 0;
    for (const child of Array.from(row.children) as HTMLElement[]) {
      if (!child.classList.contains("pl-appshell__col")) s -= child.offsetWidth;
    }
    return Math.max(0, Math.round(s));
  }, []);
  // Layout effect: the bound is applied before paint, so a stored width wider than the
  // window never flashes off-screen on mount. Collapse state is a dep because it swaps
  // the divider for a reopen strip without resizing the row, which the observer wouldn't
  // report. A zero measurement (not laid out) never clobbers a known span.
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row || typeof ResizeObserver === "undefined") return; // SSR / unsupported → no bound
    const measure = (width?: number) => {
      const next = measureColumnSpan(row, width);
      if (next > 0) setColumnSpan(next);
    };
    measure();
    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      measure(entry?.borderBoxSize?.[0]?.inlineSize ?? entry?.contentRect?.width);
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, [measureColumnSpan, isMobile, leftCollapsed, rightCollapsed, rightItems.length]);

  // The right column's RENDERED width. Bounded at rest; during a drag it tracks the
  // stored width (the pointer) so both sides still drag-collapse. The store is untouched
  // either way. Only bounds when the left column is present — a collapsed left lets the
  // right fill (no inline width).
  const boundedRightWidth =
    columnSpan > 0 && !leftCollapsed ? Math.min(rightWidth, Math.max(0, columnSpan - minLeftWidth)) : rightWidth;
  const shownRight = freeDrag ? rightWidth : boundedRightWidth;
  // Too little room for both mins ⇒ render the right side collapsed for this frame
  // (the existing collapse UI — reopen strip + no panel), WITHOUT writing the store.
  // Never while a drag owns the width.
  const widthForcesCollapse =
    !freeDrag && columnSpan > 0 && !leftCollapsed && boundedRightWidth < minRightWidth;

  /** rightWidth snapped back into the valid open range (left keeps its min). Caps
   *  at maxRightWidth — used for DEFAULT / reopen sizing so a panel doesn't come
   *  back wider than its intended max. */
  const clampOpen = useCallback(
    (w: number, spanW: number) => {
      const upper = Math.max(minRightWidth, Math.min(maxRightWidth, spanW - minLeftWidth));
      return Math.min(upper, Math.max(minRightWidth, w));
    },
    [minRightWidth, maxRightWidth, minLeftWidth],
  );

  /** rightWidth bounded for a USER DRAG: respect both column mins but NOT
   *  maxRightWidth. An explicit drag may grow the right past its default cap so
   *  the LEFT can shrink all the way to minLeftWidth — otherwise maxRightWidth
   *  double-duties as a floor on the left (on a wide span the left can't go below
   *  spanW − maxRightWidth ≈ 50%). maxRightWidth still caps default/reopen widths
   *  via clampOpen. */
  const clampDrag = useCallback(
    (w: number, spanW: number) => {
      const upper = Math.max(minRightWidth, spanW - minLeftWidth);
      return Math.min(upper, Math.max(minRightWidth, w));
    },
    [minRightWidth, minLeftWidth],
  );

  const endGesture = useCallback(() => {
    const d = drag.current;
    if (d) {
      window.removeEventListener("pointermove", d.move);
      window.removeEventListener("pointerup", d.up);
      window.removeEventListener("pointercancel", d.up);
    }
    drag.current = null;
    setDragging(false);
    setFreeDrag(false);
  }, []);

  const beginDrag = useCallback(
    (kind: DragKind, e: ReactPointerEvent<HTMLElement>) => {
      e.preventDefault();
      const leftW = leftColRef.current?.clientWidth ?? 0;
      // Reopen reveals the side first so it can grow from the edge under the pointer.
      // A divider drag starts from the width ON SCREEN (the bounded/effective width),
      // not the stored one, so the handle doesn't jump when a bounded panel is grabbed.
      const startW = kind === "reopen-right" ? 0 : shownRight;
      if (kind === "reopen-right") {
        onCollapse?.(false);
        onRightWidthChange(0);
      } else if (kind === "reopen-left") {
        onLeftCollapse?.(false);
      }
      const startX = e.clientX;
      // The two columns share a fixed span during the gesture (zero-sum divider).
      const spanW = startW + leftW;
      const rightFromPointer = (clientX: number) =>
        Math.max(0, Math.min(spanW || maxRightWidth, startW + (startX - clientX)));

      const move = (ev: PointerEvent) => {
        if (kind === "reopen-left") return; // left is the flex column — reopening is binary
        setFreeDrag(true); // the gesture now owns the width → lift the render bound
        onRightWidthChange(rightFromPointer(ev.clientX));
      };
      const up = (ev: PointerEvent) => {
        if (kind === "reopen-left") {
          endGesture();
          return;
        }
        // A press with no drag on a BOUNDED panel must not commit the bounded width over
        // the (wider) stored one — otherwise a grab-and-release shrinks the saved size.
        if (kind === "divider" && startW < rightWidth && ev.clientX === startX) {
          endGesture();
          return;
        }
        const raw = rightFromPointer(ev.clientX);
        const span = spanW || raw + minLeftWidth;
        const leftAtRaw = span - raw;
        // Handles are grab-and-drag only — open/close toggling lives on the rail icons,
        // so there's no click/tap-to-open shortcut here. A reopen handle reveals its
        // side on pointer-down and sizes it under the drag; a release that didn't pull
        // the side past its collapse threshold simply re-collapses it (no accidental pop).
        if (onCollapse && raw < COLLAPSE_RIGHT) {
          onCollapse(true);
          onRightWidthChange(clampOpen(startW || minRightWidth, span)); // sane width for next open
        } else if (onLeftCollapse && spanW > 0 && leftAtRaw < COLLAPSE_LEFT) {
          onLeftCollapse(true);
          onRightWidthChange(clampOpen(startW || minRightWidth, span)); // restore right for when left reopens
        } else {
          onCollapse?.(false);
          onRightWidthChange(clampDrag(raw, span)); // user drag → respect mins, not maxRightWidth
        }
        endGesture();
      };

      drag.current = { kind, move, up };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
      setDragging("x");
    },
    [rightWidth, shownRight, minRightWidth, minLeftWidth, maxRightWidth, onRightWidthChange, onCollapse, onLeftCollapse, clampOpen, clampDrag, endGesture, COLLAPSE_RIGHT, COLLAPSE_LEFT],
  );

  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const step = e.shiftKey ? 48 : 16;
      // Resize from the width ON SCREEN (the bounded/effective width) so keyboard nudges
      // track what the user sees, not a stored width the window can't currently hold.
      const spanW = shownRight + (leftColRef.current?.clientWidth ?? minLeftWidth);
      // ArrowLeft grows the right column (shrinks the left); ArrowRight reverses.
      // Keyboard is a user drive → clampDrag (size to either min, not maxRightWidth).
      const next = clampDrag(shownRight + (e.key === "ArrowLeft" ? step : -step), spanW);
      // At the bound a grow keypress moves nothing — don't overwrite the stored width.
      if (next !== shownRight) onRightWidthChange(next);
    },
    [shownRight, onRightWidthChange, clampDrag, minLeftWidth],
  );

  // ── rail drag-and-drop (only when onRailReorder is provided) ──
  const dndEnabled = !!onRailReorder;
  const propOrder = useMemo<RailOrder>(
    () => ({ left: leftItems.map((i) => i.id), right: rightItems.map((i) => i.id), bottom: bottomItems.map((i) => i.id) }),
    [leftItems, rightItems, bottomItems],
  );
  const byId = useMemo(() => {
    const m = new Map<string, RailItem>();
    [...leftItems, ...rightItems, ...bottomItems].forEach((i) => m.set(i.id, i));
    return m;
  }, [leftItems, rightItems, bottomItems]);
  const [order, setOrder] = useState<RailOrder>(propOrder);
  const [activeId, setActiveId] = useState<string | null>(null);
  // Re-sync from props while not mid-drag (host is the source of truth at rest).
  useEffect(() => {
    if (!activeId) setOrder(propOrder);
  }, [propOrder, activeId]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const sideOf = (id: string, o: RailOrder): "left" | "right" | "bottom" | null => {
    if (id === railDropId("left")) return "left";
    if (id === railDropId("right")) return "right";
    if (id === railDropId("bottom")) return "bottom";
    if (o.left.includes(id)) return "left";
    if (o.right.includes(id)) return "right";
    if (o.bottom.includes(id)) return "bottom";
    return null;
  };
  const handleDragStart = (e: DragStartEvent) => setActiveId(String(e.active.id));
  const handleDragOver = (e: DragOverEvent) => {
    const { active, over } = e;
    if (!over) return;
    const activeIdStr = String(active.id);
    const overId = String(over.id);
    setOrder((o) => {
      const from = sideOf(activeIdStr, o);
      const to = sideOf(overId, o);
      if (!from || !to || from === to) return o;
      const fromArr = o[from].filter((id) => id !== activeIdStr);
      const toArr = [...o[to]];
      const overIdx = overId.startsWith("__rail__:") ? toArr.length : toArr.indexOf(overId);
      toArr.splice(overIdx < 0 ? toArr.length : overIdx, 0, activeIdStr);
      return { ...o, [from]: fromArr, [to]: toArr };
    });
  };
  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    setActiveId(null);
    if (!over) {
      setOrder(propOrder);
      return;
    }
    const activeIdStr = String(active.id);
    const overId = String(over.id);
    const from = sideOf(activeIdStr, order);
    let next = order;
    if (from && from === sideOf(overId, order) && !overId.startsWith("__rail__:")) {
      const arr = order[from];
      const oldIdx = arr.indexOf(activeIdStr);
      const newIdx = arr.indexOf(overId);
      if (oldIdx >= 0 && newIdx >= 0 && oldIdx !== newIdx) {
        next = { ...order, [from]: arrayMove(arr, oldIdx, newIdx) };
        setOrder(next);
      }
    }
    if (
      next.left.join() !== propOrder.left.join() ||
      next.right.join() !== propOrder.right.join() ||
      next.bottom.join() !== propOrder.bottom.join()
    ) {
      onRailReorder?.(next);
    }
  };
  const handleDragCancel = () => {
    setActiveId(null);
    setOrder(propOrder);
  };

  if (isMobile && mobileItems && onMobileSelect && quickBarIds) {
    return (
      <div className={cx("pl-appshell", "pl-appshell--mobile", className)}>
        {header != null && <div className="pl-appshell__header">{header}</div>}
        <div className="pl-appshell__mobile-stage">{leftContent}</div>
        <MobileNav
          items={mobileItems}
          activeId={mobileActiveId ?? activeLeft}
          onSelect={onMobileSelect}
          quickBarIds={quickBarIds}
          moreTab={moreTab}
        />
      </div>
    );
  }

  const showRight = !rightCollapsed && !widthForcesCollapse && rightItems.length > 0;
  const showLeft = !leftCollapsed;
  const showHandle = showLeft && showRight;
  const ctxLeft = onRailContextMenu ? (e: ReactMouseEvent, id: string) => onRailContextMenu("left", e, id) : undefined;
  const ctxRight = onRailContextMenu ? (e: ReactMouseEvent, id: string) => onRailContextMenu("right", e, id) : undefined;
  const ctxBottom = onRailContextMenu ? (e: ReactMouseEvent, id: string) => onRailContextMenu("bottom", e, id) : undefined;
  const ctxBgLeft = onRailBackgroundContextMenu ? (e: ReactMouseEvent) => onRailBackgroundContextMenu("left", e) : undefined;
  const ctxBgRight = onRailBackgroundContextMenu ? (e: ReactMouseEvent) => onRailBackgroundContextMenu("right", e) : undefined;
  const ctxBgBottom = onRailBackgroundContextMenu ? (e: ReactMouseEvent) => onRailBackgroundContextMenu("bottom", e) : undefined;

  // Collapsed-but-present sides expose a reopen handle (drag in to size it open, or
  // tap to pop it to min) — VS Code style. Only a STORE collapse (rightCollapsed)
  // gets the strip: a width-forced hide (widthForcesCollapse, store still open) has
  // no room to reopen into, and its drag/press would only corrupt the stored width —
  // so no strip there. The panel comes back on its own when the window widens, and
  // the store is never written for the hide.
  const canReopenRight = rightCollapsed && !widthForcesCollapse && rightItems.length > 0 && showLeft;
  const canReopenLeft = leftCollapsed && showRight;

  // Bottom-dock handle (drag to resize/collapse) — shown open as the panel's top edge,
  // or as a thin reopen strip when the dock has surfaces but is collapsed.
  const bottomHandle = (reopen: boolean) => (
    <div
      className={cx("pl-appshell__bhandle", reopen && "pl-appshell__bhandle--reopen")}
      role="separator"
      aria-orientation="horizontal"
      aria-label="Resize bottom dock"
      aria-valuenow={bottomHeight}
      aria-valuemin={minBottomHeight}
      aria-valuemax={maxBottomHeight}
      tabIndex={0}
      onPointerDown={beginBottomDrag}
      onKeyDown={(e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        const step = e.shiftKey ? 48 : 16;
        const up = e.key === "ArrowUp";
        onBottomCollapse?.(false);
        const { maxOpen } = measureBottomBounds();
        const cur = bottomFull ? maxOpen : bottomCollapsed ? 0 : bottomHeight;
        // ArrowUp at the ceiling maximizes; any ArrowDown (or ArrowUp below it) leaves full
        // mode — keyboard parity with the drag gesture, and never stuck full (CR #248).
        if (up && (bottomFull || cur >= maxOpen)) {
          setBottomFull(true);
          return;
        }
        if (bottomFull) setBottomFull(false);
        onBottomHeightChange?.(Math.max(minBottomHeight, Math.min(maxOpen, cur + (up ? step : -step))));
      }}
    >
      <span className="pl-appshell__bgrip" />
    </div>
  );

  const renderShell = (leftRail: ReactNode, rightRail: ReactNode, bottomRail?: ReactNode) => (
    <div
      ref={frameRef}
      className={cx(
        "pl-appshell-frame",
        dragging && "pl-appshell-frame--dragging",
        dragging === "y" && "pl-appshell-frame--dragging-vertical",
        bfull && "pl-appshell-frame--bfull",
        className,
      )}
    >
      {header != null && <div className="pl-appshell__header">{header}</div>}
      <div className="pl-appshell" ref={rowRef}>
        {leftRail}
        {canReopenLeft && (
          <button
            type="button"
            className="pl-appshell__reopen pl-appshell__reopen--left"
            aria-label="Open left panel"
            onPointerDown={(e) => beginDrag("reopen-left", e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onLeftCollapse?.(false);
              }
            }}
          />
        )}
        {showLeft && (
          <main ref={leftColRef} className="pl-appshell__col pl-appshell__col--left">
            {leftContent}
          </main>
        )}
        {showHandle && (
          <div
            className="pl-appshell__handle"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize panels"
            aria-valuenow={shownRight}
            aria-valuemin={minRightWidth}
            aria-valuemax={maxRightWidth}
            aria-valuetext={`Right panel ${shownRight}px`}
            tabIndex={0}
            onPointerDown={(e) => beginDrag("divider", e)}
            onKeyDown={onKeyDown}
          />
        )}
        {showRight && (
          <aside
            className={cx("pl-appshell__col pl-appshell__col--right", !showLeft && "pl-appshell__col--fill")}
            style={showLeft ? { flex: `0 0 ${shownRight}px`, width: shownRight } : undefined}
          >
            {rightContent}
          </aside>
        )}
        {canReopenRight && (
          <button
            type="button"
            className="pl-appshell__reopen pl-appshell__reopen--right"
            aria-label="Open right panel"
            onPointerDown={(e) => beginDrag("reopen-right", e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onCollapse?.(false);
              }
            }}
          />
        )}
        {rightRail}
      </div>
      {/* Bottom dock — a full-width panel between the content row and the pinned util
          bar. The handle on top of it drives the vertical resize; opening it shrinks
          the content row above (pushing the rails up) while the util bar stays put. */}
      {bottomOpen ? (
        <>
          {bottomHandle(false)}
          {/* Maximized: drop the inline height so the CSS `flex: 1` (frame--bfull) fills
              the freed content-row + util-bar space. */}
          <section className="pl-appshell__bottom" style={bfull ? undefined : { flex: `0 0 ${bottomHeight}px`, height: bottomHeight }}>
            {bottomContent}
          </section>
        </>
      ) : hasBottom ? (
        bottomHandle(true)
      ) : null}
      {(utilityBar != null || bottomRail != null) && (
        <div className="pl-appshell__utility">
          {utilityBar}
          {/* The bottom dock's rail — a centered row of surface icons in the util bar
              (peer to the side rails, just horizontal). Click to open in the panel;
              drop a side icon here to dock it. */}
          {bottomRail != null && <div className="pl-appshell__brail">{bottomRail}</div>}
        </div>
      )}
    </div>
  );

  if (!dndEnabled) {
    return renderShell(
      <SurfaceRail side="left" ariaLabel="Left surfaces" items={leftItems} activeId={activeLeft} onSelect={(id) => onSelect("left", id)} onContextMenu={ctxLeft} onBackgroundContextMenu={ctxBgLeft} />,
      <SurfaceRail side="right" ariaLabel="Right surfaces" items={rightItems} activeId={activeRight} onSelect={(id) => onSelect("right", id)} onContextMenu={ctxRight} onBackgroundContextMenu={ctxBgRight} />,
      hasBottom ? (
        <SurfaceRail side="bottom" ariaLabel="Bottom surfaces" items={bottomItems} activeId={activeBottom} onSelect={(id) => onSelect("bottom", id)} onContextMenu={ctxBottom} onBackgroundContextMenu={ctxBgBottom} />
      ) : undefined,
    );
  }

  const leftRailItems = order.left.map((id) => byId.get(id)).filter((i): i is RailItem => Boolean(i));
  const rightRailItems = order.right.map((id) => byId.get(id)).filter((i): i is RailItem => Boolean(i));
  const bottomRailItems = order.bottom.map((id) => byId.get(id)).filter((i): i is RailItem => Boolean(i));
  const activeItem = activeId ? byId.get(activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      {renderShell(
        <SortableRail side="left" ariaLabel="Left surfaces" items={leftRailItems} activeId={activeLeft} onSelect={(id) => onSelect("left", id)} onContextMenu={ctxLeft} onBackgroundContextMenu={ctxBgLeft} />,
        <SortableRail side="right" ariaLabel="Right surfaces" items={rightRailItems} activeId={activeRight} onSelect={(id) => onSelect("right", id)} onContextMenu={ctxRight} onBackgroundContextMenu={ctxBgRight} />,
        <SortableRail side="bottom" ariaLabel="Bottom surfaces" items={bottomRailItems} activeId={activeBottom} onSelect={(id) => onSelect("bottom", id)} onContextMenu={ctxBottom} onBackgroundContextMenu={ctxBgBottom} />,
      )}
      <DragOverlay>
        {activeItem ? (
          <div className="pl-rail__btn pl-rail__btn--overlay">
            <RailItemInner item={activeItem} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

/** Bottom utility-bar chrome — start cluster · spacer · end cluster. Compose
 *  shipped primitives (StatusDot, Badge, Spinner, Menu) inside; pass to
 *  AppShell's `utilityBar` slot. Presentation only. */
export function UtilityBar({
  start,
  end,
  className,
}: {
  start?: ReactNode;
  end?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("pl-utilitybar", className)}>
      <div className="pl-utilitybar__cluster">{start}</div>
      <div className="pl-utilitybar__spacer" />
      <div className="pl-utilitybar__cluster">{end}</div>
    </div>
  );
}

/** White-label top-bar chrome (48px header row) — brand lockup (logo · name ·
 *  org) on the left, status + actions on the right. Pass to AppShell's `header`
 *  slot. `dragRegion` marks it as the desktop window drag region (Tauri). */
export function Header({
  logo,
  name,
  org,
  status,
  actions,
  dragRegion,
  className,
}: {
  logo?: ReactNode;
  name?: ReactNode;
  org?: ReactNode;
  status?: ReactNode;
  actions?: ReactNode;
  dragRegion?: boolean;
  className?: string;
}) {
  return (
    <div className={cx("pl-header", className)} {...(dragRegion ? { "data-tauri-drag-region": "" } : {})}>
      <div className="pl-header__brand">
        {logo}
        {(name != null || org != null) && (
          <div className="pl-header__lockup">
            {name != null && <span className="pl-header__name">{name}</span>}
            {org != null && <span className="pl-header__org">{org}</span>}
          </div>
        )}
      </div>
      <div className="pl-header__spacer" />
      {status != null && <div className="pl-header__status">{status}</div>}
      {actions != null && <div className="pl-header__actions">{actions}</div>}
    </div>
  );
}
