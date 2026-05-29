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
