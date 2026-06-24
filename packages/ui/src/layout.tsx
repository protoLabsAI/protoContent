import { Children } from "react";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "./internal";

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

/** Stats grid — wrap Stat children. Two columns on mobile; one column per
 *  child at ≥640px (derived from the child count), so 3 stats render a clean
 *  3-up instead of leaving a gap in a fixed 4-col grid. */
export function Stats({ className, style, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const cols = Children.toArray(children).length;
  return (
    <div
      className={cx("pl-stats", className)}
      style={{ "--pl-stats-cols": cols, ...style } as CSSProperties}
      {...rest}
    >
      {children}
    </div>
  );
}

type GridCols = number | { base?: number; sm?: number; md?: number; lg?: number; xl?: number };

/** Responsive card grid — the generic `repeat(auto-fill, minmax())` every surface
 *  was re-rolling. Pass `min` (auto-fill floor — packs in as many columns as fit)
 *  OR `cols` (a fixed count, or a per-breakpoint map). `gap` is on the token scale. */
export function Grid({
  min,
  cols,
  gap = "md",
  className,
  style,
  ...rest
}: HTMLAttributes<HTMLDivElement> & {
  /** Auto-fill column floor, e.g. "14rem". Columns wrap to fit the container. */
  min?: string;
  /** Fixed column count, or per-breakpoint `{ base, sm, md, lg, xl }`. Ignored if `min` is set. */
  cols?: GridCols;
  gap?: "sm" | "md" | "lg";
}) {
  const vars: Record<string, string> = {};
  if (min) {
    vars["--pl-grid-min"] = min;
  } else if (cols != null) {
    const c = typeof cols === "number" ? { base: cols } : cols;
    if (c.base != null) vars["--pl-grid-cols"] = String(c.base);
    if (c.sm != null) vars["--pl-grid-cols-sm"] = String(c.sm);
    if (c.md != null) vars["--pl-grid-cols-md"] = String(c.md);
    if (c.lg != null) vars["--pl-grid-cols-lg"] = String(c.lg);
    if (c.xl != null) vars["--pl-grid-cols-xl"] = String(c.xl);
  }
  return (
    <div
      className={cx("pl-grid", min ? "pl-grid--auto" : "pl-grid--cols", `pl-grid--gap-${gap}`, className)}
      style={{ ...vars, ...style } as CSSProperties}
      {...rest}
    />
  );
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
