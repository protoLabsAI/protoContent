// A morphing command palette built for extensibility. ⌘K summons it showing a root
// commands view; any command can `enter(viewId, props)` to morph the body into
// another component (chat, notepad, a plugin's iframe page, …). The spine is a
// reactive PaletteRegistry: core + every enabled plugin contribute commands, async
// command providers (live search), and views into one registry; the palette renders
// whatever's there and re-renders as contributions come and go.
//
// Host-agnostic by design — it knows "native view", "iframe view", "command",
// "async provider", and nothing about protoAgent. The trusted protoAgent adapter
// compiles plugin manifests into registry entries (and declarative actions into a
// command's run()); the DS never imports plugin code. Same component serves the
// in-app overlay AND a frameless desktop window via `presentation`.
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { cx } from "./internal";
import { useOverlayLayer } from "./overlay-layer";
import { commandsView } from "./command-palette.views";

// ── Attribution ──────────────────────────────────────────────────────────────────

/** Who contributed a command/view — "core" or a plugin. Drives grouping, the source
 *  chip, and per-source scoping (disable everything a plugin contributed at once). */
export type PaletteSource = {
  /** Stable id, e.g. "core" or "plugin:projectboard". */
  id: string;
  /** Human label for the source chip (e.g. "projectBoard"). */
  label?: string;
  icon?: ReactNode;
};

// ── Commands ─────────────────────────────────────────────────────────────────────

/** A single palette command. `run(ctx)` is where it acts — call `ctx.enter(...)` to
 *  morph the palette, or anything else. The protoAgent adapter compiles a plugin's
 *  declarative manifest action into this `run`, so the DS stays function-based and
 *  never executes plugin code itself. */
export type Command = {
  id: string;
  label: string;
  hint?: string;
  /** Display-only keycaps; excluded from default matching. */
  shortcut?: string | string[];
  icon?: ReactNode;
  keywords?: string[];
  /** Section header — contiguous same-group commands render under one heading. */
  group?: string;
  /** Set by the registry from the registering source; shown as a chip. */
  source?: PaletteSource;
  disabled?: boolean;
  run: (ctx: PaletteContext) => void;
};

/** A dynamic command source — `getCommands(query)` returns results for the live
 *  query (a plugin's "search X"). Called debounced + cancellable; honor `signal`.
 *  `commands` are always-present statics this provider also contributes. */
export type CommandProvider = {
  id: string;
  source?: PaletteSource;
  commands?: Command[];
  getCommands?: (query: string, opts: { signal: AbortSignal }) => Command[] | Promise<Command[]>;
};

// ── Views ────────────────────────────────────────────────────────────────────────

/** Handed to every view's `render` and every command's `run`. */
export type PaletteContext = {
  /** Morph into `viewId`, pushing it on the stack. `props` reach the view as `ctx.props`. */
  enter: (viewId: string, props?: unknown) => void;
  /** Pop to the previous view — or close when already at the root. */
  back: () => void;
  /** Close the palette outright. */
  close: () => void;
  props: unknown;
};

/** A surface the palette body can morph into. Native (React `render`) for core /
 *  trusted code; for sandboxed plugins use `pluginView()` (an iframe). */
export type PaletteView = {
  id: string;
  title?: ReactNode;
  /** Panel width (px) while active — the width delta is part of the morph. */
  width?: number;
  footerHint?: ReactNode;
  source?: PaletteSource;
  render: (ctx: PaletteContext) => ReactNode;
};

// ── Registry ─────────────────────────────────────────────────────────────────────

/** The reactive contribution bus. Core + plugins register commands / providers /
 *  views; the palette subscribes and re-renders. Every `register*` returns an
 *  unregister fn (call it on plugin disable). */
export type PaletteRegistry = {
  registerCommands: (commands: Command[], opts?: { source?: PaletteSource; id?: string }) => () => void;
  registerProvider: (provider: CommandProvider) => () => void;
  registerViews: (views: PaletteView[]) => () => void;
  getStaticCommands: () => Command[];
  getProviders: () => CommandProvider[];
  getViews: () => PaletteView[];
  /** Monotonic version — the useSyncExternalStore snapshot. */
  getVersion: () => number;
  subscribe: (listener: () => void) => () => void;
};

let groupSeq = 0;

/** Create a contribution registry. Seed it with `initial` (core's own commands /
 *  views / providers); plugins layer on via the `register*` methods. */
