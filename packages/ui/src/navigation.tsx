import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { cx } from "./internal";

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
 *  support (gated workflows). */
export function Tabs({ items, active, onSelect }: { items: TabItem[]; active: string; onSelect: (id: string) => void }) {
  return (
    <div className="pl-tabs" role="tablist">
      {items.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={t.id === active}
          className={cx("pl-tab", t.id === active && "pl-tab--active")}
          disabled={t.disabled}
          onClick={() => onSelect(t.id)}
        >
          {t.icon != null && (
            <span className="pl-tab__icon" aria-hidden>
              {t.icon}
            </span>
          )}
          <span className="pl-tab__label">{t.label}</span>
          {t.badge != null && <span className="pl-tab__badge">{t.badge}</span>}
          {t.locked ? (
            <span className="pl-tab__lock" aria-hidden>
              🔒
            </span>
          ) : null}
        </button>
      ))}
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
