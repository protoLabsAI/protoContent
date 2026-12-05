import type {
  CSSProperties,
  HTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from "react";
import { createContext, Fragment, isValidElement, useContext, useId, useRef, useState } from "react";
import { cx } from "./internal";
import type { Status } from "./internal";

/** Dense data table on the 4px grid. Compose with THead/TBody/Tr/Th/Td.
 *  Pass `caption` and/or `source` to render the data's provenance in a native
 *  `<caption>` (an accessible name for the table, pinned under it via
 *  caption-side:bottom) — the caption is the table's first child and there is NO
 *  wrapper element, so markup/layout are unchanged when both are absent.
 *  `sourceLabel` overrides the visible "Source:" prefix. ADR 0118. */
export function Table({
  className,
  caption,
  source,
  sourceLabel = "Source:",
  children,
  ...rest
}: TableHTMLAttributes<HTMLTableElement> & {
  caption?: ReactNode;
  source?: ReactNode;
  sourceLabel?: ReactNode;
}) {
  return (
    <table className={cx("pl-table", className)} {...rest}>
      {(caption != null || source != null) && (
        <caption className="pl-table__caption">
          {caption != null && <span className="pl-table__caption-title">{caption}</span>}
          {source != null && (
            <span className="pl-table__source">
              {sourceLabel} {source}
            </span>
          )}
        </caption>
      )}
      {children}
    </table>
  );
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

/** One threshold tick on a Progress track (e.g. a notice limit). */
export type ProgressMark = { value: number; label: string };

/** Determinate or indeterminate progress bar. `status` tints the fill; pass
 *  `label` / `showValue` for a caption row.
 *
 *  `role="meter"` turns it into a meter — a value measured against a limit
 *  (spend vs a daily cap), not task completion. The track is then labelled by
 *  the visible `label` (aria-labelledby), `aria-valuenow` is clamped to
 *  [0, max] and the real value is carried by `aria-valuetext` (default
 *  "{value} of {max}" plus ", {label} at {value}" per mark; `valueText` always
 *  wins). `indeterminate` is ignored for a meter. `marks` draw aria-hidden
 *  threshold ticks — their meaning reaches AT through the value text, never by
 *  colour alone. With none of `role` / `valueText` / `marks` the markup is
 *  unchanged. */
export function Progress({
  value = 0,
  max = 100,
  status = "neutral",
  label,
  showValue,
  indeterminate,
  role = "progressbar",
  valueText,
  marks,
  className,
}: {
  value?: number;
  max?: number;
  status?: Status;
  label?: ReactNode;
  showValue?: boolean;
  indeterminate?: boolean;
  /** `"meter"` for a value against a limit (WCAG 4.1.2). Default `"progressbar"`. */
  role?: "progressbar" | "meter";
  /** Human-readable value → `aria-valuetext` on the track. */
  valueText?: string;
  /** Threshold ticks drawn on the track at `value / max`. */
  marks?: ProgressMark[];
  className?: string;
}) {
  const labelId = useId();
  const meter = role === "meter";
  const busy = indeterminate && !meter;
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const labelled = meter && label != null;
  const text =
    valueText ??
    (meter
      ? `${value} of ${max}` + (marks ?? []).map((m) => `, ${m.label} at ${m.value}`).join("")
      : undefined);
  return (
    <div className={cx("pl-progress", className)}>
      {(label != null || showValue) && (
        <div className="pl-progress__caption">
          {label != null && <span id={labelled ? labelId : undefined}>{label}</span>}
          {showValue && !busy && <span className="pl-progress__value">{Math.round(pct)}%</span>}
        </div>
      )}
      <div
        className="pl-progress__track"
        role={role}
        aria-labelledby={labelled ? labelId : undefined}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={busy ? undefined : meter ? Math.max(0, Math.min(max, value)) : value}
        aria-valuetext={text}
      >
        <div
          className={cx(
            "pl-progress__fill",
            status !== "neutral" && `pl-progress__fill--${status}`,
            busy && "pl-progress__fill--indeterminate",
          )}
          style={busy ? undefined : { width: `${pct}%` }}
        />
        {marks?.map((m, i) => (
          <span
            key={i}
            className="pl-progress__mark"
            aria-hidden="true"
            style={{ left: `${Math.max(0, Math.min(100, (m.value / max) * 100))}%` }}
          />
        ))}
      </div>
    </div>
  );
}

function alertIcon(status: Status) {
  switch (status) {
    case "success":
      return <path d="M3.5 8.5l2.8 2.8L12.5 5" />;
    case "warning":
      return (
        <>
          <path d="M8 2.5l5.8 10.5H2.2z" />
          <path d="M8 6.5v3.2M8 11.6h.01" />
        </>
      );
    case "error":
      return (
        <>
          <circle cx="8" cy="8" r="6.2" />
          <path d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8" />
        </>
      );
    default:
      return (
        <>
          <circle cx="8" cy="8" r="6.2" />
          <path d="M8 7.4v3.4M8 5.2h.01" />
        </>
      );
  }
}

/** Inline status banner — icon + title/body, optional `action` + dismiss. A
 *  prominent, persistent counterpart to the transient Toast (and to the prose
 *  Callout). `status` tints the whole surface. */
export function Alert({
  status = "info",
  title,
  children,
  action,
  onDismiss,
  className,
}: {
  status?: Status;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cx("pl-alert", `pl-alert--${status}`, className)}
      role={status === "error" || status === "warning" ? "alert" : "status"}
    >
      <svg className="pl-alert__icon" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        {alertIcon(status)}
      </svg>
      <div className="pl-alert__body">
        {title != null && <div className="pl-alert__title">{title}</div>}
        {children != null && <div className="pl-alert__text">{children}</div>}
      </div>
      {action != null && <div className="pl-alert__action">{action}</div>}
      {onDismiss && (
        <button type="button" className="pl-alert__dismiss" aria-label="Dismiss" onClick={onDismiss}>
          <svg viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      )}
    </div>
  );
}

/* ── ImageThumb + ThumbnailStrip (thumbnails / filmstrip) ─────────────────────── */

export type ImageThumbProps = {
  /** Image URL. Omitted (or when `pruned`) renders the placeholder instead. */
  src?: string;
  /** Accessible name of the tile (consumers pass op + time). */
  alt: string;
  selected?: boolean;
  /** Show the DS Spinner and set aria-busy. */
  loading?: boolean;
  /** Render an image-less placeholder; "pruned" is added to the accessible name. */
  pruned?: boolean;
  /** Corner slot (status chip, index, …). */
  badge?: ReactNode;
  /** Show a star marker (its state is folded into the accessible name). */
  starred?: boolean;
  onSelect?: () => void;
  size?: "sm" | "md";
  className?: string;
};

/** Per-item wiring handed down by ThumbnailStrip so a thumb renders as a listbox
 *  `option` (roving tabindex + aria-selected) instead of a standalone button. */
type StripItemCtx = {
  selected: boolean;
  tabIndex: number;
  branches?: number;
  onSelect: () => void;
  itemRef: (el: HTMLDivElement | null) => void;
};
const StripItemContext = createContext<StripItemCtx | null>(null);

/** Compose the tile's accessible name: `alt`, then any state words the visual
 *  markers convey (kept out of the DOM as aria-hidden so the name is the single
 *  source of truth). */
function thumbLabel(
  alt: string,
  { pruned, starred, branches }: { pruned?: boolean; starred?: boolean; branches?: number },
) {
  const parts = [alt];
  if (pruned) parts.push("pruned");
  if (starred) parts.push("starred");
  if (branches && branches > 0) parts.push(`${branches} ${branches === 1 ? "branch" : "branches"}`);
  return parts.join(", ");
}

/** Square image tile. Standalone it is a `<button aria-pressed>`; inside a
 *  ThumbnailStrip it is a `role="option"` with `aria-selected` + roving tabindex.
 *  `loading` shows the DS Spinner (and sets aria-busy), `pruned` swaps the image
 *  for a placeholder, `badge`/`starred` add decorative corner markers whose meaning
 *  is folded into the accessible name. */
export function ImageThumb(props: ImageThumbProps) {
  const strip = useContext(StripItemContext);
  const { src, alt, loading, pruned, badge, starred, size = "md", className } = props;
  const inStrip = strip != null;
  const selected = inStrip ? strip.selected : props.selected;
  const branches = inStrip ? strip.branches : undefined;
  const handleSelect = inStrip ? strip.onSelect : props.onSelect;
  const label = thumbLabel(alt, { pruned, starred, branches });

  const inner = (
    <>
      {pruned ? (
        <span className="pl-thumb__placeholder" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <path d="M5 5l14 14M5 19L19 5" />
          </svg>
        </span>
      ) : (
        src != null && <img className="pl-thumb__img" src={src} alt="" aria-hidden draggable={false} />
      )}
      {loading && (
        <span className="pl-thumb__spinner">
          <Spinner />
        </span>
      )}
      {starred && (
        <span className="pl-thumb__star" aria-hidden>
          ★
        </span>
      )}
      {branches != null && branches > 0 && (
        <span className="pl-thumb__branches" aria-hidden>
          {branches}
        </span>
      )}
      {badge != null && (
        <span className="pl-thumb__badge" aria-hidden>
          {badge}
        </span>
      )}
    </>
  );

  const classes = cx("pl-thumb", `pl-thumb--${size}`, selected && "pl-thumb--selected", className);

  if (inStrip) {
    return (
      <div
        ref={strip.itemRef}
        role="option"
        aria-selected={!!selected}
        aria-label={label}
        aria-busy={loading || undefined}
        tabIndex={strip.tabIndex}
        className={classes}
        onClick={handleSelect}
      >
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={!!selected}
      aria-label={label}
      aria-busy={loading || undefined}
      className={classes}
      onClick={handleSelect}
    >
      {inner}
    </button>
  );
}

export type ThumbnailStripItem = ImageThumbProps & {
  id: string;
  /** Count of downstream branches; rendered as a chip and folded into the name. */
  branches?: number;
};

/** Horizontal filmstrip of ImageThumbs — a `role="listbox"` with roving tabindex
 *  (exactly one tabbable item). ArrowLeft/Right (and Up/Down) + Home/End move
 *  focus; Enter/Space select the focused item and call `onValueChange`. Overflow
 *  scrolls horizontally, reusing the DS ScrollArea (`.pl-scroll`). `connectors`
 *  draws a decorative "→" between items. */
export function ThumbnailStrip({
  items,
  value,
  onValueChange,
  ariaLabel,
  orientation = "horizontal",
  connectors,
  className,
}: {
  items: ThumbnailStripItem[];
  value?: string;
  onValueChange?: (id: string) => void;
  ariaLabel: string;
  orientation?: "horizontal";
  connectors?: boolean;
  className?: string;
}) {
  const refs = useRef<Array<HTMLDivElement | null>>([]);
  const selectedIndex = items.findIndex((it) => it.id === value);
  const [activeIndex, setActiveIndex] = useState(selectedIndex >= 0 ? selectedIndex : 0);

  const clampIndex = (i: number) => Math.max(0, Math.min(items.length - 1, i));
  const active = clampIndex(activeIndex);

  const focusItem = (i: number) => {
    const idx = clampIndex(i);
    setActiveIndex(idx);
    refs.current[idx]?.focus();
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        e.preventDefault();
        focusItem(active + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        e.preventDefault();
        focusItem(active - 1);
        break;
      case "Home":
        e.preventDefault();
        focusItem(0);
        break;
      case "End":
        e.preventDefault();
        focusItem(items.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (items[active]) onValueChange?.(items[active].id);
        break;
      default:
    }
  };

  return (
    <div
      className={cx("pl-thumbstrip", "pl-scroll", className)}
      role="listbox"
      aria-label={ariaLabel}
      aria-orientation={orientation}
      onKeyDown={onKeyDown}
    >
      {items.map((item, i) => {
        const { id, branches, ...thumbProps } = item;
        const ctx: StripItemCtx = {
          selected: value != null && id === value,
          tabIndex: i === active ? 0 : -1,
          branches,
          onSelect: () => {
            setActiveIndex(i);
            onValueChange?.(id);
          },
          itemRef: (el) => {
            refs.current[i] = el;
          },
        };
        return (
          <Fragment key={id}>
            {connectors && i > 0 && (
              <span className="pl-thumbstrip__connector" aria-hidden>
                →
              </span>
            )}
            <StripItemContext.Provider value={ctx}>
              <ImageThumb {...thumbProps} />
            </StripItemContext.Provider>
          </Fragment>
        );
      })}
    </div>
  );
}

// ── FlowNode + FlowPort (presentational graph node for node editors) ────────────

/** Step kind. The three built-ins get distinct treatments (code: subtle header +
 *  mono title; condition: stronger kind tag); any other string renders as a plain
 *  agent-style node. The kind tag TEXT always carries the difference, never colour
 *  alone. */
export type FlowNodeKind = "agent" | "code" | "condition" | (string & {});
export type FlowNodeStatus = "queued" | "running" | "done" | "failed" | "gated" | "cancelled" | "skipped";
export type FlowPortType = "text" | "json" | "branch";
export type FlowPortSide = "in" | "out";

export type FlowPortProps = {
  /** Port name, shown on the row and exposed as `data-port-anchor` on the anchor. */
  name: string;
  /** Data type — drawn as a SHAPE: text = hollow circle, json = filled diamond,
   *  branch = outward triangle. */
  type?: FlowPortType;
  /** `in` anchors sit on the node's left edge, `out` on its right edge. */
  side: FlowPortSide;
  /** Control (sequencing) port — a dashed circle regardless of `type`. */
  control?: boolean;
  className?: string;
};

/** One 20px port row with an edge anchor. The anchor (`[data-port-anchor]`) is
 *  the element a renderer (e.g. React Flow) positions its Handle on; it carries
 *  `data-port-anchor=<name>`, `data-port-side`, `data-port-type`. No graph-library
 *  dependency — FlowPort only draws. */
export function FlowPort({ name, type = "text", side, control, className }: FlowPortProps) {
  return (
    <span
      className={cx("pl-flowport", `pl-flowport--${side}`, className)}
      data-port-side={side}
      data-port-type={type}
    >
      <span
        className={cx(
          "pl-flowport__anchor",
          `pl-flowport__anchor--${type}`,
          control && "pl-flowport__anchor--control",
        )}
        data-port-anchor={name}
        data-port-side={side}
        data-port-type={type}
        data-port-control={control ? "" : undefined}
        aria-hidden
      />
      <span className="pl-flowport__name">{name}</span>
      <span className="pl-flowport__type">{control ? "control" : type}</span>
    </span>
  );
}

/** Structured footer: status text on the left, timing (mono) on the right. */
export type FlowNodeFooter = { text?: ReactNode; timing?: ReactNode };

export type FlowNodeProps = {
  title: string;
  kind: FlowNodeKind;
  /** Visible kind-tag text; defaults to `kind`. */
  kindLabel?: ReactNode;
  /** One-line summary under the header (model, expression, snippet…). */
  meta?: ReactNode;
  /** Render `meta` in the mono face. Defaults to true for `code` and `condition`
   *  (code / expressions), false otherwise. */
  metaMono?: boolean;
  status?: FlowNodeStatus;
  /** Human-in-the-loop gate: shows a "gate" mark and adds "human gate" to the name. */
  gated?: boolean;
  selected?: boolean;
  /** `<FlowPort>` elements, or an array of FlowPort props. */
  ports?: ReactNode | FlowPortProps[];
  /** Free-form footer, or `{ text, timing }`. */
  footer?: ReactNode | FlowNodeFooter;
  /** When set, the node renders as a native `<button type="button">` with
   *  `aria-pressed={selected}`. */
  onClick?: (event: ReactMouseEvent<HTMLButtonElement>) => void;
  className?: string;
  style?: CSSProperties;
};

const FLOW_STATUS_DOT: Record<FlowNodeStatus, { status: Status; pulse?: boolean }> = {
  queued: { status: "neutral" },
  running: { status: "info", pulse: true },
  done: { status: "success" },
  failed: { status: "error" },
  gated: { status: "warning" },
  cancelled: { status: "neutral" },
  skipped: { status: "neutral" },
};

/** Accessible name: "<title>, <kind> step[, human gate][, <status>]". */
export function flowNodeLabel({
  title,
  kind,
  gated,
  status,
}: Pick<FlowNodeProps, "title" | "kind" | "gated" | "status">): string {
  let label = `${title}, ${kind} step`;
  if (gated) label += ", human gate";
  if (status) label += `, ${status}`;
  return label;
}

function isPortPropsArray(ports: unknown): ports is FlowPortProps[] {
  return (
    Array.isArray(ports) &&
    ports.length > 0 &&
    ports.every((p) => p != null && typeof p === "object" && !isValidElement(p) && "name" in p && "side" in p)
  );
}

function isFooterObject(footer: unknown): footer is FlowNodeFooter {
  return (
    footer != null &&
    typeof footer === "object" &&
    !Array.isArray(footer) &&
    !isValidElement(footer) &&
    ("text" in footer || "timing" in footer)
  );
}

/** Presentational graph-node card for node editors (Workflows Studio). Renderer-
 *  agnostic: wrap it in your own React Flow node and place Handles on the
 *  `[data-port-anchor]` elements. Width defaults to 184px; override with the
 *  `--pl-flownode-width` custom property. A `<div role="group">` by default, a
 *  native toggle `<button>` when `onClick` is passed. Every child is a `<span>` so
 *  the button variant stays valid phrasing content. */
export function FlowNode({
  title,
  kind,
  kindLabel,
  meta,
  metaMono,
  status,
  gated,
  selected,
  ports,
  footer,
  onClick,
  className,
  style,
}: FlowNodeProps) {
  const label = flowNodeLabel({ title, kind, gated, status });
  const mono = metaMono ?? (kind === "code" || kind === "condition");
  const dot = status ? FLOW_STATUS_DOT[status] : null;

  const portNodes = isPortPropsArray(ports)
    ? ports.map((p) => <FlowPort key={`${p.side}:${p.name}`} {...p} />)
    : ports;

  const footerNode = isFooterObject(footer) ? (
    <>
      {footer.text != null && <span className="pl-flownode__footer-text">{footer.text}</span>}
      {footer.timing != null && <span className="pl-flownode__timing">{footer.timing}</span>}
    </>
  ) : (
    footer
  );

  const inner = (
    <>
      <span className="pl-flownode__header">
        <span className="pl-flownode__kind">{kindLabel ?? kind}</span>
        <span className="pl-flownode__title" title={title}>
          {title}
        </span>
        {gated && <span className="pl-flownode__gate">gate</span>}
        {dot && <StatusDot status={dot.status} pulse={dot.pulse} />}
      </span>
      {meta != null && (
        <span className={cx("pl-flownode__meta", mono && "pl-flownode__meta--mono")}>{meta}</span>
      )}
      {portNodes != null && portNodes !== false && (!Array.isArray(portNodes) || portNodes.length > 0) && (
        <span className="pl-flownode__ports">{portNodes}</span>
      )}
      {footerNode != null && footerNode !== false && <span className="pl-flownode__footer">{footerNode}</span>}
    </>
  );

  const classes = cx(
    "pl-flownode",
    `pl-flownode--kind-${kind.replace(/[^a-z0-9-]/gi, "-").toLowerCase()}`,
    status && `pl-flownode--${status}`,
    gated && "pl-flownode--has-gate",
    selected && "pl-flownode--selected",
    onClick && "pl-flownode--interactive",
    className,
  );
  const data = { "data-kind": kind, "data-status": status };

  if (onClick) {
    return (
      <button
        type="button"
        className={classes}
        style={style}
        aria-pressed={!!selected}
        aria-label={label}
        onClick={onClick}
        {...data}
      >
        {inner}
      </button>
    );
  }
  return (
    <div className={classes} style={style} role="group" aria-label={label} {...data}>
      {inner}
    </div>
  );
}
