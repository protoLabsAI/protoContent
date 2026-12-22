import type {
  ClipboardEvent as ReactClipboardEvent,
  HTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  Ref,
} from "react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { restoreFocus } from "./prompt-focus";
import { cx } from "./internal";
import { Button } from "./primitives";
import { Progress, Skeleton } from "./data";
import { Checkbox } from "./forms";

// ToolCard lives in tool-card.tsx — re-exported here so the ai module is the
// single import surface for chat/AI UIs.
export { ToolCard, ToolCardList, ToolSection } from "./tool-card";
export type { ToolCardStatus } from "./tool-card";

// Markdown lives in its own module (`@protolabsai/ui/markdown`) so streamdown's
// heavy engine (Shiki + Mermaid + KaTeX) only loads for consumers who render
// markdown. Re-exported here for discoverability as part of the AI kit; this
// re-export is tree-shakeable (the package is side-effect-free bar CSS), so plain
// Message/Conversation consumers don't ship streamdown unless they use `Markdown`.
// Prefer importing from `@protolabsai/ui/markdown` directly to make that explicit.
export { Markdown } from "./markdown";
export type { MarkdownProps, ControlsConfig, IconMap, ImageControlsConfig, ThemeInput } from "./markdown";

// ── Conversation ─────────────────────────────────────────────────────────────

/** Scrollable message thread — owns its own scroll. While `autoScroll` (default),
 *  it stays pinned to the bottom as content streams in, and surfaces a "jump to
 *  latest" button when the reader scrolls up (clearing it re-pins). Give it a
 *  bounded height — e.g. a flex child with `style={{ flex: 1, minHeight: 0 }}` —
 *  so the inner viewport can scroll. */
export function Conversation({
  children,
  autoScroll = true,
  className,
  ...rest
}: {
  children: ReactNode;
  /** Keep the view pinned to the newest content while it streams (default true). */
  autoScroll?: boolean;
} & Omit<HTMLAttributes<HTMLDivElement>, "children">) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  // Mirror in a ref so the ResizeObserver reads the live value without re-subscribing.
  const atBottomRef = useRef(true);
  const setPinned = (v: boolean) => {
    atBottomRef.current = v;
    setAtBottom(v);
  };

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    setPinned(dist < 32);
  };

  // Land at the bottom on mount and re-pin as streamed content grows the thread.
  useEffect(() => {
    if (!autoScroll) return;
    const content = contentRef.current;
    const el = scrollRef.current;
    if (!content || !el) return;
    el.scrollTop = el.scrollHeight;
    const ro = new ResizeObserver(() => {
      if (atBottomRef.current) el.scrollTop = el.scrollHeight;
    });
    ro.observe(content);
    return () => ro.disconnect();
  }, [autoScroll]);

  return (
    <div className={cx("pl-convo-wrap", className)} {...rest}>
      <div className="pl-convo-scroll" ref={scrollRef} onScroll={onScroll}>
        <div className="pl-convo" ref={contentRef}>
          {children}
        </div>
      </div>
      {autoScroll && !atBottom && (
        <button
          type="button"
          className="pl-convo__jump"
          aria-label="Jump to latest"
          onClick={() => {
            const el = scrollRef.current;
            if (!el) return;
            el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
            setPinned(true);
          }}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M8 3v10M3.5 8.5L8 13l4.5-4.5" />
          </svg>
        </button>
      )}
    </div>
  );
}

// ── Message ───────────────────────────────────────────────────────────────────

export type MessageRole = "user" | "assistant" | "system";

/** A single message in a conversation. `avatar` accepts any element (icon,
 *  initials div, image). `streaming` pulses the border while text is arriving.
 *
 *  `queued` marks a message that hasn't landed yet — a mid-turn steer waiting to
 *  fold into the running turn (queue-while-working). It dims the bubble and adds a
 *  pending footer (spinner + `queuedLabel`); pass `onCancel` for a ✕ to drop it
 *  before it's consumed. Pair with `<PromptInput busy>`. */
export function Message({
  role = "assistant",
  avatar,
  origin,
  timestamp,
  streaming = false,
  queued = false,
  queuedLabel = "Queued",
  onCancel,
  children,
  className,
}: {
  role?: MessageRole;
  /** Leading avatar — icon, initials, or image. */
  avatar?: ReactNode;
  /** Provenance for a message sent on the user's behalf — a "from ‹source›" line
   *  rendered as its OWN block above the content (never inline, so it can't run into
   *  the text). A frame proposes a message, the user confirms it through `ConfirmChip`,
   *  and this says who originated it (ADR 0118 D4, #575). Works for every role; the
   *  user role is the main use. With `onClick` it's a button (e.g. jump to the source
   *  frame); without, a non-interactive div. `icon` is decorative (aria-hidden). */
  origin?: { label: ReactNode; icon?: ReactNode; onClick?: () => void };
  /** Trailing timestamp / metadata line. */
  timestamp?: ReactNode;
  /** True while the message content is still streaming in. */
  streaming?: boolean;
  /** True while the message is queued (not yet folded into the running turn). */
  queued?: boolean;
  /** Pending-footer text shown while `queued` (default "Queued"). */
  queuedLabel?: ReactNode;
  /** When set + `queued`, renders a ✕ to cancel the message before it's consumed. */
  onCancel?: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "pl-message",
        `pl-message--${role}`,
        streaming && "pl-message--streaming",
        queued && "pl-message--queued",
        className,
      )}
    >
      {avatar != null && (
        <div className="pl-message__avatar" aria-hidden>
          {avatar}
        </div>
      )}
      <div className="pl-message__body">
        {origin != null && <MessageOrigin {...origin} />}
        <div className="pl-message__content">{children}</div>
        {queued && (
          <div className="pl-message__queued">
            <span className="pl-message__queued-spinner" aria-hidden />
            <span className="pl-message__queued-label">{queuedLabel}</span>
            {onCancel && (
              <button
                type="button"
                className="pl-iconbtn pl-message__queued-cancel"
                aria-label="Cancel queued message"
                title="Cancel"
                onClick={onCancel}
              >
                <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>
            )}
          </div>
        )}
        {timestamp != null && <div className="pl-message__ts">{timestamp}</div>}
      </div>
    </div>
  );
}