export function createPaletteRegistry(initial: {
  commands?: Command[];
  providers?: CommandProvider[];
  views?: PaletteView[];
} = {}): PaletteRegistry {
  let groups: { id: string; commands: Command[] }[] = initial.commands?.length
    ? [{ id: "initial", commands: initial.commands }]
    : [];
  let providers: CommandProvider[] = [...(initial.providers ?? [])];
  let views: PaletteView[] = [...(initial.views ?? [])];
  const listeners = new Set<() => void>();
  let version = 0;
  const bump = () => {
    version += 1;
    for (const l of listeners) l();
  };
  const stamp = (commands: Command[], source?: PaletteSource) =>
    source ? commands.map((c) => ({ source, ...c })) : commands;

  return {
    registerCommands(commands, opts = {}) {
      const id = opts.id ?? `cmds:${(groupSeq += 1)}`;
      groups = [...groups, { id, commands: stamp(commands, opts.source) }];
      bump();
      return () => {
        groups = groups.filter((g) => g.id !== id);
        bump();
      };
    },
    registerProvider(provider) {
      providers = [...providers, provider];
      bump();
      return () => {
        providers = providers.filter((p) => p !== provider);
        bump();
      };
    },
    registerViews(vs) {
      views = [...views, ...vs];
      bump();
      return () => {
        views = views.filter((v) => !vs.includes(v));
        bump();
      };
    },
    getStaticCommands: () => groups.flatMap((g) => g.commands),
    getProviders: () => providers,
    getViews: () => views,
    getVersion: () => version,
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

// ── Plugin (iframe) view ─────────────────────────────────────────────────────────

/** Config for a sandboxed plugin page rendered in the palette body. The DS owns the
 *  console→page handshake (the sender side; `plugin-kit.js` is the receiver), so a
 *  plugin's own page themes + authenticates with no extra wiring. */
export type PluginViewConfig = {
  id: string;
  title?: ReactNode;
  width?: number;
  /** Body height (px) the iframe fills. Default 460. */
  height?: number;
  /** Page URL the plugin serves (same-origin `/plugins/<id>/…`). */
  url?: string;
  /** Inline HTML for demos/tests (alternative to `url`). */
  srcDoc?: string;
  /** iframe sandbox — defaults to the protoAgent view contract. */
  sandbox?: string;
  /** Curated console theme (the 6-key set) posted on init + on re-theme. */
  theme?: Record<string, string>;
  /** Operator bearer the page uses for same-origin authed calls. */
  token?: string;
  source?: PaletteSource;
};

/** Runtime overrides passed at `enter("plugin:…", props)` time. */
export type PluginViewProps = Partial<Pick<PluginViewConfig, "url" | "srcDoc" | "theme" | "token">>;

function originOf(url: string | undefined): string {
  if (!url || typeof location === "undefined") return "*";
  try {
    return new URL(url, location.href).origin;
  } catch {
    return "*";
  }
}

function PluginViewBody({ ctx, config }: { ctx: PaletteContext; config: PluginViewConfig }) {
  const overrides = (ctx.props ?? {}) as PluginViewProps;
  const url = overrides.url ?? config.url;
  const srcDoc = overrides.srcDoc ?? config.srcDoc;
  const theme = overrides.theme ?? config.theme;
  const token = overrides.token ?? config.token;
  const ref = useRef<HTMLIFrameElement>(null);
  // Keep `back` current for the iframe keydown listener without re-attaching it.
  const backRef = useRef(ctx.back);
  backRef.current = ctx.back;
  const innerDocRef = useRef<Document | null>(null);

  // The sender side of the protoAgent handshake: srcDoc iframes are opaque-origin so
  // they only accept "*"; a real same-origin URL gets its precise origin.
  const targetOrigin = srcDoc ? "*" : originOf(url);
  const post = useCallback(
    (type: "protoagent:init" | "protoagent:theme") => {
      // The bearer rides only on `init`, and only to a resolved origin: a "*" target
      // would hand it to whatever document is in the frame. `theme` never carries it —
      // no receiver (plugin-kit.js, the docs snippet, protoAgent's own handshake) reads
      // a token off a re-theme.
      const message = type === "protoagent:init" && targetOrigin !== "*" ? { type, token, theme } : { type, theme };
      ref.current?.contentWindow?.postMessage(message, targetOrigin);
    },
    [token, theme, targetOrigin],
  );

  // Re-theme live when the curated theme changes (operator theme switch).
  useEffect(() => {
    post("protoagent:theme");
  }, [post]);

  // Keystrokes inside a (cross-document) iframe never bubble to the palette, so Escape
  // can't pop back the normal way. For a same-origin page, listen on its own document
  // and route Escape straight to back(); also focus the frame so it's usable on open.
  // Best-effort — a cross-origin page throws on document access (the host's window-level
  // Escape still covers the case where focus is on the panel, not inside the frame).
  const escFromFrame = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      backRef.current();
    }
  }, []);
  const onLoad = useCallback(() => {
    post("protoagent:init");
    try {
      const doc = ref.current?.contentWindow?.document ?? null;
      if (doc) {
        doc.addEventListener("keydown", escFromFrame);
        innerDocRef.current = doc;
      }
      ref.current?.focus();
    } catch {
      /* cross-origin frame — skip; the host window Escape covers panel focus */
    }
  }, [post, escFromFrame]);
  useEffect(
    () => () => {
      innerDocRef.current?.removeEventListener("keydown", escFromFrame);
    },
    [escFromFrame],
  );

  return (
    <div className="pl-cmdk-plugin" style={{ height: config.height ?? 460 }}>
      <iframe
        ref={ref}
        className="pl-cmdk-plugin__frame"
        title={typeof config.title === "string" ? config.title : config.id}
        src={url}
        srcDoc={srcDoc}
        sandbox={config.sandbox ?? "allow-scripts allow-same-origin allow-forms allow-popups"}
        onLoad={onLoad}
      />
    </div>
  );
}

