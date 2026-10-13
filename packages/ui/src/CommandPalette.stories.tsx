import type { Meta, StoryObj } from "@storybook/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "./primitives";
import {
  CommandPalette,
  chatView,
  commandsView,
  matchCommand,
  createPaletteRegistry,
  mockTransport,
  notepadView,
  pluginView,
  usePaletteHotkey,
} from "./command-palette";
import type { Command, PaletteRegistry, PaletteSource, Presentation } from "./command-palette";

const meta: Meta = { title: "Components/Command Palette" };
export default meta;
type Story = StoryObj;

// ── Icons ─────────────────────────────────────────────────────────────────────
const Bot = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="5" width="10" height="7" rx="2" />
    <path d="M8 5V3M5.5 8.5h.01M10.5 8.5h.01" />
  </svg>
);
const Note = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 2.5h6L13 5.5v8a.5.5 0 01-.5.5h-8a.5.5 0 01-.5-.5v-11a.5.5 0 01.5-.5z" />
    <path d="M9.5 2.5V6h3.5" />
  </svg>
);
const Folder = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 4.5A1.5 1.5 0 013.5 3H6l1.5 1.5h5A1.5 1.5 0 0114 6v5.5A1.5 1.5 0 0112.5 13h-9A1.5 1.5 0 012 11.5z" />
  </svg>
);
const Copy = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="5" width="8" height="9" rx="1.5" />
    <path d="M11 5V3.5A1.5 1.5 0 009.5 2h-6A1.5 1.5 0 002 3.5v7A1.5 1.5 0 003.5 12H5" />
  </svg>
);

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const orbis = mockTransport({
  name: "ORBIS",
  reply: (h) =>
    `Routing "${[...h].reverse().find((m) => m.role === "user")?.content ?? ""}" through the streaming pipeline. ` +
    `In production this lands on a live A2A endpoint — the palette stays a thin client over transport.send().`,
});

// ── Story 1: the core experience (registry-backed) ─────────────────────────────
function Demo() {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [lastAction, setLastAction] = useState("");
  const noteRef = useRef("");

  usePaletteHotkey(() => setOpen((o) => !o));

  // One registry, seeded with the core's commands + views. setState identities are
  // stable; mutable values (the note) are read through a ref to avoid stale closures.
  const registry = useMemo<PaletteRegistry>(
    () =>
      createPaletteRegistry({
        views: [chatView(), notepadView()],
        commands: [
          {
            id: "chat-orbis",
            label: "Chat with ORBIS",
            hint: "A2A voice agent",
            icon: <Bot />,
            group: "Agents",
            keywords: ["voice", "a2a"],
            run: (ctx) =>
              ctx.enter("chat", {
                transport: orbis,
                greeting: "ORBIS here — ask me anything about the streaming pipeline.",
                suggestions: ["How does routing work?", "Show me the architecture"],
              }),
          },
          {
            id: "notepad",
            label: "New notepad",
            hint: "scratch buffer",
            icon: <Note />,
            group: "Workspace",
            run: (ctx) =>
              ctx.enter("notepad", {
                value: noteRef.current,
                onChange: (v: string) => {
                  noteRef.current = v;
                  setNote(v);
                },
              }),
          },
          {
            id: "copy-tagline",
            label: "Copy tagline",
            icon: <Copy />,
            group: "Workspace",
            run: (ctx) => {
              navigator.clipboard?.writeText("We build systems that build themselves.");
              setLastAction("Copied tagline to clipboard");
              ctx.close();
            },
          },
          { id: "deploy", label: "Deploy to prod", hint: "needs auth", group: "Workspace", disabled: true, run: () => {} },
        ],
      }),
    [],
  );

  return (
    <div style={{ minHeight: 480, display: "grid", placeItems: "center", gap: 16 }}>
      <div style={{ textAlign: "center", display: "grid", gap: 12 }}>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Open palette
        </Button>
        <div style={{ fontSize: 13, color: "var(--pl-color-fg-muted)" }}>
          or press <kbd className="pl-cmdk__kbd">⌘K</kbd> / <kbd className="pl-cmdk__kbd">Ctrl K</kbd>
        </div>
        {lastAction && <div style={{ fontSize: 12, color: "var(--pl-color-accent)" }}>{lastAction}</div>}
        {note.trim() && (
          <div style={{ fontSize: 12, color: "var(--pl-color-fg-subtle)" }}>
            notepad has {note.trim().split(/\s+/).length} word(s) — survives close/reopen
          </div>
        )}
      </div>
      <CommandPalette open={open} onOpenChange={setOpen} registry={registry} />
    </div>
  );
}

