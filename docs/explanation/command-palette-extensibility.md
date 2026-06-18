# Command palette — plugin extensibility contract

How the morphing command palette (`@protolabsai/ui/command-palette`) becomes
plugin-extensible in protoAgent, used both as the **in-app ⌘K** and a **frameless
desktop quick-command window**.

This documents a **seam across two repos**. The reusable, host-agnostic substrate is
built and shipped in the design system (this repo, `packages/ui`). The trusted glue
that knows about protoAgent plugins lives in protoAgent. The DS never imports plugin
code.

```
┌─ @protolabsai/ui/command-palette ─────────────┐   DS, host-agnostic (built, here)
│  CommandPalette · createPaletteRegistry        │   knows: command / provider / view
│  pluginView() (iframe + handshake sender)       │          / iframe-view / presentation
└───────────────▲────────────────────────────────┘
                │ feeds Command[] / providers / views
┌───────────────┴─ protoAgent adapter ──────────┐   protoAgent web app (to build)
│  reads enabled plugins' manifests              │   knows: manifests, trust, dispatch,
│  compiles commands:/views: → registry entries  │          bearer token, console theme
│  declarative action → run(ctx)                  │
└───────────────▲────────────────────────────────┘
                │ contributes (data only)
┌───────────────┴─ plugin manifest ─────────────┐   protoagent.plugin.yaml (new section)
│  commands: [ … ]   views: [ … ]                 │   declarative; no host edit; enabled:false
└─────────────────────────────────────────────────┘
```

## 1. The DS substrate (shipped in `@protolabsai/ui`)

Public surface the adapter builds against:

```ts
// The contribution bus. Core + each enabled plugin layer in; every register* returns
// an unregister() to call on plugin disable.
const registry = createPaletteRegistry({ commands?, providers?, views? });
registry.registerCommands(cmds, { source });   // () => void
registry.registerProvider(provider);           // () => void  (async live results)
registry.registerViews(views);                 // () => void

<CommandPalette
  open onOpenChange={…}
  registry={registry}
  presentation="overlay" | "inline" | "fullscreen"
/>
```

- **Command** — `{ id, label, hint?, icon?, keywords?, group?, source?, disabled?, run(ctx) }`.
  `run` is a function. The adapter compiles a plugin's *declarative* action into this
  `run`, so the DS executes only adapter code, never plugin code.