/** A plugin-contributed view: a sandboxed iframe page, themed + authed via the
 *  protoAgent handshake. Register it so a command can `ctx.enter(view.id, …)`. */
export function pluginView(config: PluginViewConfig): PaletteView {
  return {
    id: config.id,
    title: config.title,
    width: config.width ?? 620,
    source: config.source,
    render: (ctx) => <PluginViewBody ctx={ctx} config={config} />,
  };
}

// ── Host ─────────────────────────────────────────────────────────────────────────

export type Presentation = "overlay" | "inline" | "fullscreen";

export type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The contribution registry — commands, providers, and views all flow through it. */
  registry: PaletteRegistry;
  /** View shown on open (default "commands" — auto-synthesized from the registry if
   *  no view with that id is registered). */
  rootView?: string;
  /** overlay (default) = scrim + centered card; inline = embedded in-flow (in-app
   *  tool); fullscreen = fills the window (a frameless desktop palette window). */
  presentation?: Presentation;
  /** Vertical placement within the overlay: "top" (default — anchored ~12vh down, the
   *  palette convention) or "center" (vertically centered). Overlay / fullscreen only;
   *  ignored inline. */
  align?: "top" | "center";
  /** Whether the overlay paints its dimming scrim. Default true; `false` makes the
   *  overlay transparent (still click-outside-to-close) — e.g. a frameless desktop
   *  launcher window that wants the palette to float over the page with no backdrop. */
  scrim?: boolean;
  /** Fallback panel width when a view omits its own. */
  width?: number;
  className?: string;
};

const DEFAULT_WIDTH = 560;

