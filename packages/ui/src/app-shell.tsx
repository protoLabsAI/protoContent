// The operator-console shell, converged from protoAgent's production ADR 0035
// dual-rail layout. All three are dumb + props-driven; persistence (rail order,
// widths, active surfaces) stays app-side — AppShell is controlled.
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cx } from "./internal";
import { Drawer } from "./overlays";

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
        <span className="pl-rail__badge">{item.badge > 9 ? "9+" : item.badge}</span>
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
}: {
  side: "left" | "right";
  ariaLabel: string;
  items: RailItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onContextMenu?: (e: ReactMouseEvent, id: string) => void;
}) {
  return (
    <aside className={cx("pl-rail", side === "right" && "pl-rail--right")} aria-label={ariaLabel}>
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

const railDropId = (side: "left" | "right") => `__rail__:${side}`;

function SortableRailButton({ item, active, onSelect, onContextMenu }: RailButtonProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <button
      ref={setNodeRef}
      type="button"
      style={{ transform: CSS.Translate.toString(transform), transition }}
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
}: {
  side: "left" | "right";
  ariaLabel: string;
  items: RailItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onContextMenu?: (e: ReactMouseEvent, id: string) => void;
}) {
  const { setNodeRef } = useDroppable({ id: railDropId(side) });
  return (
    <aside
      ref={setNodeRef}
      className={cx("pl-rail", "pl-rail--sortable", side === "right" && "pl-rail--right")}
      aria-label={ariaLabel}
    >
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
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
 *  "More" button that opens the full surface list in a DS `Drawer`. */
export function MobileNav({
  items,
  activeId,
  onSelect,
  quickBarIds,
}: {
  items: MobileItem[];
  activeId: string;
  onSelect: (id: string) => void;
  /** Surfaces pinned to the bottom bar (first 5 used). */
  quickBarIds: string[];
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
        <button type="button" className="pl-mobilenav__tab" onClick={() => setOpen(true)} aria-label="All surfaces">
          <span className="pl-mobilenav__icon" aria-hidden>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
          </span>
          <span>More</span>
        </button>
      </nav>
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

type RailOrder = { left: string[]; right: string[] };

export type AppShellProps = {
  leftItems: RailItem[];
  rightItems: RailItem[];
  activeLeft: string;
  activeRight: string;
  onSelect: (side: "left" | "right", id: string) => void;
  /** Right-click on a rail icon — wire to a DS `Menu` for move/reorder etc. */
  onRailContextMenu?: (side: "left" | "right", e: ReactMouseEvent, id: string) => void;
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
  /** Top 48px bar — brand lockup + status/actions. Presentation only; the host
   *  fills it (compose a `Header`). Renders on both desktop and mobile. */
  header?: ReactNode;
  /** Bottom 40px track — global utility actions / status / tickers. Presentation
   *  only; the host fills it (compose a `UtilityBar`). Desktop only. */
  utilityBar?: ReactNode;
  className?: string;
};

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
  header,
  utilityBar,
  className,
}: AppShellProps) {
  const isMobile = useIsMobile(mobileBreakpoint);

  // ── resize handle ──
  // One divider, zero-sum: the right column is width-controlled and the left
  // flexes to fill, so dragging grows one column as it shrinks the other. Each
  // side is held at its min on the way in; OVERDRAG px past that min snaps that
  // side closed (collapse is controlled — the host restores it).
  const OVERDRAG = 64;
  const leftColRef = useRef<HTMLElement | null>(null);
  const drag = useRef<{ startX: number; startW: number; startLeftW: number } | null>(null);
  /** Resize `rightWidth` to `raw` px, holding both columns at their minimums. */
  const commit = useCallback(
    (raw: number, startLeftW: number, startW: number) => {
      const upper = Math.max(minRightWidth, Math.min(maxRightWidth, startLeftW + startW - minLeftWidth));
      onRightWidthChange(Math.min(upper, Math.max(minRightWidth, raw)));
    },
    [minRightWidth, maxRightWidth, minLeftWidth, onRightWidthChange],
  );
  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      drag.current = { startX: e.clientX, startW: rightWidth, startLeftW: leftColRef.current?.clientWidth ?? 0 };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [rightWidth],
  );
  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const d = drag.current;
      if (!d) return;
      const raw = d.startW + (d.startX - e.clientX);
      const predictedLeft = d.startLeftW - (raw - d.startW);
      const endDrag = () => {
        drag.current = null;
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      };
      // Overdrag toward the right rail → snap the right column closed.
      if (onCollapse && raw < minRightWidth - OVERDRAG) {
        endDrag();
        onCollapse(true);
        return;
      }
      // Overdrag toward the left rail → snap the left column closed.
      if (onLeftCollapse && predictedLeft < minLeftWidth - OVERDRAG) {
        endDrag();
        onLeftCollapse(true);
        return;
      }
      commit(raw, d.startLeftW, d.startW);
    },
    [minRightWidth, minLeftWidth, onCollapse, onLeftCollapse, commit],
  );
  const onPointerUp = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    drag.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }, []);
  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const step = e.shiftKey ? 48 : 16;
      const startLeftW = leftColRef.current?.clientWidth ?? 0;
      // ArrowLeft grows the right column (shrinks the left); ArrowRight reverses.
      commit(rightWidth + (e.key === "ArrowLeft" ? step : -step), startLeftW, rightWidth);
    },
    [rightWidth, commit],
  );

  // ── rail drag-and-drop (only when onRailReorder is provided) ──
  const dndEnabled = !!onRailReorder;
  const propOrder = useMemo<RailOrder>(
    () => ({ left: leftItems.map((i) => i.id), right: rightItems.map((i) => i.id) }),
    [leftItems, rightItems],
  );
  const byId = useMemo(() => {
    const m = new Map<string, RailItem>();
    [...leftItems, ...rightItems].forEach((i) => m.set(i.id, i));
    return m;
  }, [leftItems, rightItems]);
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
  const sideOf = (id: string, o: RailOrder): "left" | "right" | null => {
    if (id === railDropId("left")) return "left";
    if (id === railDropId("right")) return "right";
    if (o.left.includes(id)) return "left";
    if (o.right.includes(id)) return "right";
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
    if (next.left.join() !== propOrder.left.join() || next.right.join() !== propOrder.right.join()) {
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
        />
      </div>
    );
  }

  const showRight = !rightCollapsed && rightItems.length > 0;
  const showLeft = !leftCollapsed;
  const showHandle = showLeft && showRight;
  const ctxLeft = onRailContextMenu ? (e: ReactMouseEvent, id: string) => onRailContextMenu("left", e, id) : undefined;
  const ctxRight = onRailContextMenu ? (e: ReactMouseEvent, id: string) => onRailContextMenu("right", e, id) : undefined;

  const renderShell = (leftRail: ReactNode, rightRail: ReactNode) => (
    <div className={cx("pl-appshell-frame", className)}>
      {header != null && <div className="pl-appshell__header">{header}</div>}
      <div className="pl-appshell">
        {leftRail}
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
            aria-valuenow={rightWidth}
            aria-valuemin={minRightWidth}
            aria-valuemax={maxRightWidth}
            aria-valuetext={`Right panel ${rightWidth}px`}
            tabIndex={0}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onKeyDown={onKeyDown}
            onDoubleClick={() => onCollapse?.(true)}
          />
        )}
        {showRight && (
          <aside
            className={cx("pl-appshell__col pl-appshell__col--right", !showLeft && "pl-appshell__col--fill")}
            style={showLeft ? { flex: `0 0 ${rightWidth}px`, width: rightWidth } : undefined}
          >
            {rightContent}
          </aside>
        )}
        {rightRail}
      </div>
      {utilityBar != null && <div className="pl-appshell__utility">{utilityBar}</div>}
    </div>
  );

  if (!dndEnabled) {
    return renderShell(
      <SurfaceRail side="left" ariaLabel="Left surfaces" items={leftItems} activeId={activeLeft} onSelect={(id) => onSelect("left", id)} onContextMenu={ctxLeft} />,
      <SurfaceRail side="right" ariaLabel="Right surfaces" items={rightItems} activeId={activeRight} onSelect={(id) => onSelect("right", id)} onContextMenu={ctxRight} />,
    );
  }

  const leftRailItems = order.left.map((id) => byId.get(id)).filter((i): i is RailItem => Boolean(i));
  const rightRailItems = order.right.map((id) => byId.get(id)).filter((i): i is RailItem => Boolean(i));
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
        <SortableRail side="left" ariaLabel="Left surfaces" items={leftRailItems} activeId={activeLeft} onSelect={(id) => onSelect("left", id)} onContextMenu={ctxLeft} />,
        <SortableRail side="right" ariaLabel="Right surfaces" items={rightRailItems} activeId={activeRight} onSelect={(id) => onSelect("right", id)} onContextMenu={ctxRight} />,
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
