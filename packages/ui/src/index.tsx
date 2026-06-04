/**
 * @protolabsai/ui — React primitives on the @protolabsai/design token set.
 * Every component is className-only over the --pl-* custom properties, so it
 * inherits the locked brand and restyles for free when a token changes.
 */
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import "./styles.css";

const cx = (...parts: Array<string | false | undefined>) => parts.filter(Boolean).join(" ");

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** "primary" reads as a stronger border, not a fill (brand restraint). */
  variant?: "default" | "primary";
};
export function Button({ variant = "default", className, ...rest }: ButtonProps) {
  return <button className={cx("pl-btn", variant === "primary" && "pl-btn--primary", className)} {...rest} />;
}

export type Status = "neutral" | "success" | "warning" | "error" | "info";
export function Badge({ status = "neutral", children }: { status?: Status; children: ReactNode }) {
  return <span className={cx("pl-badge", status !== "neutral" && `pl-badge--${status}`)}>{children}</span>;
}

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-card", className)} {...rest} />;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="pl-eyebrow">{children}</div>;
}

export function Stat({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div>
      <div className="pl-stat__num">{value}</div>
      <div className="pl-stat__label">{label}</div>
    </div>
  );
}

export function Container({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-container", className)} {...rest} />;
}

export function Section({ className, ...rest }: HTMLAttributes<HTMLElement>) {
  return <section className={cx("pl-section", className)} {...rest} />;
}

/** Stats grid — wrap Stat children. Two columns, four at ≥640px. */
export function Stats({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-stats", className)} {...rest} />;
}

export type RowProps = {
  /** Left mono label / layer. */
  label: string;
  /** Optional mono name above the description. */
  name?: ReactNode;
  desc: ReactNode;
  /** When present, the row widens to label | body | status. */
  status?: ReactNode;
  /** Renders as a link when set. */
  href?: string;
  external?: boolean;
};
export function Row({ label, name, desc, status, href, external }: RowProps) {
  const cls = cx("pl-row", status != null && "pl-row--wide");
  const inner = (
    <>
      <span className="pl-row__label">{label}</span>
      <span>
        {name != null && <div className="pl-row__name">{name}</div>}
        <div className="pl-row__desc">{desc}</div>
      </span>
      {status != null && <span className="pl-row__status">{status}</span>}
    </>
  );
  return href ? (
    <a className={cls} href={href} {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** The one gradient — the tagline word treatment. Foundation §1 + §13. */
export function GradientText({ children }: { children: ReactNode }) {
  return <span className="pl-gradient-text">{children}</span>;
}

/** Hero header — put an <h1> + <Lead> + <HeroActions> inside. */
export function Hero({ className, ...rest }: HTMLAttributes<HTMLElement>) {
  return <header className={cx("pl-hero", className)} {...rest} />;
}
/** Button row under the hero lead. */
export function HeroActions({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-hero__cta", className)} {...rest} />;
}

/** Large muted intro paragraph (hero size). */
export function Lead({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cx("pl-lead", className)} {...rest} />;
}

/** Section heading — self-contained h2 (doesn't rely on a global reset). */
export function Heading({ className, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cx("pl-heading", className)} {...rest} />;
}

/** Muted paragraph that introduces a section (body size). */
export function SectionIntro({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cx("pl-section-intro", className)} {...rest} />;
}

/** Numbered process list — wrap Step children. */
export function Steps({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-steps", className)} {...rest} />;
}
export function Step({ n, title, children }: { n: ReactNode; title: ReactNode; children: ReactNode }) {
  return (
    <div className="pl-step">
      <div className="pl-step__num">{n}</div>
      <div>
        <div className="pl-step__title">{title}</div>
        <div className="pl-step__body">{children}</div>
      </div>
    </div>
  );
}

/** Checklist — wrap Check children. The ✓ mark is rendered for you. */
export function Checks({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-checks", className)} {...rest} />;
}
export function Check({ children, mark = "✓" }: { children: ReactNode; mark?: ReactNode }) {
  return (
    <div className="pl-check">
      <span className="pl-check__mark" aria-hidden>
        {mark}
      </span>
      <span>{children}</span>
    </div>
  );
}

/** Two-column deliverable cards (left-border, mono title). */
export function Deliverables({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-deliverables", className)} {...rest} />;
}
export function Deliverable({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="pl-deliverable">
      <div className="pl-deliverable__title">{title}</div>
      <div className="pl-deliverable__body">{children}</div>
    </div>
  );
}

/** Blog index list — wrap PostItem children. */
export function PostList({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-post-list", className)} {...rest} />;
}
export type PostItemProps = { meta?: ReactNode; title: ReactNode; excerpt?: ReactNode; href: string };
export function PostItem({ meta, title, excerpt, href }: PostItemProps) {
  return (
    <a className="pl-post-item" href={href}>
      {meta != null && <div className="pl-post-item__meta">{meta}</div>}
      <div className="pl-post-item__title">{title}</div>
      {excerpt != null && <div className="pl-post-item__excerpt">{excerpt}</div>}
    </a>
  );
}

/** Mono empty-state line. */
export function Empty({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-empty", className)} {...rest} />;
}

/** Long-form rich-text wrapper (blog post body, docs). */
export function Prose({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-prose", className)} {...rest} />;
}

/** Hairline rule. */
export function Divider({ className, ...rest }: HTMLAttributes<HTMLHRElement>) {
  return <hr className={cx("pl-divider", className)} {...rest} />;
}

/** Bordered note block — left-accent keyed to the status tone. */
export function Callout({
  tone = "neutral",
  title,
  children,
}: {
  tone?: Status;
  title?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={cx("pl-callout", tone !== "neutral" && `pl-callout--${tone}`)}>
      {title != null && <div className="pl-callout__title">{title}</div>}
      <div className="pl-callout__body">{children}</div>
    </div>
  );
}

/** Keyboard / inline-token chip. */
export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="pl-kbd">{children}</kbd>;
}

/** Standalone styled link (underline-offset treatment). Use the app's router
 *  Link for internal navigation; this is for plain anchors. */
export function TextLink({
  className,
  external,
  ...rest
}: HTMLAttributes<HTMLAnchorElement> & { href?: string; external?: boolean }) {
  return (
    <a
      className={cx("pl-link", className)}
      {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      {...rest}
    />
  );
}

// ── App primitives (cockpit + future studio apps) ────────────────────────────

export type TabItem = { id: string; label: ReactNode; disabled?: boolean; locked?: boolean };

/** A horizontal tab strip with disabled/locked support (gated workflows). */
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
          {t.label}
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

/** A labeled input/textarea bound to a string value (form fields, editors). */
export function Field({
  label,
  value,
  multiline,
  readOnly,
  placeholder,
  onValueChange,
  className,
}: {
  label: ReactNode;
  value?: string;
  multiline?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}) {
  const shared = {
    className: "pl-field__input",
    value,
    readOnly,
    placeholder,
    onChange: (e: { target: { value: string } }) => onValueChange?.(e.target.value),
  };
  return (
    <label className={cx("pl-field", className)}>
      <span className="pl-field__label">{label}</span>
      {multiline ? <textarea {...shared} /> : <input {...shared} />}
    </label>
  );
}
