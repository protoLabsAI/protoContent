// Built-in CommandPalette views + the chat transport seam. Each `*View(config)`
// factory returns a PaletteView the host can morph into; the bodies are real
// components (hooks inside) so they own their own input/state.
//
// The Command / registry / provider model lives in the host (command-palette.tsx);
// commandsView is the view that renders it — reading static commands reactively and
// running async providers (live plugin search) against the query.
import type { ReactNode } from "react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Kbd } from "./primitives";
import { cx } from "./internal";
import type { Command, PaletteContext, PaletteRegistry, PaletteView } from "./command-palette";
import {
  Conversation,
  Message,
  PromptInput,
  StreamingCursor,
  Suggestion,
  TypingIndicator,
} from "./ai";

// ── Commands view ────────────────────────────────────────────────────────────────

type CommandsViewBase = {
  /** Static matching, including empty-query recents. Defaults to matchCommand. */
  filter?: (cmd: Command, q: string) => boolean;
  /** Opt remote results into filter; false preserves remote search semantics. */
  filterProviderRows?: boolean;
  /** Order/filter the deduplicated visible list for the live query. */
  rank?: (cmds: Command[], q: string) => Command[];
  placeholder?: string;
  emptyLabel?: string;
  /** Shown while async providers resolve (default "Searching…"). */
  loadingLabel?: string;
  width?: number;
  footerHint?: ReactNode;
};

/** Either a live `registry` (commands + providers, the extensible path) or a fixed
 *  `commands` array (a self-contained, non-extensible palette). */
export type CommandsViewConfig =
  | (CommandsViewBase & { registry: PaletteRegistry; commands?: never })
  | (CommandsViewBase & { commands: Command[]; registry?: never });

const NOOP_SUB = (_l: () => void) => () => {};
const ZERO = () => 0;

const SearchIcon = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
    <circle cx="7" cy="7" r="4.5" />
    <path d="M11 11l3 3" />
  </svg>
);

export function matchCommand(c: Command, q: string): boolean {
  const query = q.trim().toLowerCase();
  if (!query) return true;
  const hay = [c.label, c.hint, c.group, c.source?.label, ...(c.keywords ?? [])]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return query.split(/\s+/).every((term) => hay.includes(term));
}

