import type { HTMLAttributes, ReactNode } from "react";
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