/** The message's `origin` slot — a "from ‹source›" provenance line. Its OWN block
 *  line (CSS is `display:flex`, NEVER inline-flex) so it sits above the content
 *  rather than running into it. A button when `onClick` is set, an inert div
 *  otherwise; the icon is decorative. Internal to Message. */
function MessageOrigin({ label, icon, onClick }: { label: ReactNode; icon?: ReactNode; onClick?: () => void }) {
  const inner = (
    <>
      {icon != null && (
        <span className="pl-message__origin-icon" aria-hidden>
          {icon}
        </span>
      )}
      <span className="pl-message__origin-label">{label}</span>
    </>
  );
  return onClick ? (
    <button type="button" className="pl-message__origin" onClick={onClick}>
      {inner}
    </button>
  ) : (
    <div className="pl-message__origin">{inner}</div>
  );
}

// ── MessageActions ─────────────────────────────────────────────────────────────

/** A single message action — an icon button with an accessible label (also shown
 *  as a tooltip). Omit `active` for a plain action (copy, regenerate); pass a
 *  boolean `active` to make it a toggle (the chosen thumbs-up/down), which sets
 *  `aria-pressed` and highlights when on. */
export function MessageAction({
  label,
  icon,
  onClick,
  active,
  disabled = false,
  className,
}: {
  /** Accessible name + tooltip. */
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  /** Toggle state — when defined the button becomes a toggle (`aria-pressed`). */
  active?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={cx("pl-iconbtn", "pl-msg-action", active && "pl-msg-action--active", className)}
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
    </button>
  );
}

/** Hover toolbar of `MessageAction`s — copy, regenerate, feedback. Render as the
 *  last child of a `<Message>`; it sits under the content and is hidden until the
 *  message is hovered or focused (and always shown on touch). Pass `pinned` to keep
 *  it visible — e.g. once the reader has picked a feedback rating. `align="end"`
 *  right-aligns it under a user message. */
export function MessageActions({
  children,
  pinned = false,
  align = "start",
  className,
}: {
  children: ReactNode;
  /** Keep visible regardless of hover (touch, or after a feedback choice). */
  pinned?: boolean;
  align?: "start" | "end";
  className?: string;
}) {
  return (
    <div
      className={cx(
        "pl-msg-actions",
        pinned && "pl-msg-actions--pinned",
        align === "end" && "pl-msg-actions--end",
        className,
      )}
    >
      {children}
    </div>
  );
}

// ── StreamingCursor ───────────────────────────────────────────────────────────

/** Blinking cursor appended to in-flight streamed text. */
export function StreamingCursor({ className }: { className?: string }) {
  return <span className={cx("pl-streaming-cursor", className)} aria-hidden />;
}

// ── TypingIndicator ────────────────────────────────────────────────────────────

/** Pre-token "assistant is typing" indicator — three pulsing dots. Show inside a
 *  `<Message role="assistant">` after the request is sent but before the first
 *  token lands (`StreamingCursor` is for mid-stream text once tokens arrive). */
export function TypingIndicator({
  label = "Assistant is typing",
  className,
}: {
  /** Accessible status text (announced; not shown). */
  label?: string;
  className?: string;
}) {
  return (
    <span className={cx("pl-typing", className)} role="status" aria-label={label}>
      <span className="pl-typing__dot" />
      <span className="pl-typing__dot" />
      <span className="pl-typing__dot" />
    </span>
  );
}

// ── Reasoning ────────────────────────────────────────────────────────────────

/** Collapsible thinking / chain-of-thought block. While `streaming`, the header
 *  shows a pulse and stays expanded; once done it becomes collapsible.
 *
 *  `surface` picks the block's background tier. The default `"inset"` (sunken,
 *  the darkest surface) suits a code-well / page-ground context. Inline in a chat
 *  stream — where the panel is already `--pl-color-bg-raised` — inset reads as a
 *  recessed hole *below* the panel; pass `surface="subtle"` (or `"raised"`) to lift
 *  it to a quiet "thinking" surface that sits at or above the panel. (Consumers can
 *  also set `--pl-color-reasoning-bg` directly for an arbitrary value.) (#273) */
