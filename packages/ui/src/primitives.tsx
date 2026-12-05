import type { ButtonHTMLAttributes, ComponentProps, HTMLAttributes, MouseEventHandler, ReactNode } from "react";
import { cx } from "./internal";
import type { Status } from "./internal";

/** The shared status tone, re-exported here as its canonical public home. */
export type { Status } from "./internal";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** "primary"/"danger" read as a stronger border, not a fill (brand restraint);
   *  "ghost" is transparent until hover. */
  variant?: "default" | "primary" | "ghost" | "danger";
  /** `xs` is icon-first: a 20px dense square for packed toolbars. It keeps a
   *  24×24 pointer target (WCAG 2.5.8) via an invisible overflow hit-area. */
  size?: "xs" | "sm" | "md";
  /** Icon-only: square, centered glyph. Pass `aria-label` for a11y. */
  icon?: boolean;
  /** In-progress: shows a spinner, disables the button, and sets `aria-busy`.
   *  An icon button's glyph is replaced by the spinner; a text button keeps its
   *  label with the spinner leading it. Saves consumers hand-rolling a
   *  `busy ? <Spinner/> : <Icon/>` swap and their own spin keyframe. */
  loading?: boolean;
};
export function Button({ variant = "default", size = "md", icon, loading, className, disabled, children, ...rest }: ButtonProps) {
  return (
    <button
      className={cx(
        "pl-btn",
        variant !== "default" && `pl-btn--${variant}`,
        size !== "md" && `pl-btn--${size}`,
        icon && "pl-btn--icon",
        loading && "pl-btn--loading",
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <span
          className="pl-spinner pl-btn__spinner"
          style={{ width: size === "md" ? 14 : size === "sm" ? 13 : 11, height: size === "md" ? 14 : size === "sm" ? 13 : 11 }}
          aria-hidden
        />
      ) : null}
      {icon && loading ? null : children}
    </button>
  );
}

export function Badge({ status = "neutral", children }: { status?: Status; children: ReactNode }) {
  return <span className={cx("pl-badge", status !== "neutral" && `pl-badge--${status}`)}>{children}</span>;
}

/** Numeric indicator — the round mono count pill (`.pl-count`, e.g. unread / tab
 *  counts). `variant="rail"` is the position delta for the vertical SurfaceRail.
 *  Distinct from {@link Badge}, the lowercase text/status label — keep them apart.
 *
 *  The nav components (`Tabs`/`SideNav`/`TabBar`) wrap their `badge` slot in `Count`
 *  themselves, so pass those a RAW value (a number or short string), not a `<Count>`
 *  element — wrapping it yourself would nest a pill inside a pill. */
export function Count({ variant, className, ...rest }: ComponentProps<"span"> & { variant?: "rail" }) {
  return <span className={cx("pl-count", variant === "rail" && "pl-count--rail", className)} {...rest} />;
}

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-card", className)} {...rest} />;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="pl-eyebrow">{children}</div>;
}

/** Empty state. Bare `<Empty>body</Empty>` still works; pass any of the slots
 *  (icon / title / description / action) for the standard centered scaffold so
 *  surfaces stop re-composing it around the wrapper. `align="start"` lays the
 *  state out start-aligned in the flow where list rows would sit (in-list empty
 *  states); the default `"center"` markup is unchanged. */
