import type {
  HTMLAttributes,
  ReactNode,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from "react";
import { cx } from "./internal";
import type { Status } from "./internal";

/** Dense data table on the 4px grid. Compose with THead/TBody/Tr/Th/Td. */
export function Table({ className, ...rest }: TableHTMLAttributes<HTMLTableElement>) {
  return <table className={cx("pl-table", className)} {...rest} />;
}
export function THead(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead {...props} />;
}
export function TBody(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props} />;
}
/** Table row. `selected` highlights; an `onClick` makes it hover-interactive. */
export function Tr({
  selected,
  className,
  ...rest
}: HTMLAttributes<HTMLTableRowElement> & { selected?: boolean }) {
  return (
    <tr
      className={cx(selected && "pl-tr--selected", rest.onClick && "pl-tr--interactive", className)}
      {...rest}
    />
  );
}
export function Th({ className, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={className} {...rest} />;
}
export function Td({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={className} {...rest} />;
}

/** Live/health indicator. `pulse` breathes on the 2s status cadence. */
export function StatusDot({
  status = "neutral",
  pulse,
  label,
}: {
  status?: Status;
  pulse?: boolean;
  label?: ReactNode;
}) {
  const dot = (
    <span
      className={cx("pl-dot", status !== "neutral" && `pl-dot--${status}`, pulse && "pl-dot--pulse")}
      aria-hidden
    />
  );
  if (label == null) return dot;
  return (
    <span className="pl-dot-row">
      {dot}
      <span className="pl-dot-row__label">{label}</span>
    </span>
  );
}

/** Indeterminate spinner (1s linear, brand-restrained). */
export function Spinner({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cx("pl-spinner", className)}
      style={{ width: size, height: size }}
      role="status"
      aria-label="Loading"
    />
  );
}

/** Scroll container with brand-styled thin scrollbars. Carries `min-height:0`
 *  (so it scrolls inside flex/grid parents) + overscroll containment. Pass
 *  `ariaLabel` to make it a keyboard-focusable, labelled scroll region. */
export function ScrollArea({
  ariaLabel,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { ariaLabel?: string }) {
  const a11y = ariaLabel != null ? { role: "region", "aria-label": ariaLabel, tabIndex: 0 } : {};
  return <div className={cx("pl-scroll", className)} {...a11y} {...rest} />;
}

/** Shimmering content-shaped loading placeholder. `lines>1` stacks text bars
 *  (last one short). Token-driven; static fill under reduced-motion. */
export function Skeleton({
  width,
  height = 14,
  lines,
  className,
  style,
  ...rest
}: HTMLAttributes<HTMLDivElement> & {
  width?: number | string;
  height?: number | string;
  /** Stack N text-line bars instead of a single bar. */
  lines?: number;
}) {
  if (lines != null && lines > 1) {
    return (
      <div className={cx("pl-skel-lines", className)} style={style} {...rest}>
        {Array.from({ length: lines }, (_, i) => (
          <div
            key={i}
            className="pl-skel"
            style={{ height, width: i === lines - 1 ? "65%" : (width ?? "100%") }}
          />
        ))}
      </div>
    );
  }
  return (
    <div className={cx("pl-skel", className)} style={{ width: width ?? "100%", height, ...style }} {...rest} />
  );
}

/** Optional wrapper to group related skeletons (shared layout gap). */
export function SkeletonGroup({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-skel-group", className)} {...rest} />;
}