function CommandsBody({ ctx, config }: { ctx: PaletteContext; config: CommandsViewConfig }) {
  const registry = "registry" in config ? config.registry : undefined;
  const staticList = "commands" in config ? config.commands : undefined;
  const { placeholder = "Type a command or search…", emptyLabel = "No matches", loadingLabel = "Searching…" } = config;

  const [q, setQ] = useState("");
  const [selection, setSelection] = useState<{ q: string; id?: string }>({ q: "" });
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Re-render when the registry changes (commands/providers added or withdrawn).
  const regVersion = useSyncExternalStore(
    registry?.subscribe ?? NOOP_SUB,
    registry?.getVersion ?? ZERO,
    registry?.getVersion ?? ZERO,
  );

  // Always-present commands: registry statics + each provider's static commands, or
  // the fixed array. Stamped with each provider's source for the chip.
  const baseCommands = useMemo<Command[]>(() => {
    if (!registry) return staticList ?? [];
    const providerStatics = registry
      .getProviders()
      .flatMap((p) => (p.commands ?? []).map((c) => (p.source ? { source: p.source, ...c } : c)));
    return [...registry.getStaticCommands(), ...providerStatics];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registry, regVersion, staticList]);

  // Async provider results for the live query (debounced + cancellable).
  const [dynamic, setDynamic] = useState<{ q: string; cmds: Command[] }>({ q: "", cmds: [] });
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const providers = registry?.getProviders().filter((p) => p.getCommands) ?? [];
    if (providers.length === 0) {
      setDynamic({ q, cmds: [] });
      setLoading(false);
      return;
    }
    const ac = new AbortController();
    let alive = true;
    setLoading(true);
    const t = setTimeout(async () => {
      const settled = await Promise.allSettled(
        providers.map((p) => Promise.resolve(p.getCommands!(q, { signal: ac.signal }))),
      );
      if (!alive || ac.signal.aborted) return;
      const cmds = settled.flatMap((r, i) =>
        r.status === "fulfilled"
          ? r.value.map((c) => (providers[i].source ? { source: providers[i].source, ...c } : c))
          : [],
      );
      setDynamic({ q, cmds });
      setLoading(false);
    }, 120);
    return () => {
      alive = false;
      ac.abort();
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registry, regVersion, q]);

  const { filter = matchCommand, filterProviderRows = false, rank } = config;

  // Static matches (client-filtered) + dynamic results (already query-specific), deduped.
  const filtered = useMemo(() => {
    const seen = new Set<string>();
    const out: Command[] = [];
    const currentDynamic = dynamic.q === q ? dynamic.cmds : [];
    for (const c of [...baseCommands.filter((c) => filter(c, q)),
      ...currentDynamic.filter((c) => !filterProviderRows || filter(c, q))]) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      out.push(c);
    }
    return rank ? rank(out, q) : out;
  }, [baseCommands, dynamic, q, filter, filterProviderRows, rank]);

  // Resolve before rendering/handling Enter, including same-length reorders.
  const selectedIndex = selection.q === q ? filtered.findIndex((c) => c.id === selection.id) : -1;
  const sel = selectedIndex < 0 ? 0 : selectedIndex;
  const selectedId = filtered[sel]?.id;
  const signature = JSON.stringify(filtered.map((c) => c.id));
  useEffect(() => {
    setSelection({ q, id: selectedId });
  }, [q, selectedId]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[data-sel="true"]')?.scrollIntoView({ block: "nearest" });
  }, [sel, signature]);

  const run = (c: Command | undefined) => {
    // Reject an event from a rendered query that no longer matches the input.
    if (inputRef.current?.value !== q) return;
    if (c && !c.disabled) c.run(ctx);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelection({ q, id: filtered[(sel + 1) % filtered.length]?.id });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelection({ q, id: filtered[(sel - 1 + filtered.length) % filtered.length]?.id });
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(filtered[sel]);
    }
    // Escape bubbles to the panel (host pops / closes).
  };

  let lastGroup: string | undefined;

  return (
    <div className="pl-cmdk-commands">
      <div className="pl-cmdk-commands__search">
        <span className="pl-cmdk-commands__search-icon" aria-hidden>
          <SearchIcon />
        </span>
        <input
          ref={inputRef}
          className="pl-cmdk-commands__input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          role="combobox"
          aria-expanded
          aria-controls="pl-cmdk-commands-list"
          autoComplete="off"
          spellCheck={false}
        />
        {loading && <span className="pl-cmdk-commands__spinner" aria-label={loadingLabel} title={loadingLabel} />}
      </div>
      {/* The list caps at 340px by default; a host can retune that (and add a min-height
          floor so the panel doesn't jump as matches change) purely in CSS via the
          --pl-cmdk-list-max-height / --pl-cmdk-list-min-height hooks — no prop needed. */}
      <div className="pl-cmdk-commands__list" id="pl-cmdk-commands-list" role="listbox" ref={listRef}>
        {filtered.length === 0 ? (
          <div className="pl-cmdk-commands__empty">{loading ? loadingLabel : emptyLabel}</div>
        ) : (
          filtered.map((c, i) => {
            const selected = i === sel;
            const showHeader = c.group != null && c.group !== lastGroup;
            lastGroup = c.group;
            return (
              <div key={c.id}>
                {showHeader && <div className="pl-cmdk-commands__group">{c.group}</div>}
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-sel={selected || undefined}
                  className={cx(
                    "pl-cmdk-commands__item",
                    selected && "pl-cmdk-commands__item--sel",
                    c.disabled && "pl-cmdk-commands__item--disabled",
                  )}
                  disabled={c.disabled}
                  onMouseMove={() => setSelection({ q, id: c.id })}
                  onClick={() => run(c)}
                >
                  {c.icon != null && (
                    <span className="pl-cmdk-commands__icon" aria-hidden>
                      {c.icon}
                    </span>
                  )}
                  <span className="pl-cmdk-commands__label">{c.label}</span>
                  {c.source && (c.source.label != null || c.source.icon != null) && (
                    <span className="pl-cmdk-commands__chip">
                      {c.source.icon != null && <span aria-hidden>{c.source.icon}</span>}
                      {c.source.label}
                    </span>
                  )}
                  {c.hint != null && <span className="pl-cmdk-commands__hint">{c.hint}</span>}
                  {c.shortcut != null && (
                    <span className="pl-cmdk-commands__shortcut">
                      {(Array.isArray(c.shortcut) ? c.shortcut : [c.shortcut]).map((key, index) => <Kbd key={index}>{key}</Kbd>)}
                    </span>
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/** The root view: a search field over the registry's commands + live provider
 *  results (or a fixed `commands` array). A command's `run(ctx)` morphs the palette
 *  (`ctx.enter("chat", …)`) or does anything else. */
export function commandsView(config: CommandsViewConfig): PaletteView {
  return {
    id: "commands",
    width: config.width ?? 560,
    footerHint: config.footerHint ?? (
      <PaletteHints
        hints={[
          ["↑↓", "navigate"],
          ["↵", "run"],
          ["esc", "close"],
        ]}
      />
    ),
    render: (ctx) => <CommandsBody ctx={ctx} config={config} />,
  };
}

// ── Chat view (talks to an AgentTransport) ───────────────────────────────────────

export type AgentMessage = { role: "user" | "assistant"; content: string };

/** The seam the chat view talks through. `send` yields reply text chunks for the
 *  given history; honor `signal` to make Stop responsive. Implement over a real A2A
 *  endpoint / ORBIS to go live — the view doesn't care which. */
export type AgentTransport = {
  name: string;
  send: (history: AgentMessage[], opts: { signal?: AbortSignal }) => AsyncIterable<string>;
};

/** Props passed at `enter("chat", props)` time. */
export type ChatViewProps = {
  transport: AgentTransport;
  greeting?: ReactNode;
  suggestions?: string[];
};

export type ChatViewConfig = {
  title?: ReactNode;
  width?: number;
};

const BotAvatar = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="3" y="5" width="10" height="7" rx="2" />
    <path d="M8 5V3M5.5 8.5h.01M10.5 8.5h.01" />
  </svg>
);

function ChatBody({ ctx, config }: { ctx: PaletteContext; config: ChatViewConfig }) {
  const props = (ctx.props ?? {}) as Partial<ChatViewProps>;
  const { transport, greeting, suggestions } = props;
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    return () => abortRef.current?.abort();
  }, []);

  if (!transport) {
    return <div className="pl-cmdk-chat__missing">No agent transport provided — pass {`{ transport }`} to enter("chat", …).</div>;
  }

  const send = async (raw: string) => {
    const content = raw.trim();
    if (!content || streaming) return;
    const history: AgentMessage[] = [...messages, { role: "user", content }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setDraft("");
    setStreaming(true);
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      for await (const chunk of transport.send(history, { signal: ac.signal })) {
        if (ac.signal.aborted) break;
        setMessages((m) => {
          const next = m.slice();
          const last = next[next.length - 1];
          next[next.length - 1] = { ...last, content: last.content + chunk };
          return next;
        });
      }
    } catch (err) {
      if (!ac.signal.aborted) {
        setMessages((m) => {
          const next = m.slice();
          next[next.length - 1] = { role: "assistant", content: `⚠️ ${(err as Error).message ?? "Transport error"}` };
          return next;
        });
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  };

  const stop = () => abortRef.current?.abort();
  const empty = messages.length === 0;
  const lastIndex = messages.length - 1;

  return (
    <div className="pl-cmdk-chat">
      <Conversation className="pl-cmdk-chat__convo">
        {empty && greeting != null && (
          <Message role="assistant" avatar={<BotAvatar />}>
            {greeting}
          </Message>
        )}
        {messages.map((m, i) => {
          const isLast = i === lastIndex;
          const isStreamingThis = streaming && isLast && m.role === "assistant";
          return (
            <Message key={i} role={m.role} avatar={m.role === "assistant" ? <BotAvatar /> : undefined} streaming={isStreamingThis}>
              {isStreamingThis && m.content === "" ? (
                <TypingIndicator label={`${transport.name} is replying`} />
              ) : (
                <>
                  {m.content}
                  {isStreamingThis && <StreamingCursor />}
                </>
              )}
            </Message>
          );
        })}
      </Conversation>

      {empty && suggestions != null && suggestions.length > 0 && (
        <div className="pl-cmdk-chat__suggestions">
          {suggestions.map((s) => (
            <Suggestion key={s} onClick={() => send(s)}>
              {s}
            </Suggestion>
          ))}
        </div>
      )}

      <PromptInput
        value={draft}
        onChange={setDraft}
        onSubmit={() => (streaming ? stop() : send(draft))}
        loading={streaming}
        inputRef={inputRef}
        placeholder={`Message ${transport.name}…`}
      />
    </div>
  );
}

/** Chat surface — a streaming transcript + composer over an `AgentTransport`. The
 *  transport (and greeting/suggestions) arrive via `enter("chat", { transport })`. */
export function chatView(config: ChatViewConfig = {}): PaletteView {
  return {
    id: "chat",
    title: config.title ?? "Chat",
    width: config.width ?? 600,
    render: (ctx) => <ChatBody ctx={ctx} config={config} />,
  };
}

// ── Notepad view ─────────────────────────────────────────────────────────────────

export type NotepadViewProps = {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
};

export type NotepadViewConfig = {
  title?: ReactNode;
  width?: number;
  placeholder?: string;
};

function NotepadBody({ ctx, config }: { ctx: PaletteContext; config: NotepadViewConfig }) {
  const props = (ctx.props ?? {}) as NotepadViewProps;
  const [text, setText] = useState(props.value ?? "");
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    const len = el.value.length;
    el.setSelectionRange(len, len);
  }, []);

  const update = (v: string) => {
    setText(v);
    props.onChange?.(v);
  };

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="pl-cmdk-note">
      <textarea
        ref={ref}
        className="pl-cmdk-note__field"
        value={text}
        onChange={(e) => update(e.target.value)}
        placeholder={props.placeholder ?? config.placeholder ?? "Jot something…"}
        spellCheck={false}
      />
      <div className="pl-cmdk-note__meta">{words === 0 ? "empty" : `${words} word${words === 1 ? "" : "s"}`}</div>
    </div>
  );
}

/** Notepad surface — a focused textarea. `enter("notepad", { value, onChange })` to
 *  seed/persist text. */
export function notepadView(config: NotepadViewConfig = {}): PaletteView {
  return {
    id: "notepad",
    title: config.title ?? "Notepad",
    width: config.width ?? 640,
    footerHint: <PaletteHints hints={[["esc", "back"]]} />,
    render: (ctx) => <NotepadBody ctx={ctx} config={config} />,
  };
}

// ── Shared footer-hint chrome ────────────────────────────────────────────────────

function PaletteHints({ hints }: { hints: [string, string][] }) {
  return (
    <div className="pl-cmdk__hints">
      {hints.map(([key, label]) => (
        <span key={label} className="pl-cmdk__hint">
          <kbd className="pl-cmdk__kbd">{key}</kbd>
          {label}
        </span>
      ))}
    </div>
  );
}

// ── Mock transport (the A2A stand-in) ────────────────────────────────────────────

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function defaultReply(name: string, lastUser: string): string {
  return `I'm ${name} — a mock transport standing in for a live A2A agent. You said: "${lastUser}". Swap me for a real \`AgentTransport\` (an A2A endpoint or ORBIS) and this same view goes live, no UI changes.`;
}

/** A streaming stub `AgentTransport` for demos/tests — yields a canned reply word by
 *  word so the streaming UI (cursor, autoscroll, Stop) is exercised. Cancels promptly
 *  on `signal`. Replace with a real client to ship. */
export function mockTransport(
  opts: {
    name?: string;
    reply?: (history: AgentMessage[]) => string;
    delayMs?: number;
  } = {},
): AgentTransport {
  const { name = "Agent", reply, delayMs = 22 } = opts;
  return {
    name,
    async *send(history, { signal }) {
      const lastUser = [...history].reverse().find((m) => m.role === "user")?.content ?? "";
      const text = reply ? reply(history) : defaultReply(name, lastUser);
      const tokens = text.match(/\S+\s*/g) ?? [text];
      for (const t of tokens) {
        if (signal?.aborted) return;
        await sleep(delayMs);
        if (signal?.aborted) return;
        yield t;
      }
    },
  };
}