export const Playground: Story = { render: () => <Demo /> };

// ── Story 2: plugin extensibility (the protoAgent shape) ───────────────────────
const CORE: PaletteSource = { id: "core", label: "core" };
const FILES: PaletteSource = { id: "plugin:files", label: "Files", icon: <Folder /> };

const FAKE_FILES = [
  "src/app-shell.tsx",
  "src/command-palette.tsx",
  "src/ai.tsx",
  "docs/decisions/0001-payload.md",
  "specs/voice/principles.json",
  "README.md",
];

// The plugin's own sandboxed page — served by the plugin in production, inlined here.
// It implements the receiver half of the handshake (the DS palette is the sender),
// so it themes itself live from the curated tokens the palette posts.
const PLUGIN_PAGE = `<!doctype html><html><head><meta charset="utf-8"><style>
  :root{--pl-color-bg:#111114;--pl-color-bg-raised:#1a1a1f;--pl-color-fg:#e7e7ea;--pl-color-fg-muted:#9a9aa2;--pl-color-accent:#9b87f2;--pl-color-border:#2a2a30}
  *{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:var(--pl-color-bg);color:var(--pl-color-fg);padding:18px}
  .card{background:var(--pl-color-bg-raised);border:1px solid var(--pl-color-border);border-radius:10px;padding:16px}
  h3{margin:0 0 6px;font-size:14px}p{margin:4px 0;font-size:12px;color:var(--pl-color-fg-muted)}code{color:var(--pl-color-accent)}
  .row{display:flex;gap:8px;margin-top:12px}.sw{width:36px;height:36px;border-radius:8px;border:1px solid var(--pl-color-border)}
  button{margin-top:14px;background:var(--pl-color-accent);color:#0b0b0d;border:0;border-radius:8px;padding:8px 12px;font-size:13px;font-weight:600;cursor:pointer}
</style></head><body><div class="card">
  <h3>📁 Files — sandboxed plugin view</h3>
  <p>Served by the plugin, rendered as an iframe in the palette body and themed via the <code>protoagent:init</code> handshake.</p>
  <p id="status">waiting for handshake…</p>
  <div class="row">
    <div class="sw" style="background:var(--pl-color-bg)"></div>
    <div class="sw" style="background:var(--pl-color-bg-raised)"></div>
    <div class="sw" style="background:var(--pl-color-accent)"></div>
    <div class="sw" style="background:var(--pl-color-fg)"></div>
  </div>
  <button>On-brand action</button>
</div><script>
  var MAP={bg:['--pl-color-bg'],bgPanel:['--pl-color-bg-raised'],fg:['--pl-color-fg'],fgMuted:['--pl-color-fg-muted'],brand:['--pl-color-accent'],border:['--pl-color-border']};
  function apply(t){var r=document.documentElement;Object.keys(t||{}).forEach(function(k){(MAP[k]||(k.indexOf('--pl-')===0?[k]:[])).forEach(function(v){t[k]&&r.style.setProperty(v,t[k])})})}
  addEventListener('message',function(e){var d=e.data||{};if(d.type==='protoagent:init'){apply(d.theme);document.getElementById('status').textContent='✓ themed via handshake'+(d.token?' · bearer received':'')}else if(d.type==='protoagent:theme'){apply(d.theme)}});
</script></body></html>`;

const CURATED_THEME = {
  bg: "#111114",
  bgPanel: "#1a1a1f",
  fg: "#e7e7ea",
  fgMuted: "#9a9aa2",
  brand: "#9b87f2",
  border: "#2a2a30",
};

