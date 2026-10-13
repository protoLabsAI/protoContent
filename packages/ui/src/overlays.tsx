import type { ReactNode, RefObject } from "react";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as RPopover from "@radix-ui/react-popover";
import * as RTooltip from "@radix-ui/react-tooltip";
import { cx } from "./internal";
import type { Status } from "./internal";
import { Button } from "./primitives";

type OverlayEntry = {
  token: symbol;
  node: RefObject<HTMLElement | null>;
  close: () => void;
};
const overlayStack: OverlayEntry[] = [];
let bodyOverflow = "";
const escapeSamples = new WeakMap<KeyboardEvent, { top: OverlayEntry; interactiveAbove: boolean }>();

function sampleOverlayEscape(event: KeyboardEvent) {
  if (event.key !== "Escape") return;
  // Sample once, before Radix or an onClose can synchronously unmount a layer.
  const top = overlayStack[overlayStack.length - 1];
  if (!top) return;
  const poppers = document.querySelectorAll<HTMLElement>(
    '[data-radix-popper-content-wrapper] > [data-state="open"], [role="menu"][data-state="open"], [role="listbox"][data-state="open"]',
  );
  const interactiveAbove = Array.from(poppers).some((popper) => {
    // Tooltip dismissal is respected through defaultPrevented, not this DOM backstop.
    if (popper.matches('[role="tooltip"]') || popper.querySelector('[role="tooltip"]')) return false;
    // Portals later in body are above this overlay; an older popper underneath a
    // newly opened dialog must not prevent that dialog from closing.
    const node = top.node.current;
    return !node || !!(node.compareDocumentPosition(popper) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  escapeSamples.set(event, { top, interactiveAbove });
}

function onOverlayEscape(event: KeyboardEvent) {
  const sample = escapeSamples.get(event);
  escapeSamples.delete(event);
  // React children and Radix get first refusal. A stopped event never reaches
  // this window bubble listener; a prevented event must not dismiss an overlay.
  if (!sample || event.defaultPrevented || sample.interactiveAbove) return;
  // Never fall through to another layer if the sampled one already unmounted.
  if (!overlayStack.includes(sample.top)) return;
  event.preventDefault();
  sample.top.close();
}

/** One Escape owner + shared body scroll-lock for Dialog, Drawer and Lightbox. */
function useOverlayDismiss(open: boolean, onClose: (() => void) | undefined, node: RefObject<HTMLElement | null>) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const entry: OverlayEntry = { token: Symbol("overlay"), node, close: () => closeRef.current?.() };
    if (overlayStack.length === 0) {
      bodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", sampleOverlayEscape, true);
      window.addEventListener("keydown", onOverlayEscape);
    }
    overlayStack.push(entry);
    return () => {
      const index = overlayStack.findIndex((layer) => layer.token === entry.token);
      if (index !== -1) overlayStack.splice(index, 1);
      if (overlayStack.length === 0) {
        window.removeEventListener("keydown", sampleOverlayEscape, true);
        window.removeEventListener("keydown", onOverlayEscape);
        document.body.style.overflow = bodyOverflow;
      }
    };
  }, [open, node]);
}

/** Render `node` into `<body>`, or `null` when closed / server-side.
 *
 *  Every modal overlay here portals, for two reasons. An in-place `position: fixed`
 *  overlay lands under a transformed ancestor (a containing block is created by any
 *  ancestor `transform`/`filter`/`will-change`, and consumers animate things like chat
 *  bubbles). And an overlay opened from inside a scoped surface is a DOM *descendant*
 *  of it, so that surface's scope-local `pl-*` rules silently apply to it — a portal
 *  puts it out of reach. Consequence: overlays are styled by globally-loaded `pl-*`
 *  rules only, never scoped selectors. */
function overlayPortal(open: boolean, node: ReactNode) {
  if (!open || typeof document === "undefined") return null;
  return createPortal(node, document.body);
}

