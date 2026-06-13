import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { useId, useState } from "react";
import { cx } from "./internal";
import { EditableText } from "./forms";

export type TabItem = {
  id: string;
  label: ReactNode;
  /** Leading icon (e.g. a Lucide glyph). */
  icon?: ReactNode;
  /** Trailing badge / count (e.g. unread inbox count). */
  badge?: ReactNode;
  disabled?: boolean;
  locked?: boolean;
};

/** A horizontal tab strip with optional icon/badge slots + disabled/locked
 *  support (gated workflows). Pass `variant="segmented"` for a pill-style
 *  mode toggle (binary/few-way scope switcher, not a section nav). */
export function Tabs({
  items,
  active,
  onSelect,
  variant = "default",
  responsive = false,
  ariaLabel,
}: {
  items: TabItem[];
  active: string;
  onSelect: (id: string) => void;
  /** `"default"` — underline tab strip (section nav).
   *  `"segmented"` — pill toggle (mode/scope switcher, e.g. Host | Workspace). */
  variant?: "default" | "segmented";
  /** Collapse the strip to a `<select>` dropdown when the Tabs' *container* is narrow
   *  (a CSS container query — responds to its own width, not the viewport, so it works
   *  inside a narrow panel/split). Opt-in; non-responsive output is unchanged. */
  responsive?: boolean;
  /** Accessible name for the tablist + the collapsed select. */
  ariaLabel?: string;
}) {
  const isSegmented = variant === "segmented";
  const strip = (
    <div
      className={cx("pl-tabs", isSegmented && "pl-tabs--segmented")}
      role={isSegmented ? "group" : "tablist"}
      aria-label={ariaLabel}
    >
      {items.map((t) => (
        <button
          key={t.id}
          role={isSegmented ? undefined : "tab"}
          type="button"
          aria-selected={isSegmented ? undefined : t.id === active}
          aria-pressed={isSegmented ? t.id === active : undefined}
          className={cx(
            isSegmented ? "pl-seg" : "pl-tab",
            t.id === active && (isSegmented ? "pl-seg--active" : "pl-tab--active"),
          )}
          disabled={t.disabled}
          onClick={() => onSelect(t.id)}
        >
          {t.icon != null && (
            <span className={isSegmented ? "pl-seg__icon" : "pl-tab__icon"} aria-hidden>
              {t.icon}
            </span>
          )}
          <span className={isSegmented ? "pl-seg__label" : "pl-tab__label"}>{t.label}</span>
          {!isSegmented && t.badge != null && <span className="pl-count">{t.badge}</span>}
          {!isSegmented && t.locked ? (
            <span className="pl-tab__lock" aria-hidden>
              🔒
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
  if (!responsive) return strip;
  return (
    <div className="pl-tabs-wrap pl-tabs-wrap--responsive">
      {strip}
      <select
        className="pl-tabs__select"
        value={active}
        aria-label={ariaLabel ?? "Select tab"}
        onChange={(e) => onSelect(e.target.value)}
      >
        {items.map((t) => (
          <option key={t.id} value={t.id} disabled={t.disabled || t.locked}>
            {typeof t.label === "string" ? t.label : t.id}
          </option>
        ))}
      </select>
    </div>
  );
}

/** A SideNav section reuses TabItem's slots verbatim — `icon`/`badge`/`disabled`/
 *  `locked` behave the same, just stacked vertically. */
export type SideNavItem = TabItem;

/** A labeled cluster of SideNav sections (e.g. "Workspace" over its 11 rows). The
 *  `label` is an optional uppercase eyebrow; omit it for an unlabeled cluster. */
export type SideNavGroup = {
  label?: ReactNode;
  items: SideNavItem[];
};

/** Vertical section navigation — the settings-IA pattern (macOS System Settings,
 *  VS Code, Linear): an icon+label rail down the side, one row per section, the
 *  selected section rendered in the panel beside it. The vertical sibling of
 *  `Tabs`: same controlled API (`active` + `onSelect`), same `TabItem` slots; the
 *  app owns the panel and any persistence.
 *
 *  Pass flat `items`, or `groups` for labeled clusters (`groups` wins if both are
 *  given). `header` pins content above the rail — e.g. a `Tabs variant="segmented"`
 *  scope toggle. With `responsive` the rail collapses to a `<select>` when its
 *  *container* is narrow (a CSS container query — its own width, not the viewport,
 *  so it collapses inside a narrow column), the same idiom as responsive `Tabs`. */
export function SideNav({
  items,
  groups,
  active,
  onSelect,
  header,
  responsive = false,
  ariaLabel,
  className,
}: {
  /** Flat section list. Use this *or* `groups` — `groups` takes precedence. */
  items?: SideNavItem[];
  /** Sections split into labeled clusters. Takes precedence over `items`. */
  groups?: SideNavGroup[];
  active: string;
  onSelect: (id: string) => void;
  /** Pinned above the rail — e.g. a segmented scope toggle (Host / App | Workspace). */
  header?: ReactNode;
  /** Collapse the rail to a `<select>` when its *container* is narrow (a CSS
   *  container query — responds to its own width, not the viewport). Opt-in. */
  responsive?: boolean;
  /** Accessible name for the rail + the collapsed select. Required: SideNav is
   *  primary section navigation, so the tablist must always be named (stricter
   *  than `Tabs`' optional label, which often sits in an already-labeled panel). */
  ariaLabel: string;
  className?: string;
}) {
  const flat = groups ? groups.flatMap((g) => g.items) : (items ?? []);
  const renderItem = (item: SideNavItem) => (
    <button
      key={item.id}
      role="tab"
      type="button"
      aria-selected={item.id === active}
      className={cx("pl-sidenav__item", item.id === active && "pl-sidenav__item--active")}
      disabled={item.disabled}
      onClick={() => onSelect(item.id)}
    >
      {item.icon != null && (
        <span className="pl-sidenav__icon" aria-hidden>
          {item.icon}
        </span>
      )}
      <span className="pl-sidenav__label">{item.label}</span>
      {item.badge != null && <span className="pl-count">{item.badge}</span>}
      {item.locked ? (
        <span className="pl-sidenav__lock" aria-hidden>
          🔒
        </span>
      ) : null}
    </button>
  );
  return (
    <div className={cx("pl-sidenav-wrap", responsive && "pl-sidenav-wrap--responsive", className)}>
      {header != null && <div className="pl-sidenav__header">{header}</div>}
      <div className="pl-sidenav" role="tablist" aria-orientation="vertical" aria-label={ariaLabel}>
        {groups
          ? groups.map((g, i) => (
              <div className="pl-sidenav__group" key={i}>
                {g.label != null && <div className="pl-sidenav__group-label">{g.label}</div>}
                {g.items.map(renderItem)}
              </div>
            ))
          : flat.map(renderItem)}
      </div>
      {responsive && (
        <select
          className="pl-sidenav__select"
          value={active}
          aria-label={ariaLabel}
          onChange={(e) => onSelect(e.target.value)}
        >
          {flat.map((item) => (
            <option key={item.id} value={item.id} disabled={item.disabled || item.locked}>
              {typeof item.label === "string" ? item.label : item.id}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

export type TabBarItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  badge?: ReactNode;
};

/** Browser-style session tabs: closable, inline-renamable, with an add-new "+".
 *  Every interaction callback is optional — absence hides its affordance, so with
 *  just `items`/`activeId`/`onSelect` it degrades to a plain tab strip. Pass
 *  `onClose` for per-tab ✕, `onRename` to enable double-click-to-edit, `onAdd` for
 *  the trailing "+". */
export function TabBar({
  items,
  activeId,
  onSelect,
  onClose,
  onRename,
  onAdd,
  addLabel = "New tab",
  responsive = false,
  ariaLabel,
}: {
  items: TabBarItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onClose?: (id: string) => void;
  onRename?: (id: string, label: string) => void;
  onAdd?: () => void;
  addLabel?: string;
  /** Collapse the strip to a `<select>` (+ the add "+") when the TabBar's *container*
   *  is narrow (a CSS container query — its own width, not the viewport, so it works
   *  in a narrow panel/split). Close/rename degrade away while collapsed; switching
   *  and adding survive. Opt-in; non-responsive output is unchanged. */
  responsive?: boolean;
  ariaLabel?: string;
}) {
  // Which tab is mid-rename; the inline editor itself is the shared EditableText.
  const [editingId, setEditingId] = useState<string | null>(null);
  const addButton = onAdd && (
    <button type="button" className="pl-iconbtn pl-tabbar__add" aria-label={addLabel} title={addLabel} onClick={onAdd}>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  );
  const strip = (
    <div className="pl-tabbar" role="tablist" aria-label={ariaLabel}>
      {items.map((t) => (
        <div
          key={t.id}
          role="tab"
          tabIndex={0}
          aria-selected={t.id === activeId}
          className={cx("pl-tabbar__tab", t.id === activeId && "pl-tabbar__tab--active")}
          onClick={() => editingId !== t.id && onSelect(t.id)}
          onDoubleClick={() => onRename && setEditingId(t.id)}
          onKeyDown={(e) => {
            if (editingId === t.id) return;
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(t.id);
            }
          }}
        >
          {t.icon != null && (
            <span className="pl-tabbar__icon" aria-hidden>
              {t.icon}
            </span>
          )}
          {editingId === t.id ? (
            <EditableText
              editing
              value={t.label}
              aria-label="Rename tab"
              onCommit={(v) => onRename?.(t.id, v)}
              onEditingChange={(e) => {
                if (!e) setEditingId(null);
              }}
            />
          ) : (
            <span className="pl-tabbar__label">{t.label}</span>
          )}
          {t.badge != null && <span className="pl-count">{t.badge}</span>}
          {onClose && editingId !== t.id && (
            <button
              type="button"
              className="pl-iconbtn pl-tabbar__close"
              aria-label={`Close ${t.label}`}
              onClick={(e) => {
                e.stopPropagation();
                onClose(t.id);
              }}
            >
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </div>
      ))}
      {addButton}
    </div>
  );
  if (!responsive) return strip;
  return (
    <div className="pl-tabbar-wrap pl-tabbar-wrap--responsive">
      {strip}
      <div className="pl-tabbar__collapsed">
        <select
          className="pl-tabbar__select"
          value={activeId}
          aria-label={ariaLabel ?? "Select tab"}
          onChange={(e) => onSelect(e.target.value)}
        >
          {items.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
              {typeof t.badge === "string" || typeof t.badge === "number" ? ` (${t.badge})` : ""}
            </option>
          ))}
        </select>
        {addButton}
      </div>
    </div>
  );
}

/** A horizontal kanban board. Wrap BoardColumn children. */
export function Board({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-board", className)} {...rest} />;
}

export function BoardColumn({ title, count, children }: { title: ReactNode; count?: ReactNode; children: ReactNode }) {
  return (
    <div className="pl-board-col">
      <div className="pl-board-col__head">
        <span>{title}</span>
        {count != null ? <span className="pl-board-col__count">{count}</span> : null}
      </div>
      <div className="pl-board-col__body">{children}</div>
    </div>
  );
}

export function BoardCard({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cx("pl-board-card", className)} {...rest} />;
}

/** Dense operator-console panel header — title + optional kicker eyebrow +
 *  right-aligned actions slot. `compact` tightens it for nested/secondary
 *  panels. The most-used console composite. */
export function PanelHeader({
  title,
  kicker,
  actions,
  compact,
  className,
}: {
  title: ReactNode;
  kicker?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cx("pl-panel-header", compact && "pl-panel-header--compact", className)}>
      <div className="pl-panel-header__titles">
        {kicker != null && <div className="pl-panel-header__kicker">{kicker}</div>}
        <h2 className="pl-panel-header__title">{title}</h2>
      </div>
      {actions != null && <div className="pl-panel-header__actions">{actions}</div>}
    </div>
  );
}

/** Vertical disclosure stack. Wrap AccordionItem children. */
export function Accordion({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-accordion", className)} {...rest} />;
}

/** One collapsible section. Uncontrolled via `defaultOpen`, or controlled via
 *  `open` + `onOpenChange`. */
export function AccordionItem({
  title,
  children,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  disabled,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;
  const id = useId();
  const toggle = () => {
    if (disabled) return;
    onOpenChange?.(!open);
    if (openProp === undefined) setOpenState(!open);
  };
  return (
    <div className={cx("pl-accordion__item", open && "pl-accordion__item--open", className)}>
      <button
        type="button"
        id={`${id}-trigger`}
        className="pl-accordion__trigger"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        disabled={disabled}
        onClick={toggle}
      >
        <span className="pl-accordion__title">{title}</span>
        <svg className="pl-accordion__chevron" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 4l4 4-4 4" />
        </svg>
      </button>
      {open && (
        <div id={`${id}-panel`} className="pl-accordion__panel" role="region" aria-labelledby={`${id}-trigger`}>
          {children}
        </div>
      )}
    </div>
  );
}