export function Reasoning({
  children,
  open: controlledOpen,
  onOpenChange,
  defaultOpen,
  streaming = false,
  surface = "inset",
  title,
  className,
}: {
  children: ReactNode;
  /** Controlled open state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Uncontrolled default — when `streaming` is true, defaults to open. */
  defaultOpen?: boolean;
  /** True while the model is still thinking — shows animated indicator, locks open. */
  streaming?: boolean;
  /** Background tier. `"inset"` (default) sits below the page ground; `"subtle"` /
   *  `"raised"` lift it for inline-in-chat use so it doesn't read as a hole. */
  surface?: "inset" | "subtle" | "raised";
  /** Header label. Defaults to "Thinking…" while streaming, "Reasoning" when done. */
  title?: ReactNode;
  className?: string;
}) {
  const [localOpen, setLocalOpen] = useState(defaultOpen ?? streaming);

  // Auto-expand when streaming starts; keep user choice once done.
  useEffect(() => {
    if (streaming) setLocalOpen(true);
  }, [streaming]);

  const isOpen = controlledOpen ?? localOpen;
  const toggle = () => {
    if (streaming) return; // locked open while streaming
    const next = !isOpen;
    setLocalOpen(next);
    onOpenChange?.(next);
  };

  const label = title ?? (streaming ? "Thinking…" : "Reasoning");

  return (
    <div
      className={cx(
        "pl-reasoning",
        isOpen && "pl-reasoning--open",
        streaming && "pl-reasoning--streaming",
        surface !== "inset" && `pl-reasoning--surface-${surface}`,
        className,
      )}
    >
      <button
        className="pl-reasoning__toggle"
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        disabled={streaming}
      >
        {/* Chevron */}
        <svg className="pl-reasoning__chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 4l4 4-4 4" />
        </svg>
        <span className="pl-reasoning__label">{label}</span>
        {streaming && <span className="pl-reasoning__pulse" aria-hidden />}
      </button>
      {isOpen && (
        <div className="pl-reasoning__body">{children}</div>
      )}
    </div>
  );
}

// ── CodeBlock ─────────────────────────────────────────────────────────────────

/** Code block with optional language label and copy button. Pass pre-highlighted
 *  HTML via `dangerouslySetInnerHTML` on the inner `<code>`, or raw `code` for
 *  plain display. No syntax-highlighting dependency — bring your own if needed. */
export function CodeBlock({
  code,
  language,
  showCopy = true,
  className,
}: {
  code: string;
  language?: string;
  /** Show a copy button (default true). */
  showCopy?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className={cx("pl-code-block", className)}>
      {(language || showCopy) && (
        <div className="pl-code-block__header">
          {language && <span className="pl-code-block__lang">{language}</span>}
          {showCopy && (
            <button className="pl-code-block__copy" type="button" onClick={copy} aria-label="Copy code">
              {copied ? (
                // Check icon
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 8l3.5 3.5L13 5" />
                </svg>
              ) : (
                // Copy icon
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="5" y="5" width="8" height="9" rx="1.5" />
                  <path d="M11 5V3.5A1.5 1.5 0 009.5 2h-6A1.5 1.5 0 002 3.5v7A1.5 1.5 0 003.5 12H5" />
                </svg>
              )}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          )}
        </div>
      )}
      <pre className="pl-code-block__pre"><code className="pl-code-block__code">{code}</code></pre>
    </div>
  );
}

// ── PromptInput ───────────────────────────────────────────────────────────────

/** A pending composer attachment. Presentation only — the host owns the file
 *  object and upload; this just renders the chip. `thumbnail` (a data/object URL)
 *  renders an image preview; otherwise a kind glyph shows.
 *
 *  Optional extras (all additive — omit them and the chip renders exactly as
 *  before): `number` leads with a numbered badge (e.g. an element "pick"), `meta`
 *  adds a trailing mono detail ("Hero.tsx:42"), `tone` + `status` mark a quality
 *  (dot + border tint, with `status` as visible text — colour is never the only
 *  signal), `label` names the chip for assistive tech, and `inert` keeps the body
 *  non-interactive even when the composer has `onOpenAttachment`. */
export type PromptAttachment = {
  id: string;
  name: string;
  /** `"image"` shows a thumbnail when `thumbnail` is set; `"file"` shows a doc glyph. */
  kind?: "file" | "image";
  /** Optional human-readable size, e.g. "12 KB". */
  size?: ReactNode;
  /** Object/data URL for an image preview (kind `"image"`). */
  thumbnail?: string;
  /** Leading number badge (`.pl-prompt__chip-num`), rendered before the icon. */
  number?: number;
  /** Trailing mono detail after the name, e.g. "Hero.tsx:42". */
  meta?: ReactNode;
  /** Accessible name for the chip, e.g. "Pick 1, Button, Hero.tsx line 42. Opens
   *  in Code." Names the open button; on a non-openable chip it labels the chip
   *  group. Absent = the visible name. */
  label?: string;
  /** Keep the chip body non-interactive even when `onOpenAttachment` is set.
   *  The remove ✕ (if any) stays focusable. */
  inert?: boolean;
} & (
  | { tone?: undefined; status?: string }
  | {
      /** Quality tone — a leading dot + border tint. Requires `status`. */
      tone: "info" | "warning";
      /** Visible status word shown in the meta, e.g. "approx" / "source unknown". */
      status: string;
    }
);

