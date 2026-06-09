// The operator-console shell, converged from protoAgent's production ADR 0035
// dual-rail layout. All three are dumb + props-driven; persistence (rail order,
// widths, active surfaces) stays app-side — AppShell is controlled.
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from "react";
import { useCallback, useEffect, useRef, useState } from "react";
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
          <span className="pl-rail__icon" aria-hidden>
            {it.icon}
          </span>
          <span className="pl-rail__label">{it.label}</span>
          {it.badge ? (
            <span className="pl-rail__badge">{it.badge > 9 ? "9+" : it.badge}</span>
          ) : it.dot ? (
            <span className="pl-rail__dot" aria-label="active" />
          ) : null}
        </button>
      ))}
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

export type AppShellProps = {
  leftItems: RailItem[];
  rightItems: RailItem[];
  activeLeft: string;
  activeRight: string;
  onSelect: (side: "left" | "right", id: string) => void;
  /** Right-click on a rail icon — wire to a DS `Menu` for move/reorder etc. */
  onRailContextMenu?: (side: "left" | "right", e: ReactMouseEvent, id: string) => void;
  leftContent: ReactNode;
  rightContent: ReactNode;
  /** Controlled right-column width (px). */
  rightWidth: number;
  onRightWidthChange: (width: number) => void;
  rightCollapsed?: boolean;
  onCollapse?: (collapsed: boolean) => void;
  minRightWidth?: number;
  maxRightWidth?: number;
  /** Mobile (<breakpoint) config. Omit to disable the mobile shell. */
  mobileItems?: MobileItem[];
  mobileActiveId?: string;
  onMobileSelect?: (id: string) => void;
  quickBarIds?: string[];
  mobileBreakpoint?: number;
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
  leftContent,
  rightContent,
  rightWidth,
  onRightWidthChange,
  rightCollapsed = false,
  onCollapse,
  minRightWidth = 280,
  maxRightWidth = 720,
  mobileItems,
  mobileActiveId,
  onMobileSelect,
  quickBarIds,
  mobileBreakpoint = 768,
  className,
}: AppShellProps) {
  const isMobile = useIsMobile(mobileBreakpoint);
  const drag = useRef<{ startX: number; startW: number } | null>(null);
  const clamp = useCallback(
    (w: number) => Math.min(maxRightWidth, Math.max(minRightWidth, w)),
    [minRightWidth, maxRightWidth],
  );

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      drag.current = { startX: e.clientX, startW: rightWidth };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [rightWidth],
  );
  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!drag.current) return;
      onRightWidthChange(clamp(drag.current.startW + (drag.current.startX - e.clientX)));
    },
    [clamp, onRightWidthChange],
  );
  const onPointerUp = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    drag.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }, []);
  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      const step = e.shiftKey ? 48 : 16;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        onRightWidthChange(clamp(rightWidth + step));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        onRightWidthChange(clamp(rightWidth - step));
      }
    },
    [rightWidth, clamp, onRightWidthChange],
  );

  if (isMobile && mobileItems && onMobileSelect && quickBarIds) {
    return (
      <div className={cx("pl-appshell", "pl-appshell--mobile", className)}>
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
  return (
    <div className={cx("pl-appshell", className)}>
      <SurfaceRail
        side="left"
        ariaLabel="Left surfaces"
        items={leftItems}
        activeId={activeLeft}
        onSelect={(id) => onSelect("left", id)}
        onContextMenu={onRailContextMenu ? (e, id) => onRailContextMenu("left", e, id) : undefined}
      />
      <main className="pl-appshell__col pl-appshell__col--left">{leftContent}</main>
      {showRight && (
        <div
          className="pl-appshell__handle"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize right panel"
          aria-valuenow={rightWidth}
          aria-valuemin={minRightWidth}
          aria-valuemax={maxRightWidth}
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
          className="pl-appshell__col pl-appshell__col--right"
          style={{ flex: `0 0 ${rightWidth}px`, width: rightWidth }}
        >
          {rightContent}
        </aside>
      )}
      <SurfaceRail
        side="right"
        ariaLabel="Right surfaces"
        items={rightItems}
        activeId={activeRight}
        onSelect={(id) => onSelect("right", id)}
        onContextMenu={onRailContextMenu ? (e, id) => onRailContextMenu("right", e, id) : undefined}
      />
    </div>
  );
}