/** Move focus into `ref` on open and cycle Tab within it (a11y modal trap). */
function useFocusTrap(ref: RefObject<HTMLElement | null>, open: boolean) {
  useEffect(() => {
    const node = ref.current;
    if (!open || !node) return;
    const focusables = () =>
      Array.from(
        node.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
    (focusables()[0] ?? node).focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    node.addEventListener("keydown", onKey);
    return () => node.removeEventListener("keydown", onKey);
  }, [ref, open]);
}

/** Modal dialog — scrim + centered card, Esc / backdrop close, focus trap.
 *  Controlled: render with `open` and handle `onClose`.
 *
 *  Portals to `<body>` (see the note on `overlayPortal`): `className` rides the
 *  `.pl-dialog` itself, so a scoped surface styling `.pl-dialog__*` would otherwise
 *  reach every dialog opened from within it, not just its own. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  width,
  padding = "default",
  height = "content",
  className,
}: {
  open: boolean;
  onClose?: () => void;
  title?: ReactNode;
  children?: ReactNode;
  /** Action row pinned to the dialog foot (e.g. Cancel / Confirm buttons). */
  footer?: ReactNode;
  width?: number | string;
  /** Body padding. `"default"` (or omitted) keeps the DS default (`--pl-space-4`);
   *  `"roomy"` opts into `--pl-space-6` for airier content dialogs; `"none"` flushes
   *  it to 0 for edge-to-edge bodies. */
  padding?: "default" | "roomy" | "none";
  /** Dialog height. `"content"` (or omitted) sizes the dialog to its content — today's
   *  default, capped by the shared max-height. `"tall"` pins a fixed tall height
   *  (`min(90dvh, 1000px)`); `"fill"` grows the dialog to the viewport cap. For both
   *  `"tall"` and `"fill"` the body becomes a flex column (`min-height: 0`) that fills
   *  the leftover space and scrolls internally, keeping the head/foot pinned. */
  height?: "content" | "tall" | "fill";
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const labelId = useId();
  useOverlayDismiss(open, onClose, ref);
  useFocusTrap(ref, open);
  return overlayPortal(
    open,
    <div
      className="pl-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={ref}
        className={cx(
          "pl-dialog",
          height === "tall" && "pl-dialog--tall",
          height === "fill" && "pl-dialog--fill",
          className,
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title != null ? labelId : undefined}
        tabIndex={-1}
        style={width != null ? { width, maxWidth: "100%" } : undefined}
      >
        {title != null && (
          <div className="pl-dialog__head">
            <div className="pl-dialog__title" id={labelId}>
              {title}
            </div>
            {onClose && (
              <button type="button" className="pl-iconbtn pl-dialog__close" aria-label="Close" onClick={onClose}>
                ×
              </button>
            )}
          </div>
        )}
        {children != null && (
          <div
            className={cx(
              "pl-dialog__body",
              padding === "roomy" && "pl-dialog__body--roomy",
              padding === "none" && "pl-dialog__body--flush",
              (height === "tall" || height === "fill") && "pl-dialog__body--fill",
            )}
          >
            {children}
          </div>
        )}
        {footer != null && <div className="pl-dialog__foot">{footer}</div>}
      </div>
    </div>,
  );
}

/** Destructive-confirm convenience over Dialog. `destructive` reddens confirm. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title?: ReactNode;
  children?: ReactNode;
  confirmLabel?: ReactNode;
  cancelLabel?: ReactNode;
  destructive?: boolean;
  onConfirm?: () => void;
  onClose?: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      width={420}
      footer={
        <>
          <Button onClick={onClose}>{cancelLabel}</Button>
          <Button variant={destructive ? "danger" : "primary"} onClick={() => onConfirm?.()}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}

/** Slide-in side panel / sheet. Esc / backdrop close, focus trap.
 *  Portals to `<body>` for the same reasons as Dialog (see `overlayPortal`).
 *
 *  `side` picks the edge: `left`/`right` slide a full-height column in from the
 *  side; `top`/`bottom` slide a full-width sheet in from the top/bottom edge
 *  (mobile bottom-sheet). `size` sets the extent along the slide axis — width
 *  for left/right, height for top/bottom — capped by CSS so a sheet never
 *  exceeds the viewport. */
export function Drawer({
  open,
  onClose,
  side = "right",
  title,
  children,
  footer,
  size,
  width,
  className,
}: {
  open: boolean;
  onClose?: () => void;
  side?: "left" | "right" | "top" | "bottom";
  title?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** Extent along the slide axis: width for `left`/`right`, height for
   *  `top`/`bottom`. Defaults to the CSS size (420px wide / auto up to 85dvh
   *  tall). */
  size?: number | string;
  /** @deprecated Alias for `size` on `left`/`right`. Prefer `size`. */
  width?: number | string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const labelId = useId();
  useOverlayDismiss(open, onClose, ref);
  useFocusTrap(ref, open);
  const vertical = side === "top" || side === "bottom";
  const extent = size ?? width;
  const sheetStyle =
    extent != null
      ? vertical
        ? { height: extent, maxHeight: "100%" }
        : { width: extent, maxWidth: "100%" }
      : undefined;
  return overlayPortal(
    open,
    <div
      className="pl-overlay pl-overlay--drawer"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={ref}
        className={cx("pl-drawer", `pl-drawer--${side}`, className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title != null ? labelId : undefined}
        tabIndex={-1}
        style={sheetStyle}
      >
        {title != null && (
          <div className="pl-drawer__head">
            <div className="pl-drawer__title" id={labelId}>
              {title}
            </div>
            {onClose && (
              <button type="button" className="pl-iconbtn pl-dialog__close" aria-label="Close" onClick={onClose}>
                ×
              </button>
            )}
          </div>
        )}
        <div className="pl-drawer__body">{children}</div>
        {footer != null && <div className="pl-drawer__foot">{footer}</div>}
      </div>
    </div>,
  );
}

/** Lean fullscreen image overlay (lightbox) — the `.pl-overlay` scrim with the image
 *  at up to 96vw × 96vh. Esc / backdrop / × close, focus trap, body scroll-lock (the
 *  same plumbing as Dialog/Drawer). Controlled: render with `open`, handle `onClose`.
 *
 *  Portals to `<body>` (see `overlayPortal`) — it's opened from inside scoped surfaces,
 *  e.g. the markdown kit's image fullscreen. */
export function Lightbox({
  open,
  onClose,
  src,
  alt,
  className,
}: {
  open: boolean;
  onClose?: () => void;
  /** Image source, shown at up to 96vw × 96vh. */
  src: string;
  alt?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useOverlayDismiss(open, onClose, ref);
  useFocusTrap(ref, open);
  return overlayPortal(
    open,
    <div
      className="pl-overlay pl-overlay--lightbox"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={ref}
        className={cx("pl-lightbox", className)}
        role="dialog"
        aria-modal="true"
        aria-label={alt || "Image"}
        tabIndex={-1}
      >
        <img className="pl-lightbox__img" src={src} alt={alt ?? ""} />
        {onClose && (
          <button type="button" className="pl-iconbtn pl-lightbox__close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        )}
      </div>
    </div>,
  );
}

type ToastOptions = { tone?: Status; title?: ReactNode; message: ReactNode; duration?: number };
type ToastItem = Required<Pick<ToastOptions, "tone" | "message" | "duration">> & {
  id: string;
  title?: ReactNode;
};

const ToastContext = createContext<((opts: ToastOptions) => string) | null>(null);

/** Corner the toast stack anchors to. The newest toast always appears nearest the anchored
 *  edge (top-anchored stacks grow downward; bottom-anchored grow upward). */
export type ToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

/** Wrap the app once. Exposes `useToast()` to push transient notifications. */
export function ToastProvider({
  children,
  max = 4,
  position = "bottom-right",
}: {
  children: ReactNode;
  max?: number;
  /** Where the toast stack anchors on screen. Default `"bottom-right"`. */
  position?: ToastPosition;
}) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const dismiss = useCallback((id: string) => setToasts((ts) => ts.filter((t) => t.id !== id)), []);
  const toast = useCallback(
    (opts: ToastOptions) => {
      const id = `t${(seq.current += 1)}`;
      const item: ToastItem = {
        id,
        tone: opts.tone ?? "neutral",
        title: opts.title,
        message: opts.message,
        duration: opts.duration ?? 4000,
      };
      setToasts((ts) => [...ts.slice(-(max - 1)), item]);
      return id;
    },
    [max],
  );
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pl-toast-stack" data-position={position} role="region" aria-label="Notifications">
        {toasts.map((t) => (
          <ToastView key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastView({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  useEffect(() => {
    if (toast.duration <= 0) return;
    const h = setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => clearTimeout(h);
  }, [toast, onDismiss]);
  return (
    <div className={cx("pl-toast", toast.tone !== "neutral" && `pl-toast--${toast.tone}`)} role="status">
      <div className="pl-toast__body">
        {toast.title != null && <div className="pl-toast__title">{toast.title}</div>}
        <div className="pl-toast__msg">{toast.message}</div>
      </div>
      <button type="button" className="pl-iconbtn pl-toast__close" aria-label="Dismiss" onClick={() => onDismiss(toast.id)}>
        ×
      </button>
    </div>
  );
}

/** Returns `toast(opts)` — call to push a notification. Throws outside provider. */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a <ToastProvider>");
  return ctx;
}

/** CSS-only hover/focus tooltip. Wrap the trigger; `label` is the bubble. */
/** A collision-aware tooltip (Radix-backed). `side` is the *preferred* edge — it
 *  auto-flips/shifts to stay within the viewport (`collisionPadding`), so a tooltip
 *  on an edge control (e.g. a corner utility-bar button) never clips. Self-contained:
 *  no app-root `TooltipProvider` needed — each instance scopes its own. An empty
 *  `label` renders the child bare. The trigger wraps `children` in a span, so it
 *  anchors any child, including disabled buttons (which don't emit pointer events
 *  themselves). */
export function Tooltip({
  label,
  side = "top",
  align = "center",
  sideOffset = 6,
  collisionPadding = 8,
  delayDuration = 200,
  children,
}: {
  label: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  collisionPadding?: number;
  delayDuration?: number;
  children: ReactNode;
}) {
  if (label === null || label === undefined || label === "") return <>{children}</>;
  return (
    <RTooltip.Provider delayDuration={delayDuration}>
      <RTooltip.Root>
        <RTooltip.Trigger asChild>
          <span className="pl-tip-wrap">{children}</span>
        </RTooltip.Trigger>
        <RTooltip.Portal>
          <RTooltip.Content
            className="pl-tip"
            side={side}
            align={align}
            sideOffset={sideOffset}
            collisionPadding={collisionPadding}
          >
            {label}
          </RTooltip.Content>
        </RTooltip.Portal>
      </RTooltip.Root>
    </RTooltip.Provider>
  );
}

/** Anchored floating content (Radix-backed) — the generic primitive under
 *  filters, pickers, comboboxes, etc. Collision-aware positioning + dismissal
 *  handled by Radix. Controlled or uncontrolled via `open` / `onOpenChange`. */
export function Popover({
  trigger,
  children,
  open,
  onOpenChange,
  side = "bottom",
  align = "center",
  className,
}: {
  /** The element that opens the popover (rendered as the anchor). */
  trigger: ReactNode;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  className?: string;
}) {
  return (
    <RPopover.Root open={open} onOpenChange={onOpenChange}>
      <RPopover.Trigger asChild>{trigger}</RPopover.Trigger>
      <RPopover.Portal>
        <RPopover.Content
          className={cx("pl-popover", className)}
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
        >
          {children}
        </RPopover.Content>
      </RPopover.Portal>
    </RPopover.Root>
  );
}

/** Dismiss the enclosing Popover — wrap a Button/element (e.g. a "Done" action). */
export function PopoverClose({ children }: { children: ReactNode }) {
  return <RPopover.Close asChild>{children}</RPopover.Close>;
}