const CHIP_REMOVE_KEYS = "Delete Backspace";

function AttachmentChip({
  a,
  onRemove,
  onOpen,
  removeRef,
}: {
  a: PromptAttachment;
  onRemove?: (id: string) => void;
  onOpen?: (id: string) => void;
  removeRef?: (el: HTMLButtonElement | null) => void;
}) {
  // Delete / Backspace on a focused chip control removes the chip (advertised via
  // aria-keyshortcuts, never in the accessible name).
  const onControlKey = onRemove
    ? (e: ReactKeyboardEvent<HTMLButtonElement>) => {
        if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          onRemove(a.id);
        }
      }
    : undefined;
  const hasMeta = a.meta != null || (a.tone != null && a.status);
  const body = (
    <>
      {a.number != null && <span className="pl-prompt__chip-num">{a.number}</span>}
      {a.tone != null && <span className="pl-prompt__chip-dot" aria-hidden />}
      {a.kind === "image" && a.thumbnail ? (
        <img className="pl-prompt__chip-thumb" src={a.thumbnail} alt="" aria-hidden />
      ) : (
        <span className="pl-prompt__chip-icon" aria-hidden>
          {a.kind === "image" ? (
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="2.5" width="12" height="11" rx="1.5" /><circle cx="5.5" cy="6" r="1.2" /><path d="M3 11l3-3 3 3 2-2 2 2" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 2H4.5A1.5 1.5 0 003 3.5v9A1.5 1.5 0 004.5 14h7a1.5 1.5 0 001.5-1.5V6z" /><path d="M9 2v4h4" />
            </svg>
          )}
        </span>
      )}
      <span className="pl-prompt__chip-name">{a.name}</span>
      {a.size != null && <span className="pl-prompt__chip-size">{a.size}</span>}
      {hasMeta && (
        <span className="pl-prompt__chip-meta">
          {a.tone != null && a.status}
          {a.tone != null && a.status && a.meta != null && <span aria-hidden>{" · "}</span>}
          {a.meta}
        </span>
      )}
    </>
  );
  const openable = onOpen != null && !a.inert;
  return (
    <span
      className={cx("pl-prompt__chip", a.tone && `pl-prompt__chip--${a.tone}`)}
      title={a.name}
      {...(!openable && a.label ? { role: "group", "aria-label": a.label } : null)}
    >
      {openable ? (
        <button
          type="button"
          className="pl-prompt__chip-open"
          aria-label={a.label ?? a.name}
          aria-keyshortcuts={onRemove ? CHIP_REMOVE_KEYS : undefined}
          onClick={() => onOpen(a.id)}
          onKeyDown={onControlKey}
        >
          {body}
        </button>
      ) : (
        body
      )}
      {onRemove && (
        <button
          ref={removeRef}
          type="button"
          className="pl-iconbtn pl-prompt__chip-remove"
          aria-label={`Remove ${a.name}`}
          aria-keyshortcuts={CHIP_REMOVE_KEYS}
          onClick={() => onRemove(a.id)}
          onKeyDown={onControlKey}
        >
          <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      )}
    </span>
  );
}

/** Growing textarea chat input. Enter submits (Shift+Enter newline). Pending
 *  `attachments` render as removable chips above the field; pass `onAttach` to get
 *  a built-in attach button (the host opens its own picker). Submit is enabled when
 *  there's text OR at least one attachment, so an attachment-only message (e.g.
 *  "describe this image") can be sent. The `actions` slot still renders left of
 *  send — use it for a model picker etc.
 *
 *  **Two busy modes — pick one:**
 *  - `loading` — the field disables and the send button becomes a Stop square
 *    (its `onSubmit` doubles as stop). Use for the simple one-shot case where you
 *    can't type while a response streams.
 *  - `busy` + `onQueue` — **queue-while-working** (mid-turn steering). The field
 *    stays LIVE while a turn runs: Enter/Send calls `onQueue` (not `onSubmit`) so
 *    the typed message folds into the running turn. The send button stays Send,
 *    and — when `onStop` is given — a distinct Stop control renders beside it. Pair
 *    with a `<Message queued>` bubble to show the pending message. Don't pass
 *    `loading` in this mode; `busy` supersedes it for the field-live behavior.
 *
 *  Host-extension seams for command palettes / paste-to-attach: `inputRef`
 *  forwards the textarea; `onKeyDown` runs before Enter-to-submit (preventDefault
 *  to take over the key); `onPaste` fires on the field; `overlay` renders inside
 *  the positioned container for a popover (e.g. a slash-command dropdown). */