export function Empty({
  icon,
  title,
  description,
  action,
  align = "center",
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & {
  icon?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  /** `"start"` adds `.pl-empty--start` for in-list, start-aligned empty states. */
  align?: "center" | "start";
}) {
  const slotted = icon != null || title != null || description != null || action != null;
  return (
    <div
      className={cx("pl-empty", slotted && "pl-empty--slotted", align === "start" && "pl-empty--start", className)}
      {...rest}
    >
      {icon != null && (
        <div className="pl-empty__icon" aria-hidden>
          {icon}
        </div>
      )}
      {title != null && <div className="pl-empty__title">{title}</div>}
      {description != null && <div className="pl-empty__desc">{description}</div>}
      {children}
      {action != null && <div className="pl-empty__action">{action}</div>}
    </div>
  );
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

/** Prominent app-level status strip — a louder cousin of {@link Callout}:
 *  full-width, tinted to the status tone, and built to carry a call-to-action
 *  and/or a dismiss. Use it for transient app state at the top of a surface
 *  (e.g. "agent stopped — [Start]"); use Callout for an inline static note. */
export function Banner({
  tone = "info",
  role = "status",
  title,
  icon,
  action,
  onDismiss,
  className,
  children,
}: {
  tone?: Status;
  /** ARIA live-region role on the banner root. Defaults to `"status"` — a polite
   *  announcement that waits for a pause. Opt into `"alert"` ONLY for a
   *  deliberately urgent, assertive message that should interrupt the user.
   *  Visual `tone` must NOT drive this (WCAG 4.1.3): a `tone="error"` banner
   *  stays `role="status"` unless the caller explicitly asks for `"alert"`. */
  role?: "status" | "alert";
  /** Short mono label, rendered lowercase (matches Callout/Badge). */
  title?: ReactNode;
  /** Leading glyph; decorative only (aria-hidden). */
  icon?: ReactNode;
  /** Trailing call-to-action — typically a `<Button size="sm">`. */
  action?: ReactNode;
  /** When set, renders a ✕ that calls this; omit for a non-dismissible banner. */
  onDismiss?: () => void;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cx("pl-banner", tone !== "neutral" && `pl-banner--${tone}`, className)} role={role}>
      {icon != null && (
        <span className="pl-banner__icon" aria-hidden>
          {icon}
        </span>
      )}
      <div className="pl-banner__content">
        {title != null && <div className="pl-banner__title">{title}</div>}
        {children != null && <div className="pl-banner__body">{children}</div>}
      </div>
      {action != null && <div className="pl-banner__action">{action}</div>}
      {onDismiss != null && (
        <button type="button" className="pl-banner__dismiss" onClick={onDismiss} aria-label="Dismiss">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
            <path d="M3.5 3.5l7 7m0-7l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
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

/** Identity avatar — an image, or initials derived from `name`. */
export function Avatar({
  src,
  alt,
  name,
  size = 28,
  className,
}: {
  src?: string;
  alt?: string;
  name?: string;
  size?: number;
  className?: string;
}) {
  const initials = name
    ? name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "";
  return (
    <span
      className={cx("pl-avatar", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      role="img"
      aria-label={alt ?? name}
    >
      {src ? (
        <img className="pl-avatar__img" src={src} alt={alt ?? name ?? ""} />
      ) : (
        <span aria-hidden>{initials || "?"}</span>
      )}
    </span>
  );
}

/** Overlapping avatar stack — wrap Avatar children. */
export function AvatarGroup({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-avatar-group", className)} {...rest} />;
}

/** Interactive token / chip. Pass `onRemove` for a removable chip. */
export function Tag({
  children,
  onRemove,
  className,
}: {
  children: ReactNode;
  onRemove?: () => void;
  className?: string;
}) {
  return (
    <span className={cx("pl-tag", className)}>
      <span className="pl-tag__label">{children}</span>
      {onRemove && (
        <button type="button" className="pl-tag__remove" aria-label="Remove" onClick={onRemove}>
          ×
        </button>
      )}
    </span>
  );
}

/* ── Chip: inline reference chip ──────────────────────────────────────────────
 * Points AT an object (an artifact, a code location, a scheduled run); activating
 * it opens / navigates that object. Anatomy: optional icon · required label ·
 * optional meta, plus an optional note in `block` mode. The rendered element is
 * chosen by behaviour — `onClick` → <button type="button">, `href` → <a>, neither
 * → an inert <span>. It replaces the hand-rolled ArtifactRefChip / CodeRefChip /
 * ScheduledChip copies in protoAgent. NOT a Tag (a removable label you apply),
 * NOT a Badge (status), NOT a Count (a number). */
type ChipBase = {
  /** Required, human-readable. One line, ellipsised. */
  label: ReactNode;
  /** Leading glyph; decorative (rendered aria-hidden). */
  icon?: ReactNode;
  /** Trailing mono detail (version, timestamp, count…). */
  meta?: ReactNode;
  /** Render the label in mono at xs — for code / identifier references. */
  mono?: boolean;
  className?: string;
  /** Only when the caller has a title that differs from the visible text; it is
   *  NOT defaulted to the label (that would double up the accessible name). */
  title?: string;
};
/** A `tone` REQUIRES a visible `status` word — border colour alone is not an
 *  accessible signal (B1). */
type ChipTone =
  | { tone?: undefined; status?: undefined }
  | { tone: "success" | "warning" | "error" | "info"; status: string };
/** `note` only exists in `block` mode (S6). */
type ChipLayout = { block?: false; note?: undefined } | { block: true; note?: ReactNode };
/** Behaviour picks the element and the two are mutually exclusive (S6). */
type ChipAction =
  | { onClick: MouseEventHandler<HTMLButtonElement>; href?: never }
  | { href: string; onClick?: never }
  | { onClick?: never; href?: never };
export type ChipProps = ChipBase & ChipTone & ChipLayout & ChipAction;

export function Chip({ label, icon, meta, mono, className, title, tone, status, block, note, onClick, href }: ChipProps) {
  // Dev-only nudge: the prop types already forbid a tone without a status word,
  // but an untyped JS caller can still slip past — the border tint alone is not
  // an accessible signal, so warn.
  const proc = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process;
  if (tone && !status && proc?.env?.NODE_ENV !== "production") {
    console.warn(`Chip: tone="${tone}" was set without a \`status\` word — the tone won't be perceivable on its own.`);
  }

  const cls = cx(
    "pl-chip",
    tone && `pl-chip--${tone}`,
    block && "pl-chip--block",
    icon == null && "pl-chip--no-icon",
    className,
  );
  const body = (
    <>
      {icon != null && (
        <span className="pl-chip-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className={cx("pl-chip-label", mono && "pl-chip-label--mono")}>{label}</span>
      {(status != null || meta != null) && (
        <span className="pl-chip-meta">
          {/* status is the FIRST, visible part of meta; the separator is decorative. */}
          {status}
          {status != null && meta != null && <span aria-hidden="true"> · </span>}
          {meta}
        </span>
      )}
      {block && note != null && <span className="pl-chip-note">{note}</span>}
    </>
  );

  if (onClick != null) {
    return (
      <button type="button" className={cls} title={title} onClick={onClick}>
        {body}
      </button>
    );
  }
  if (href != null) {
    return (
      <a className={cls} title={title} href={href}>
        {body}
      </a>
    );
  }
  return (
    <span className={cls} title={title}>
      {body}
    </span>
  );
}

/** Brand mark — a token-sized, contained `<img>` (square by default). The
 *  white-label logo primitive (vs Avatar, which is a person/initials affordance). */
export function Logo({
  src,
  alt = "",
  size = 22,
  className,
}: {
  src: string;
  alt?: string;
  size?: number;
  className?: string;
}) {
  return <img className={cx("pl-logo", className)} src={src} alt={alt} width={size} height={size} />;
}