function focusables(node: HTMLElement): HTMLElement[] {
  return Array.from(
    node.querySelectorAll<HTMLElement>(
      'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),iframe,[tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.offsetParent !== null);
}

/** ⌘K / Ctrl+K → `onTrigger`. Convenience for the host to toggle the palette; the
 *  palette itself stays controlled. */
export function usePaletteHotkey(
  onTrigger: () => void,
  { key = "k", enabled = true }: { key?: string; enabled?: boolean } = {},
) {
  useEffect(() => {
    if (!enabled) return;
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === key.toLowerCase()) {
        e.preventDefault();
        onTrigger();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onTrigger, key, enabled]);
}

type Frame = { viewId: string; props?: unknown };

/** The morphing, plugin-extensible command palette. */
export function CommandPalette({
  open,
  onOpenChange,
  registry,
  rootView = "commands",
  presentation = "overlay",
  align = "top",
  scrim = true,
  width: fallbackWidth = DEFAULT_WIDTH,
  className,
}: CommandPaletteProps) {
  // Subscribe to the registry so contributed/withdrawn views re-resolve live.
  const regVersion = useSyncExternalStore(registry.subscribe, registry.getVersion, registry.getVersion);
  const viewMap = useMemo(() => {
    const m = new Map<string, PaletteView>();
    for (const v of registry.getViews()) m.set(v.id, v);
    // Auto-provide a registry-backed root commands view if none was registered.
    if (!m.has(rootView)) m.set(rootView, { ...commandsView({ registry }), id: rootView });
    return m;
    // regVersion drives re-resolution.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registry, rootView, regVersion]);

  const [stack, setStack] = useState<Frame[]>([{ viewId: rootView }]);
  const panelRef = useRef<HTMLDivElement>(null);
  const isOverlay = presentation !== "inline";

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Start each open session at the root view.
  useEffect(() => {
    if (open) setStack([{ viewId: rootView }]);
  }, [open, rootView]);

  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  const enter = useCallback((viewId: string, props?: unknown) => {
    setStack((s) => [...s, { viewId, props }]);
  }, []);
  const back = useCallback(() => {
    if (stack.length > 1) setStack((s) => s.slice(0, -1));
    else close();
  }, [stack.length, close]);

  // Modal palettes share Escape ownership and scroll lock with Dialog/Drawer.
  // Wait for the portal mount so a palette initially open inside a Dialog joins
  // above its parent. Same-origin iframe keys still route through escFromFrame.
  useOverlayLayer(open && mounted && isOverlay, back, panelRef);

  const onPanelKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      // Inline palettes claim Escape only from inside their own panel, after
      // children have first refusal. React portal events also bubble here, but a
      // portalled modal owns its own Escape even when this is its React parent.
      if (!isOverlay && e.key === "Escape" && !e.defaultPrevented && panelRef.current?.contains(e.target as Node)) {
        e.preventDefault();
        back();
      }
      // Modal Escape also works when focus has fallen to the document body.
      if (e.key === "Tab" && isOverlay) {
        const node = panelRef.current;
        if (!node) return;
        const f = focusables(node);
        if (f.length === 0) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [isOverlay, back],
  );

  const active = stack[stack.length - 1];
  const view = active ? viewMap.get(active.viewId) : undefined;
  const canBack = stack.length > 1;
  const width = view?.width ?? fallbackWidth;
  const ctx: PaletteContext = useMemo(
    () => ({ enter, back, close, props: active?.props }),
    [enter, back, close, active?.props],
  );

  if (!view) return null;

  const panel = (
    <motion.div
      ref={panelRef}
      className={cx("pl-cmdk__panel", `pl-cmdk__panel--${presentation}`, className)}
      role="dialog"
      aria-modal={isOverlay || undefined}
      aria-label={typeof view.title === "string" ? view.title : "Command palette"}
      tabIndex={-1}
      onKeyDown={onPanelKeyDown}
      // Width comes from the active view via `style` so `layout` FLIPs BOTH dimensions
      // in one pass; the popLayout body cross-fade masks the resize. Fullscreen fills
      // the window; inline fills its container — both ignore the per-view width.
      style={presentation === "fullscreen" ? undefined : presentation === "inline" ? { width: "100%" } : { width }}
      initial={{ opacity: 0, scale: 0.96, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 10 }}
      transition={{ type: "spring", stiffness: 480, damping: 40, mass: 0.85 }}
      layout
    >
      {canBack && (
        <div className="pl-cmdk__head">
          <button type="button" className="pl-iconbtn pl-cmdk__back" onClick={back} aria-label="Back">
            <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M10 4L6 8l4 4" />
            </svg>
          </button>
          {view.title != null && <div className="pl-cmdk__title">{view.title}</div>}
          {view.source?.label != null && <span className="pl-cmdk__source">{view.source.label}</span>}
          <div className="pl-cmdk__head-spacer" />
          <button type="button" className="pl-iconbtn pl-cmdk__close" onClick={close} aria-label="Close">
            ×
          </button>
        </div>
      )}
      <div className="pl-cmdk__body">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={active.viewId}
            className="pl-cmdk__view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          >
            {view.render(ctx)}
          </motion.div>
        </AnimatePresence>
      </div>
      {view.footerHint != null && <div className="pl-cmdk__foot">{view.footerHint}</div>}
    </motion.div>
  );

  // Inline: no portal, no scrim — embed in-flow (an in-app tool / panel / tab).
  if (presentation === "inline") {
    return (
      <MotionConfig reducedMotion="user">
        <AnimatePresence>{open && <div className="pl-cmdk pl-cmdk--inline">{panel}</div>}</AnimatePresence>
      </MotionConfig>
    );
  }

  if (!mounted) return null;

  // Overlay / fullscreen: portal over a scrim.
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className={cx(
            "pl-overlay pl-cmdk-overlay",
            presentation === "fullscreen" && "pl-cmdk-overlay--full",
            align === "center" && "pl-cmdk-overlay--center",
            !scrim && "pl-cmdk-overlay--no-scrim",
          )}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
        >
          <MotionConfig reducedMotion="user">{panel}</MotionConfig>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

// ── Built-in views + the chat transport seam ────────────────────────────────────
export { matchCommand, commandsView, chatView, notepadView, mockTransport } from "./command-palette.views";
export type {
  CommandsViewConfig,
  ChatViewProps,
  ChatViewConfig,
  NotepadViewProps,
  NotepadViewConfig,
  AgentMessage,
  AgentTransport,
} from "./command-palette.views";