function PluginDemo() {
  const [open, setOpen] = useState(true);
  const [presentation, setPresentation] = useState<Presentation>("overlay");
  const [filesEnabled, setFilesEnabled] = useState(false);

  usePaletteHotkey(() => setOpen((o) => !o));

  const registry = useMemo<PaletteRegistry>(
    () =>
      createPaletteRegistry({
        views: [chatView()],
        commands: [
          { id: "chat-orbis", label: "Chat with ORBIS", icon: <Bot />, group: "Agents", source: CORE, run: (ctx) => ctx.enter("chat", { transport: orbis, greeting: "ORBIS here." }) },
        ],
      }),
    [],
  );

  // Install / uninstall the "Files plugin" — registers a command, an async search
  // provider, and an iframe view, and tears them all down on disable. install ≠
  // enable: this is the trust gate, modeled.
  useEffect(() => {
    if (!filesEnabled) return;
    const offCmds = registry.registerCommands(
      [{ id: "files:browser", label: "Open file browser", hint: "plugin view", icon: <Folder />, run: (ctx) => ctx.enter("plugin:files:browser") }],
      { source: FILES },
    );
    const offProvider = registry.registerProvider({
      id: "files-search",
      source: FILES,
      getCommands: async (q, { signal }) => {
        if (!q.trim()) return [];
        await sleep(280); // simulate the plugin's API round-trip
        if (signal.aborted) return [];
        return FAKE_FILES.filter((f) => f.toLowerCase().includes(q.toLowerCase()))
          .slice(0, 6)
          .map<Command>((f) => ({
            id: `file:${f}`,
            label: f,
            hint: "open",
            run: (ctx) => {
              window.alert(`open ${f}`);
              ctx.close();
            },
          }));
      },
    });
    const offView = registry.registerViews([
      pluginView({ id: "plugin:files:browser", title: "Files", source: FILES, height: 380, srcDoc: PLUGIN_PAGE, theme: CURATED_THEME, token: "demo-bearer-token" }),
    ]);
    return () => {
      offCmds();
      offProvider();
      offView();
    };
  }, [filesEnabled, registry]);

  const palette = <CommandPalette open={open} onOpenChange={setOpen} registry={registry} presentation={presentation} />;

  return (
    <div style={{ minHeight: 540, display: "grid", gap: 16, padding: 16 }}>
      <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: "var(--pl-color-fg)" }}>
          <input type="checkbox" checked={filesEnabled} onChange={(e) => setFilesEnabled(e.target.checked)} />
          Install “Files” plugin
        </label>
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: "var(--pl-color-fg)" }}>
          presentation:
          <select value={presentation} onChange={(e) => setPresentation(e.target.value as Presentation)}>
            <option value="overlay">overlay</option>
            <option value="inline">inline</option>
            <option value="fullscreen">fullscreen</option>
          </select>
        </label>
        <Button onClick={() => setOpen(true)}>Open (⌘K)</Button>
      </div>
      <div style={{ fontSize: 12, color: "var(--pl-color-fg-muted)", lineHeight: 1.6 }}>
        Toggle the plugin and watch the palette gain a command, a live search provider (type a filename like <code>shell</code>),
        and a sandboxed iframe view (run “Open file browser”). Source chips show provenance. Switch presentation to see the same
        component as an in-app embed (<code>inline</code>) or a frameless desktop window (<code>fullscreen</code>).
      </div>

      {presentation === "inline" ? (
        <div style={{ width: 600, border: "1px solid var(--pl-color-border)", borderRadius: 8, overflow: "hidden" }}>{palette}</div>
      ) : (
        palette
      )}
    </div>
  );
}

export const PluginRegistry: Story = { render: () => <PluginDemo /> };