export function PromptInput({
  value,
  onChange,
  onSubmit,
  placeholder = "Message…",
  loading = false,
  busy = false,
  onQueue,
  onStop,
  disabled = false,
  attachments,
  onRemoveAttachment,
  onOpenAttachment,
  onAttach,
  actions,
  className,
  inputRef,
  onKeyDown,
  onPaste,
  overlay,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  /** Simple busy mode — disables the field and turns send into a Stop square.
   *  Mutually exclusive with `busy`; use `busy` for queue-while-working. */
  loading?: boolean;
  /** Queue-while-working mode — keep the field live during a running turn so the
   *  user can type a steer. Routes Enter/Send to `onQueue` and (with `onStop`)
   *  renders a distinct Stop control. */
  busy?: boolean;
  /** Called on Enter/Send while `busy` — the message to fold into the running
   *  turn. Required for `busy` to do anything on submit. */
  onQueue?: () => void;
  /** When set + `busy`, renders a self-contained Stop button beside Send. */
  onStop?: () => void;
  disabled?: boolean;
  /** Pending attachments — rendered as chips above the field. */
  attachments?: PromptAttachment[];
  /** When set, each chip gets a remove ✕ (absence = read-only chips). */
  onRemoveAttachment?: (id: string) => void;
  /** When set, each non-`inert` chip's body (number, icon, name, meta) becomes a
   *  button that calls this with the attachment id — e.g. open a pick in Code. */
  onOpenAttachment?: (id: string) => void;
  /** When set, renders a built-in attach button in the bar (host owns the picker). */
  onAttach?: () => void;
  /** Slot rendered left of the send button (model picker, etc.). */
  actions?: ReactNode;
  className?: string;
  /** Forwarded ref to the underlying textarea — for the host to focus it or read
   *  the caret (e.g. a command/@-mention palette). */
  inputRef?: Ref<HTMLTextAreaElement>;
  /** Key handler invoked BEFORE the built-in Enter-to-submit. Call
   *  `e.preventDefault()` to suppress submit — lets a host drive a command-menu /
   *  autocomplete from the field (↑/↓/Enter/Esc). */
  onKeyDown?: (e: ReactKeyboardEvent<HTMLTextAreaElement>) => void;
  /** Paste handler on the field — for paste-to-attach (host reads the clipboard). */
  onPaste?: (e: ReactClipboardEvent<HTMLTextAreaElement>) => void;
  /** Element rendered inside the (positioned) prompt container — anchor a popover
   *  here, e.g. a slash-command / mention dropdown above the field. */
  overlay?: ReactNode;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Each chip's remove ✕, by attachment id — focus targets after a removal.
  const removeBtns = useRef(new Map<string, HTMLButtonElement>());
  // Set when a chip is removed; resolved after the host re-renders the row.
  const pendingFocus = useRef<{ removed: string; next?: string; prev?: string } | null>(null);

  const removeAttachment = onRemoveAttachment
    ? (id: string) => {
        const list = attachments ?? [];
        const i = list.findIndex((x) => x.id === id);
        pendingFocus.current = { removed: id, next: list[i + 1]?.id, prev: i > 0 ? list[i - 1]?.id : undefined };
        onRemoveAttachment(id);
      }
    : undefined;

  // Focus after removal (WCAG 2.4.3): the next chip's ✕, else the previous chip's
  // ✕, else the textarea (else the first enabled control when the field is locked)
  // — never <body>. Runs once per attachments change; if the host declined the
  // removal (the chip is still there) focus is left alone.
  useLayoutEffect(() => {
    const p = pendingFocus.current;
    if (!p) return;
    pendingFocus.current = null;
    if (attachments?.some((x) => x.id === p.removed)) return;
    restoreFocus(
      [
        p.next != null ? removeBtns.current.get(p.next) : undefined,
        p.prev != null ? removeBtns.current.get(p.prev) : undefined,
        ref.current,
      ],
      rootRef.current,
    );
  }, [attachments]);

  // Auto-grow up to ~6 lines
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  // A message is sendable when there's text OR at least one attachment — an
  // attachment-only send (e.g. "describe this image") is valid.
  const hasAttachments = attachments != null && attachments.length > 0;
  const hasContent = value.trim().length > 0 || hasAttachments;

  // Dispatch a submit: while `busy` (queue-while-working) the message folds into
  // the running turn via `onQueue`; otherwise it's a normal `onSubmit`. The simple
  // `loading` mode (or `disabled`) blocks both.
  const fire = () => {
    if (disabled || loading || !hasContent) return;
    if (busy) onQueue?.();
    else onSubmit();
  };

  const handleKey = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    // Host first — it may consume the key (command menu nav) via preventDefault.
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      fire();
    }
  };

  // Merge the internal auto-grow ref with the optional forwarded one.
  const setRef = (el: HTMLTextAreaElement | null) => {
    ref.current = el;
    if (typeof inputRef === "function") inputRef(el);
    else if (inputRef) (inputRef as { current: HTMLTextAreaElement | null }).current = el;
  };

  // `busy` keeps the field live (the whole point of queue-while-working); only the
  // simple `loading` mode or an explicit `disabled` locks it.
  const fieldDisabled = disabled || loading;
  const canSend = hasContent && !disabled && !loading;

  return (
    <div ref={rootRef} className={cx("pl-prompt", disabled && "pl-prompt--disabled", className)}>
      {hasAttachments && (
        <div className="pl-prompt__attachments">
          {attachments.map((a) => (
            <AttachmentChip
              key={a.id}
              a={a}
              onRemove={removeAttachment}
              onOpen={onOpenAttachment}
              removeRef={(el) => {
                if (el) removeBtns.current.set(a.id, el);
                else removeBtns.current.delete(a.id);
              }}
            />
          ))}
        </div>
      )}
      <textarea
        ref={setRef}
        className="pl-prompt__field"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKey}
        onPaste={onPaste}
        placeholder={placeholder}
        disabled={fieldDisabled}
        rows={1}
        aria-label={placeholder}
      />
      <div className="pl-prompt__bar">
        {onAttach && (
          <button
            type="button"
            className="pl-iconbtn pl-prompt__attach"
            aria-label="Attach files"
            title="Attach files"
            disabled={disabled}
            onClick={onAttach}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12.5 7.5l-4.6 4.6a2.5 2.5 0 01-3.5-3.5l5-5a1.7 1.7 0 012.4 2.4l-5 5a.9.9 0 01-1.3-1.3l4.6-4.6" />
            </svg>
          </button>
        )}
        {actions != null && <div className="pl-prompt__actions">{actions}</div>}
        {busy && onStop && (
          // Queue-while-working: send stays "Send" (it queues), so Stop is its own
          // control. Sits left of the send button.
          <button
            type="button"
            className="pl-iconbtn pl-prompt__stop"
            onClick={onStop}
            aria-label="Stop"
            title="Stop"
          >
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
              <rect x="4" y="4" width="8" height="8" rx="1.5" />
            </svg>
          </button>
        )}
        <button
          className={cx("pl-prompt__send", loading && "pl-prompt__send--loading")}
          type="button"
          onClick={loading ? onSubmit : fire}
          disabled={loading ? false : !canSend}
          aria-label={loading ? "Stop" : "Send"}
        >
          {loading ? (
            // Stop square (simple `loading` mode — send doubles as stop)
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
              <rect x="4" y="4" width="8" height="8" rx="1.5" />
            </svg>
          ) : (
            // Send arrow
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M8 13V3M3 8l5-5 5 5" />
            </svg>
          )}
        </button>
      </div>
      {overlay}
    </div>
  );
}