- **CommandProvider** — `{ id, source?, commands?, getCommands?(query, {signal}) }`.
  `getCommands` is the **live search** seam (a plugin's "search X"): called debounced
  + cancellable; return `Command[]` for the current query.
- **PaletteView** — a native React surface (`render(ctx)`). For sandboxed plugins use
  **`pluginView(config)`** → renders the plugin's page in an iframe and runs the
  **sender half** of the `protoagent:init` / `protoagent:theme` handshake (the DS
  already ships the receiver, `plugin-kit.js`). So a plugin page themes + authenticates
  inside the palette with zero new wiring.
- **PaletteSource** — `{ id, label?, icon? }` provenance; drives the source chip and
  per-source scoping (disable everything one plugin contributed at once).
- **presentation** — same component, three shells: `overlay` (in-app, scrim + card),
  `inline` (embedded in a panel/tab as a tool), `fullscreen` (fills a frameless
  desktop window).

## 2. The protoAgent adapter (to build in protoAgent)

A trusted React module in `apps/web`. Responsibilities:

1. **Own one `registry`** for the app. Register core app commands/views into it.
2. **Subscribe to the plugin registry** (enabled set). On a plugin **enable**, read its
   manifest `commands:` / `views:` and call `registry.register*`; keep the returned
   unregister fns. On **disable**, call them. This mirrors the existing live
   enable/disable (#822) — install ≠ enable ≠ trust; nothing appears in the palette
   until the operator enables the plugin.
3. **Compile a declarative action → `run(ctx)`** (see §4). The adapter is the only place
   an action turns into behavior (a tool call, an emit, navigation).
4. **Build plugin views** via `pluginView({ id, url, theme, token, source })`, passing
   the **same curated 6-key theme** the console posts today (ADR 0038) and the operator
   **bearer**. `url` is the plugin's slug-aware page (`/plugins/<id>/…`); the iframe and
   its in-page `apiFetch` stay fleet-proxy-safe exactly as console views do.
5. **Scope by `source`** for "disable this plugin's palette entries" and for the source
   chip.

Sketch:

```tsx
function usePluginPaletteBridge(registry: PaletteRegistry) {
  const plugins = useEnabledPlugins();        // existing protoAgent hook
  const theme = useConsoleTheme();             // the curated 6-key theme (ADR 0038)
  const token = useOperatorBearer();
  useEffect(() => {
    const offs = plugins.flatMap((p) => {
      const source = { id: `plugin:${p.id}`, label: p.name };
      const cmds = (p.manifest.commands ?? []).map((c) => compileCommand(c, p, source));
      const views = (p.manifest.views ?? [])
        .filter((v) => v.surfaces?.includes("palette"))
        .map((v) => pluginView({ id: `plugin:${p.id}:${v.id}`, title: v.title, url: pageUrl(p, v), theme, token, source }));
      return [registry.registerCommands(cmds, { source }), registry.registerViews(views)];
    });
    return () => offs.forEach((off) => off());
  }, [plugins, theme, token, registry]);
}
```

## 3. Manifest: a new `commands:` contribution type

There is **no `commands:` section in `protoagent.plugin.yaml` today** — this is the new
piece, and wants a protoAgent ADR + a `plugin-devkit` `building-plugins` update.
Declarative data only (the manifest is never imported):

```yaml
# protoagent.plugin.yaml
commands:
  - id: search-files            # namespaced to plugin:<id>:<command-id> by the adapter
    title: Search files
    hint: by name
    keywords: [file, open, find]
    group: Files
    when: workspace.open         # optional context predicate (see §5)
    action:                      # declarative — compiled to run(ctx) by the adapter
      type: open_view
      view: browser              # a views[].id with surfaces:[palette]
  - id: reindex
    title: Reindex workspace
    action:
      type: tool                 # POST /api/plugins/<id>/reindex (bearer-authed)
      tool: reindex
  - id: provider:files          # a live-search provider (results, not a fixed command)
    title: Files
    provider:
      tool: search               # adapter calls this tool with the query; maps results
      result_action: { type: open_view, view: browser }

views:                           # reuse the existing views: section; opt a view into the palette
  - id: browser
    path: /plugins/files/browser
    title: Files
    surfaces: [console, palette] # NEW: palette is a valid surface alongside console
```

## 4. Declarative action types (adapter-dispatched)

The adapter maps `action.type` → a `run(ctx)`:

| `type`       | Meaning | Compiles to |
|--------------|---------|-------------|
| `open_view`  | Morph the palette into a plugin/native view | `ctx.enter("plugin:<id>:<view>", props)` |
| `tool`       | Invoke a plugin tool / API route | `apiFetch("/api/plugins/<id>/<tool>", …)` then toast/close |
| `emit`       | Publish on the event bus | `emit(topic, payload)` (ADR 0039) |
| `navigate`   | Route a surface in the app | host router push; `ctx.close()` |
| `command`    | Run another registered command | look up + `run` |

`provider:` entries compile to a `CommandProvider.getCommands` that calls the named
plugin tool with the live query and maps rows to `Command`s whose `run` dispatches
`result_action`. Untrusted/heavy work stays behind the plugin's API/MCP boundary — the
palette only ever sees data + a declarative action.

## 5. Context predicates (`when`) — optional, phase 2

VS Code-style `when` gates a command to app state (`workspace.open`, `agent.running`).
The adapter evaluates against a context object and filters before registering (or via a
provider that re-runs on context change). Ship without it; add when a real need appears.

## 6. Desktop vs in-app

Same `CommandPalette`, different shell — the only host-specific bits are the trigger and
the presentation:

- **In-app**: `presentation="overlay"`, ⌘K via `usePaletteHotkey`, mounted over the
  AppShell. Context = current app state.
- **Desktop**: a dedicated **frameless, always-on-top Tauri window** summoned by a
  **global OS shortcut**, rendering `presentation="fullscreen"`. Closing = hide the
  window (`onOpenChange(false)` → Tauri hide). It talks to the running app over the
  existing local API (same bearer). A reduced global command set + deep-links into the
  main window is reasonable; the palette component is unchanged.

## 7. Trust & safety (inherits the plugin model)

- **install ≠ enable ≠ trust.** Palette entries appear only for **enabled** plugins; the
  adapter registers on enable, unregisters on disable.
- **Plugin code never enters the host bundle.** Commands are declarative; views are
  sandboxed iframes (`sandbox="allow-scripts allow-same-origin …"`, the same boundary as
  console views — model-generated HTML inside a view nests under
  `allow-scripts` *without* `allow-same-origin`).
- **No cross-plugin reach.** Inter-plugin coordination is the event bus only.
- **Bearer + slug-aware** exactly as today (`apiFetch`); a plugin command's `tool` action
  posts to the gated `/api/plugins/<id>/…`.

## 8. Decisions worth an ADR before building the adapter

1. Manifest `commands:` schema + the `surfaces:[palette]` opt-in on `views:` (§3) — the
   load-bearing new contract.
2. The declarative **action** set (§4) — start minimal (`open_view`, `tool`, `emit`),
   widen on demand.
3. `provider:` (live search via a plugin tool) — confirm the tool-call shape + result
   mapping, and a per-query timeout/cancel budget.
4. Desktop global-shortcut + window lifecycle (§6) — Tauri specifics.

The DS substrate (§1) is built and demonstrated in Storybook (`Components / Command
Palette → Plugin Registry`); everything in §§2–6 is protoAgent work that builds on it.