// ── Story 3: the desktop launcher presentation ─────────────────────────────────
// `align="center"` + `scrim={false}` = a vertically-centered, backdrop-less palette —
// the shape a frameless desktop launcher window wants, and previously only reachable by
// re-declaring `.pl-cmdk-overlay` / `.pl-cmdk__panel` with `!important`. Both are now
// first-class props (no host CSS override needed). The two CSS hooks
// `--pl-cmdk-list-max-height` / `--pl-cmdk-list-min-height` cap + floor the result list
// so the window doesn't jump as matches change — set here via the panel `className` (the
// vars cascade down to the portaled list, so no `!important` and no rule override).
const LAUNCHER_STYLE = `.cmdk-launcher { --pl-cmdk-list-max-height: 260px; --pl-cmdk-list-min-height: 96px; }`;

function LauncherDemo() {
  const [open, setOpen] = useState(true);
  const [lastAction, setLastAction] = useState("");

  usePaletteHotkey(() => setOpen((o) => !o));

  const registry = useMemo<PaletteRegistry>(
    () =>
      createPaletteRegistry({
        commands: [
          { id: "new-doc", label: "New document", shortcut: ["⌘", "N"], icon: <Note />, group: "Create", run: (ctx) => { setLastAction("New document"); ctx.close(); } },
          { id: "new-folder", label: "New folder", icon: <Folder />, group: "Create", run: (ctx) => { setLastAction("New folder"); ctx.close(); } },
          { id: "copy-link", label: "Copy share link", icon: <Copy />, group: "Create", run: (ctx) => { setLastAction("Copied link"); ctx.close(); } },
          { id: "open-recent-1", source: FILES, shortcut: ["⌘", "1"], label: "src/command-palette.tsx", hint: "recent", group: "Jump to", run: (ctx) => { setLastAction("Opened command-palette.tsx"); ctx.close(); } },
          { id: "open-recent-2", label: "docs/decisions/0026-console-views.md", hint: "recent", group: "Jump to", run: (ctx) => { setLastAction("Opened ADR 0026"); ctx.close(); } },
          { id: "open-recent-3", label: "packages/ui-css/styles/command-palette.css", hint: "recent", group: "Jump to", run: (ctx) => { setLastAction("Opened command-palette.css"); ctx.close(); } },
          { id: "settings", label: "Open settings", shortcut: "⌘,", group: "App", run: (ctx) => { setLastAction("Opened settings"); ctx.close(); } },
          { id: "theme", label: "Toggle theme", group: "App", run: (ctx) => { setLastAction("Toggled theme"); ctx.close(); } },
          { id: "reload", label: "Reload launcher", group: "App", run: (ctx) => { setLastAction("Reloaded"); ctx.close(); } },
          { id: "quit", label: "Quit", shortcut: ["⌘", "Q"], group: "App", run: (ctx) => { setLastAction("Quit"); ctx.close(); } },
        ],
      }),
    [],
  );

  useEffect(() => registry.registerViews([commandsView({
    registry,
    filter: (cmd, q) => q.trim() ? matchCommand(cmd, q) : cmd.hint === "recent",
    rank: (cmds, q) => [...cmds].sort((a, b) =>
      Number(b.label.toLowerCase().startsWith(q.toLowerCase())) - Number(a.label.toLowerCase().startsWith(q.toLowerCase()))),
  })]), [registry]);

  return (
    <div style={{ minHeight: 560, display: "grid", placeItems: "center", gap: 16, background: "var(--pl-color-bg)" }}>
      <style>{LAUNCHER_STYLE}</style>
      <div style={{ textAlign: "center", display: "grid", gap: 12 }}>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Open launcher
        </Button>
        <div style={{ fontSize: 13, color: "var(--pl-color-fg-muted)", maxWidth: 420, lineHeight: 1.6 }}>
          <code>align="center"</code> + <code>scrim={"{false}"}</code> — centered, no backdrop. The list is capped at
          260px and floored at 96px via the CSS hooks, so the panel height is steady as you filter. Empty search shows recents; typing searches every command, with prefix matches first.
        </div>
        {lastAction && <div style={{ fontSize: 12, color: "var(--pl-color-accent)" }}>{lastAction}</div>}
      </div>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        registry={registry}
        align="center"
        scrim={false}
        className="cmdk-launcher"
      />
    </div>
  );
}

export const Launcher: Story = { render: () => <LauncherDemo /> };