// ── Suggestion ────────────────────────────────────────────────────────────────

/** Quick-action chip for pre-suggested prompts. Render a row of these above
 *  `PromptInput` when the conversation is empty. */
export function Suggestion({
  children,
  onClick,
  icon,
  disabled,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  /** Leading icon. */
  icon?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      className={cx("pl-suggestion", className)}
      type="button"
      onClick={onClick}
      disabled={disabled}
    >
      {icon != null && <span className="pl-suggestion__icon" aria-hidden>{icon}</span>}
      <span className="pl-suggestion__label">{children}</span>
    </button>
  );
}

// ── ConfirmChip ─────────────────────────────────────────────────────────────────

export type ConfirmChipTone = "neutral" | "warning";

/** Inline, NON-modal confirm attached to proposed content — ADR 0118 S19's "the
 *  frame proposes; the user decides". A frame or card proposes an action (e.g.
 *  `Send to chat: "…"`) and the user approves it in place or dismisses it. It is a
 *  SECURITY control, so the component — not the consumer — owns its invariants:
 *
 *   • `role="alertdialog"` + `aria-modal="false"`: assistive tech announces it, but
 *     it is NOT modal. No portal, no focus trap, no autoFocus, and nothing calls
 *     `.focus()` — the user may be mid-sentence in a composer and the chip must
 *     never steal focus. Escape dismisses only when focus is already inside it.
 *   • TRUST RESET — the "Always allow" box (rendered only when `trustLabel` is set)
 *     is internal state that resets to UNCHECKED whenever `proposalKey` changes, so
 *     trust ticked for one proposal never carries to the next. Driven by keying the
 *     inner body on `proposalKey`; the consumer does NOT pass a React `key`.
 *   • ONE-SHOT LATCH — after the first confirm OR dismiss, every further activation
 *     (including Escape) is ignored until `proposalKey` changes, which re-arms it.
 *     The chip never stacks: the consumer replaces the proposal with a new key.
 *
 *  DOM / tab order is content → trust box → Dismiss → Confirm, so a keyboard user
 *  reads the trust scope before reaching Confirm. Lives in `@protolabsai/ui/ai`
 *  beside Message — it is host UI, not an overlay. */
export function ConfirmChip({
  proposalKey,
  ...rest
}: {
  /** The title line, e.g. "Send to chat:" — wired to `aria-labelledby`. */
  title: ReactNode;
  /** The proposed content — wired to `aria-describedby`, rendered inside `<q>`. */
  children: ReactNode;
  /** Identity of the CURRENT proposal. Changing it resets the trust box and re-arms
   *  the latch. REQUIRED whenever `trustLabel` is set so trust can't leak across
   *  proposals. */
  proposalKey: string | number;
  /** Confirm button label (default "Send"). */
  confirmLabel?: ReactNode;
  /** Dismiss button label (default "Dismiss"). */
  dismissLabel?: ReactNode;
  /** When set, renders an "Always allow …" checkbox; omit for no checkbox. */
  trustLabel?: ReactNode;
  /** `"warning"` tints the chip with `--pl-color-status-warning` (default "neutral"). */
  tone?: ConfirmChipTone;
  /** Called once on confirm; `alwaysAllow` is true only if the trust box was ticked
   *  for the current `proposalKey`. */
  onConfirm: (alwaysAllow: boolean) => void;
  onDismiss: () => void;
  className?: string;
}) {
  // Keying the body on proposalKey REMOUNTS it when the proposal changes, which is
  // what clears the trust box + re-arms the latch — so the consumer never has to
  // pass a React `key`, and no consumer can forget to (ADR 0118 S19).
  return <ConfirmChipBody key={proposalKey} {...rest} />;
}

