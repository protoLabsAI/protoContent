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
