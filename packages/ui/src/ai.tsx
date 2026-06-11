import type { HTMLAttributes, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { cx } from "./internal";

// ── Conversation ─────────────────────────────────────────────────────────────

/** Scrollable message thread. Wraps a list of `<Message>` elements. */
export function Conversation({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("pl-convo", className)} {...rest}>
      {children}
    </div>
  );
}

// ── Message ───────────────────────────────────────────────────────────────────

export type MessageRole = "user" | "assistant" | "system";

/** A single message in a conversation. `avatar` accepts any element (icon,
 *  initials div, image). `streaming` pulses the border while text is arriving. */
export function Message({
  role = "assistant",
  avatar,
  timestamp,
  streaming = false,
  children,
  className,
}: {
  role?: MessageRole;
  /** Leading avatar — icon, initials, or image. */
  avatar?: ReactNode;
  /** Trailing timestamp / metadata line. */
  timestamp?: ReactNode;
  /** True while the message content is still streaming in. */
  streaming?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "pl-message",
        `pl-message--${role}`,
        streaming && "pl-message--streaming",
        className,
      )}
    >
      {avatar != null && (
        <div className="pl-message__avatar" aria-hidden>
          {avatar}
        </div>
      )}
      <div className="pl-message__body">
        <div className="pl-message__content">{children}</div>
        {timestamp != null && <div className="pl-message__ts">{timestamp}</div>}
      </div>
    </div>
  );
}

// ── StreamingCursor ───────────────────────────────────────────────────────────

/** Blinking cursor appended to in-flight streamed text. */
export function StreamingCursor({ className }: { className?: string }) {
  return <span className={cx("pl-streaming-cursor", className)} aria-hidden />;
}

// ── Reasoning ────────────────────────────────────────────────────────────────

/** Collapsible thinking / chain-of-thought block. While `streaming`, the header
 *  shows a pulse and stays expanded; once done it becomes collapsible. */
export function Reasoning({
  children,
  open: controlledOpen,
  onOpenChange,
  defaultOpen,
  streaming = false,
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

// ── ToolCall ──────────────────────────────────────────────────────────────────

export type ToolCallStatus = "pending" | "running" | "done" | "error";

/** Collapsible tool invocation — shows name + status chip, optionally expands
 *  to reveal the params JSON and result. Auto-expands when status is `error`. */
export function ToolCall({
  name,
  status = "pending",
  params,
  children,
  className,
}: {
  /** Function / tool name (e.g. `"read_file"`, `"mcp__studio_brand__voice_context"`). */
  name: string;
  status?: ToolCallStatus;
  /** Input parameters — rendered as formatted JSON. */
  params?: Record<string, unknown>;
  /** Result content — any element or text. */
  children?: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(status === "error");

  // Auto-expand on error; auto-close if going back to running
  useEffect(() => {
    if (status === "error") setOpen(true);
  }, [status]);

  const statusLabel: Record<ToolCallStatus, string> = {
    pending: "pending",
    running: "running…",
    done: "done",
    error: "error",
  };

  return (
    <div className={cx("pl-tool-call", `pl-tool-call--${status}`, className)}>
      <button
        className="pl-tool-call__header"
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {/* Tool icon */}
        <svg className="pl-tool-call__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M13 2l-1.5 1.5-1-1L12 1a3 3 0 01.5 5.5L8 11H5v-3l4.5-4.5A3 3 0 0113 2z" />
          <path d="M3 13l2-2" />
        </svg>
        <code className="pl-tool-call__name">{name}</code>
        <span className={cx("pl-tool-call__status", `pl-tool-call__status--${status}`)}>
          {status === "running" && <span className="pl-tool-call__spinner" aria-hidden />}
          {statusLabel[status]}
        </span>
        {/* Expand chevron */}
        <svg className={cx("pl-tool-call__chevron", open && "pl-tool-call__chevron--open")} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 4l4 4-4 4" />
        </svg>
      </button>
      {open && (
        <div className="pl-tool-call__body">
          {params != null && (
            <pre className="pl-tool-call__params"><code>{JSON.stringify(params, null, 2)}</code></pre>
          )}
          {children != null && (
            <div className="pl-tool-call__result">{children}</div>
          )}
        </div>
      )}
    </div>
  );
}

// ── PromptInput ───────────────────────────────────────────────────────────────

/** Growing textarea chat input. Enter submits (Shift+Enter newline). `actions`
 *  renders left of the send button — use for model picker, attachment, etc. */
export function PromptInput({
  value,
  onChange,
  onSubmit,
  placeholder = "Message…",
  loading = false,
  disabled = false,
  actions,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  /** True while a response is streaming — disables submit and shows a stop indicator. */
  loading?: boolean;
  disabled?: boolean;
  /** Slot rendered left of the send button (model picker, attach, etc.). */
  actions?: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Auto-grow up to ~6 lines
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!loading && !disabled && value.trim()) onSubmit();
    }
  };

  const canSubmit = !disabled && !loading && value.trim().length > 0;

  return (
    <div className={cx("pl-prompt", disabled && "pl-prompt--disabled", className)}>
      <textarea
        ref={ref}
        className="pl-prompt__field"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKey}
        placeholder={placeholder}
        disabled={disabled || loading}
        rows={1}
        aria-label={placeholder}
      />
      <div className="pl-prompt__bar">
        {actions != null && <div className="pl-prompt__actions">{actions}</div>}
        <button
          className={cx("pl-prompt__send", loading && "pl-prompt__send--loading")}
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit && !loading}
          aria-label={loading ? "Stop" : "Send"}
        >
          {loading ? (
            // Stop square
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