function ConfirmChipBody({
  title,
  children,
  confirmLabel = "Send",
  dismissLabel = "Dismiss",
  trustLabel,
  tone = "neutral",
  onConfirm,
  onDismiss,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  confirmLabel?: ReactNode;
  dismissLabel?: ReactNode;
  trustLabel?: ReactNode;
  tone?: ConfirmChipTone;
  onConfirm: (alwaysAllow: boolean) => void;
  onDismiss: () => void;
  className?: string;
}) {
  const [alwaysAllow, setAlwaysAllow] = useState(false);
  // One-shot latch: flips on the first confirm/dismiss and blocks every later
  // activation until this body remounts (proposalKey change) and clears it.
  const [latched, setLatched] = useState(false);
  const titleId = useId();
  const contentId = useId();

  const confirm = () => {
    if (latched) return;
    setLatched(true);
    onConfirm(alwaysAllow);
  };
  const dismiss = () => {
    if (latched) return;
    setLatched(true);
    onDismiss();
  };

  return (
    <div
      className={cx("pl-confirm-chip", tone === "warning" && "pl-confirm-chip--warning", className)}
      role="alertdialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-describedby={contentId}
      onKeyDown={(e) => {
        // Root-level handler, never a document/window listener: it fires only for
        // keydowns that bubble up from the chip's own controls, so Escape dismisses
        // only when focus is already inside the chip. Latch is honoured via dismiss().
        if (e.key === "Escape") {
          e.stopPropagation();
          dismiss();
        }
      }}
    >
      <div className="pl-confirm-chip__prompt">
        <span id={titleId} className="pl-confirm-chip__title">
          {title}
        </span>{" "}
        <q id={contentId} className="pl-confirm-chip__content">
          {children}
        </q>
      </div>
      <div className="pl-confirm-chip__controls">
        {trustLabel != null && (
          <Checkbox
            className="pl-confirm-chip__trust"
            checked={alwaysAllow}
            onCheckedChange={setAlwaysAllow}
            disabled={latched}
            label={trustLabel}
          />
        )}
        <Button className="pl-confirm-chip__dismiss" size="sm" onClick={dismiss} disabled={latched}>
          {dismissLabel}
        </Button>
        <Button className="pl-confirm-chip__confirm" size="sm" variant="primary" onClick={confirm} disabled={latched}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}

// ── InlineFrameCard ──────────────────────────────────────────────────────────────

export type InlineFrameCardState =
  | "live"
  | "loading"
  | "building"
  | "resume"
  | "superseded"
  | "unavailable";

/** A live embedded frame hosted inline in a transcript (ADR 0118 D2/D5) — the shared
 *  surface behind protoAgent's ArtifactRefChip and FrameComponentHost. It carries a
 *  model-authored artifact's own `<iframe>` right in the message stream, and folds the
 *  former BuildingCard / streaming placeholder in as a `state` (#574) so the build hands
 *  over to the live frame in the SAME box.
 *
 *  Compact, not hero-sized — it reuses the DS `Skeleton`, `Progress` and `Button` rather
 *  than inventing chrome. The whole design turns on ONE invariant: **no layout jump**.
 *  `live`, `loading`, `building` and `resume` share one root `<section>` and one body box
 *  whose height is `height` (a token-based CSS min-height when unset), so switching between
 *  them never resizes the outer box:
 *   • `live` — the body is the `<iframe>` passed as `children`.
 *   • `loading` — that same frame stays mounted under a `Skeleton` overlay; `aria-busy`.
 *   • `building` — a `Skeleton` fill plus a status line in an `aria-live="polite"` region
 *     (and a determinate `Progress` when `progress` is set); `aria-busy`.
 *   • `resume` — the body becomes one full-size, keyboard-reachable button (an evicted
 *     frame past the live-frame cap), keeping the last height.
 *
 *  `superseded` and `unavailable` are NOT the card — they are COMPACT inline chips: a muted
 *  one-liner "title · v{version} → superseded by v{supersededBy}", and an inert chip (no
 *  button or link) carrying `unavailableLabel`. */
export function InlineFrameCard({
  title,
  version,
  icon,
  state = "live",
  height,
  onOpen,
  openLabel = "Open in panel",
  onResume,
  resumeLabel = "Click to resume",
  supersededBy,
  status,
  progress,
  unavailableLabel = "Artifact no longer available",
  children,
  className,
}: {
  title: ReactNode;
  /** Version number — renders a `v{n}` badge in the header / the chip. */
  version?: number;
  /** Leading glyph; decorative (rendered aria-hidden). */
  icon?: ReactNode;
  /** Which state to render (default "live"). */
  state?: InlineFrameCardState;
  /** Body height in px (the consumer has already clamped it). The body box keeps this
   *  across live/loading/building/resume. Falls back to a token-based CSS min-height. */
  height?: number;
  /** When set, renders an "Open in panel" action as a DS Button in the header. */
  onOpen?: () => void;
  /** Open action label (default "Open in panel"). */
  openLabel?: ReactNode;
  /** Called when the resume body is activated (state="resume"). */
  onResume?: () => void;
  /** Resume button label (default "Click to resume"). */
  resumeLabel?: ReactNode;
  /** The newest version that replaced this one (state="superseded"). */
  supersededBy?: number;
  /** Status line shown while building — announced via aria-live="polite". */
  status?: ReactNode;
  /** 0..1 determinate build progress; renders a DS Progress bar when set (building only). */
  progress?: number;
  /** Label for the inert unavailable chip (default "Artifact no longer available"). */
  unavailableLabel?: ReactNode;
  /** The `<iframe>` — rendered only in "live" (and kept mounted under the loading overlay). */
  children?: ReactNode;
  className?: string;
}) {
  // ── Compact chips: NOT the card (no shared root/body) ──
  if (state === "superseded") {
    // Render each number only when it's set, so a missing version / supersededBy never
    // leaks a literal "vundefined":
    //   both set        → " · v2 → superseded by v6"
    //   only supersededBy → " → superseded by v6"
    //   only version    → " · v2 · superseded"
    //   neither         → " · superseded"
    const supersededMeta =
      version != null && supersededBy != null
        ? ` · v${version} → superseded by v${supersededBy}`
        : supersededBy != null
          ? ` → superseded by v${supersededBy}`
          : version != null
            ? ` · v${version} · superseded`
            : " · superseded";
    return (
      <span className={cx("pl-frame-chip", "pl-frame-chip--superseded", className)}>
        {icon != null && (
          <span className="pl-frame-chip__icon" aria-hidden>
            {icon}
          </span>
        )}
        <span className="pl-frame-chip__label">
          <span className="pl-frame-chip__title">{title}</span>
          <span className="pl-frame-chip__meta">{supersededMeta}</span>
        </span>
      </span>
    );
  }
  if (state === "unavailable") {
    // Inert — no button, no link, nothing focusable (the artifact is gone).
    return (
      <span className={cx("pl-frame-chip", "pl-frame-chip--unavailable", className)}>
        {icon != null && (
          <span className="pl-frame-chip__icon" aria-hidden>
            {icon}
          </span>
        )}
        <span className="pl-frame-chip__label">
          <span className="pl-frame-chip__title">{title}</span>
          <span className="pl-frame-chip__meta pl-frame-chip__unavailable">{unavailableLabel}</span>
        </span>
      </span>
    );
  }

  // ── Card states: ONE root + ONE body box, held at the same height → no layout jump ──
  const busy = state === "loading" || state === "building";
  // The body box keeps `height` across every card state; the CSS min-height is the fallback.
  const heightStyle = height != null ? { height } : undefined;
  // children is the frame — present in live, and kept mounted under the loading overlay.
  const showChildren = state === "live" || state === "loading";
  // aria-label must be a real string; a non-string title just goes unlabeled.
  const ariaLabel = typeof title === "string" ? title : undefined;

  return (
    <section
      className={cx("pl-frame-card", `pl-frame-card--${state}`, className)}
      aria-label={ariaLabel}
      aria-busy={busy || undefined}
    >
      <header className="pl-frame-card__head">
        {icon != null && (
          <span className="pl-frame-card__icon" aria-hidden>
            {icon}
          </span>
        )}
        <span className="pl-frame-card__title">{title}</span>
        {version != null && <span className="pl-frame-card__version">{`v${version}`}</span>}
        {onOpen && (
          <Button className="pl-frame-card__open" size="sm" variant="ghost" onClick={onOpen}>
            {openLabel}
          </Button>
        )}
      </header>
      {state === "resume" ? (
        // The WHOLE body is the click target — one keyboard-reachable button at the box height.
        <button
          type="button"
          className="pl-frame-card__body pl-frame-card__resume"
          style={heightStyle}
          onClick={onResume}
        >
          <span className="pl-frame-card__resume-label">{resumeLabel}</span>
        </button>
      ) : (
        <div className="pl-frame-card__body" style={heightStyle}>
          {showChildren && children}
          {state === "loading" && (
            // Overlay the live frame (kept mounted beneath) with a shimmer.
            <div className="pl-frame-card__overlay">
              <Skeleton className="pl-frame-card__fill" height="100%" />
            </div>
          )}
          {state === "building" && (
            <>
              <Skeleton className="pl-frame-card__fill" height="100%" />
              <div className="pl-frame-card__building">
                <div className="pl-frame-card__status" aria-live="polite">
                  {status}
                </div>
                {progress != null && (
                  <Progress className="pl-frame-card__progress" value={progress} max={1} />
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

/** The rejected counterpart of {@link ConfirmChip}: shown in place when a proposal
 *  was refused (the agent is busy, a blocked link, a failed gate). `role="status"`
 *  so the reason is announced politely; a single Dismiss button clears it. */
export function ConfirmChipRejected({
  children,
  dismissLabel = "Dismiss",
  onDismiss,
  className,
}: {
  /** The rejection reason — shown and announced. */
  children: ReactNode;
  dismissLabel?: ReactNode;
  onDismiss: () => void;
  className?: string;
}) {
  return (
    <div className={cx("pl-confirm-chip", "pl-confirm-chip--rejected", className)} role="status">
      <span className="pl-confirm-chip__reason">{children}</span>
      <Button className="pl-confirm-chip__dismiss" size="sm" onClick={onDismiss}>
        {dismissLabel}
      </Button>
    </div>
  );
}
