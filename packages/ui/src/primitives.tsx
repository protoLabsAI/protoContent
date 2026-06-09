import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { cx } from "./internal";
import type { Status } from "./internal";

/** The shared status tone, re-exported here as its canonical public home. */
export type { Status } from "./internal";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** "primary"/"danger" read as a stronger border, not a fill (brand restraint);
   *  "ghost" is transparent until hover. */
  variant?: "default" | "primary" | "ghost" | "danger";
  size?: "sm" | "md";
  /** Icon-only: square, centered glyph. Pass `aria-label` for a11y. */
  icon?: boolean;
};
export function Button({ variant = "default", size = "md", icon, className, ...rest }: ButtonProps) {
  return (
    <button
      className={cx(
        "pl-btn",
        variant !== "default" && `pl-btn--${variant}`,
        size === "sm" && "pl-btn--sm",
        icon && "pl-btn--icon",
        className,
      )}
      {...rest}
    />
  );
}

export function Badge({ status = "neutral", children }: { status?: Status; children: ReactNode }) {
  return <span className={cx("pl-badge", status !== "neutral" && `pl-badge--${status}`)}>{children}</span>;
}

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-card", className)} {...rest} />;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="pl-eyebrow">{children}</div>;
}

/** Mono empty-state line. */
export function Empty({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-empty", className)} {...rest} />;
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
