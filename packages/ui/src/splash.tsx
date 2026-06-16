import type { CSSProperties, ReactNode } from "react";
import { useEffect, useState } from "react";
import { cx } from "./internal";

// Boot-time brand surfaces, extracted from the protoAgent + ORBIS consoles so apps
// stop re-implementing them. Fully slot-driven (icon-agnostic) and themed off --pl-*
// tokens — the wordmark uses --pl-gradient-brand, so it white-labels.

function automated(): boolean {
  return typeof navigator !== "undefined" && (navigator as Navigator & { webdriver?: boolean }).webdriver === true;
}

/** Full-screen brand bumper shown over the app on launch — a centered logo + the
 *  gradient wordmark with a rise entrance.
 *
 *  Presentation by default (host renders + unmounts). Make it self-dismissing with
 *  `holdMs`; it then exits by fading over `fadeMs` (the ORBIS path) or, with
 *  `viewTransition`, via the View Transitions API cross-fade (the protoAgent path).
 *  `once` (a sessionStorage key) shows it a single time per tab session and skips it
 *  under automation. `onDone` fires on dismiss. */
export function Splash({
  logo,
  word,
  children,
  gradient = true,
  holdMs,
  fadeMs = 450,
  viewTransition = false,
  once,
  onDone,
  className,
}: {
  /** The brand mark (any element — the DS is icon-agnostic). To gradient-fill it to
   *  match the word, reference the shipped SVG def: `fill="url(#pl-brand-gradient)"`
   *  (or `stroke=`) on the logo's SVG — CSS can't gradient a slotted SVG from outside. */
  logo?: ReactNode;
  /** Wordmark. Rendered in the brand gradient when `gradient`, else solid. Or pass
   *  `children` for full control. */
  word?: ReactNode;
  children?: ReactNode;
  /** Brand-gradient fill on the wordmark (and the logo, if it references the def).
   *  Off → solid `--pl-color-fg`. Default on. */
  gradient?: boolean;
  /** Self-dismiss after this many ms. Omit for a host-controlled overlay. */
  holdMs?: number;
  /** Fade-out duration on dismiss (ignored when `viewTransition` drives the exit). */
  fadeMs?: number;
  /** Dismiss via the View Transitions API (cross-fade splash out + app in) instead
   *  of the self-contained opacity fade. Falls back to the fade where unsupported. */
  viewTransition?: boolean;
  /** sessionStorage key — show once per tab session; also skips under automation. */
  once?: string;
  onDone?: () => void;
  className?: string;
}) {
  const seen = () => {
    if (automated()) return true;
    if (!once) return false;
    try {
      return sessionStorage.getItem(once) === "1";
    } catch {
      return false; // storage blocked — show it
    }
  };
  const [gone, setGone] = useState(() => (holdMs != null ? seen() : false));
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (holdMs == null || gone) return;
    if (once) {
      try {
        sessionStorage.setItem(once, "1"); // mark seen now, so a refresh during the hold also skips
      } catch {
        /* storage blocked */
      }
    }
    const finish = () => {
      setGone(true);
      onDone?.();
    };
    let exit: number | undefined;
    const hold = window.setTimeout(() => {
      const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
      if (viewTransition && typeof doc.startViewTransition === "function") {
        doc.startViewTransition(finish);
      } else {
        setFading(true); // CSS opacity fade, then unmount
        exit = window.setTimeout(finish, fadeMs);
      }
    }, holdMs);
    return () => {
      window.clearTimeout(hold);
      if (exit) window.clearTimeout(exit);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gone) return null;
  const style: CSSProperties | undefined = fading ? { opacity: 0, transitionDuration: `${fadeMs}ms` } : undefined;
  return (
    <div
      className={cx("pl-splash", className)}
      style={style}
      role="img"
      aria-label={typeof word === "string" ? word : undefined}
    >
      {gradient && <BrandGradientDef />}
      <div className="pl-splash__rise">
        {logo != null && (
          <div className="pl-splash__mark" aria-hidden>
            {logo}
          </div>
        )}
        {children ?? (word != null && <div className={cx("pl-splash__word", gradient && "pl-splash__word--gradient")}>{word}</div>)}
      </div>
    </div>
  );
}

/** A zero-size SVG carrying `#pl-brand-gradient` (the `--pl-gradient-brand` stops) so
 *  a slotted logo can match the wordmark with `fill="url(#pl-brand-gradient)"` /
 *  `stroke=`. Rendered by `Splash` when `gradient`; export it for use elsewhere. */
export function BrandGradientDef() {
  return (
    <svg width="0" height="0" aria-hidden focusable="false" style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="pl-brand-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--pl-color-brand-lavender)" />
          <stop offset="50%" stopColor="var(--pl-color-brand-indigo-bright)" />
          <stop offset="100%" stopColor="var(--pl-color-brand-indigo)" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Cold-start / loading gate — a centered mark + spinner + title + detail, with an
 *  optional `action` (e.g. a retry/escape `Button`). Shown while a slow backend warms
 *  up so the app holds instead of flashing a failure. The shell only — the host owns
 *  the stage/progress logic. All slots optional.
 *
 *  The root carries `role="status" aria-live="polite"`, so swapping `title`/`detail`
 *  (e.g. "Starting…" → "isn't responding") is announced without a host wrapper.
 *  `state="failed"` drops the spinner (a spinner beside an error + Retry reads as
 *  still-trying) and adds `.pl-bootgate--failed` as a styling hook. */
export function BootGate({
  logo,
  title,
  detail,
  action,
  state = "loading",
  className,
}: {
  logo?: ReactNode;
  title?: ReactNode;
  detail?: ReactNode;
  action?: ReactNode;
  /** `failed` hides the spinner for terminal-error copy. Default `"loading"`. */
  state?: "loading" | "failed";
  className?: string;
}) {
  return (
    <div
      className={cx("pl-bootgate", state === "failed" && "pl-bootgate--failed", className)}
      role="status"
      aria-live="polite"
    >
      <div className="pl-bootgate__inner">
        {logo != null && (
          <div className="pl-bootgate__mark" aria-hidden>
            {logo}
          </div>
        )}
        {state === "loading" && <div className="pl-bootgate__spinner" aria-hidden />}
        {title != null && <div className="pl-bootgate__title">{title}</div>}
        {detail != null && <p className="pl-bootgate__detail">{detail}</p>}
        {action}
      </div>
    </div>
  );
}
