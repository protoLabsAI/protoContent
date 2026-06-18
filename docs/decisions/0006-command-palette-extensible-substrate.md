# 0006 — Command palette as a plugin-extensible DS substrate

**Status:** Accepted (DS substrate, built) · Proposed (protoAgent adapter + manifest `commands:` — pending a protoAgent ADR)
**Date:** 2026-06-18
**Decider:** Josh
**Drafter:** agent, UI session
**Relates to:** [command-palette-extensibility.md](../explanation/command-palette-extensibility.md) (the full contract) · [plugin-view-theming bridge](../how-to/build-a-plugin-view.md) · protoAgent ADR 0001 (extensibility), 0026 (plugin console surfaces), 0038 (theming bridge), 0039 (event bus)

## Context

We need a command palette (⌘K) for protoAgent that serves two surfaces — the **in-app** palette and a **frameless desktop quick-command window** — and that **plugins can extend** with their own commands and views, the way they already contribute tools / console-views / surfaces.

The hard constraint comes from how protoAgent plugins actually work: a plugin is a `protoagent.plugin.yaml` manifest + a Python `register(registry)` running server-side, and its **views are sandboxed iframe pages it serves itself** (themed via the `protoagent:init` postMessage handshake). Trust model: **install ≠ enable ≠ trust**; **core is never edited to add a plugin**; inter-plugin coordination is the event bus only.

Consequence: **a plugin cannot hand the palette a React `render()` function** — its code is sandboxed and out-of-bundle. So palette contributions must be *declarative data* + *iframe-backed views*, not imported modules. This is the decision the palette's architecture turns on.

## Decision

Build the palette as a **host-agnostic, registry-driven substrate** in `@protolabsai/ui`, and put all protoAgent/trust/manifest logic in a thin **trusted adapter** in protoAgent. The DS never imports plugin code.

1. **Registry is the spine.** `createPaletteRegistry()` is a reactive bus; core and every enabled plugin contribute **commands**, **async providers**, and **views** into it, and the palette re-renders as contributions come and go. No static-props path — one model.
2. **Plugin commands are declarative; the adapter compiles them.** A plugin declares commands as manifest data with a declarative `action` (`open_view` / `tool` / `emit` / `navigate` / `command`). The trusted protoAgent adapter compiles each into the DS's `Command.run(ctx)`. The DS executes only adapter code — never plugin code.
3. **Plugin views are sandboxed iframes, not React.** `pluginView()` renders the plugin's served page in an iframe and runs the **sender** half of the existing `protoagent:init` / `protoagent:theme` handshake (the DS already ships the receiver, `plugin-kit.js`). A plugin page themes + authenticates inside the palette with no new wiring.
4. **Async providers give live plugin search.** `CommandProvider.getCommands(query, {signal})` is debounced + cancellable, so a plugin's "search X" returns results as you type without contributing fixed commands.
5. **One component, three shells.** A `presentation` prop (`overlay` | `inline` | `fullscreen`) serves the in-app overlay, an embedded in-app tool, and the frameless desktop window from the same component — only the host harness (trigger + window) differs.
6. **Source attribution + scoping.** Every command/view carries a `PaletteSource`, so the UI shows provenance and the host can disable everything one plugin contributed at once (it inherits the plugin's `enabled` gate).

The protoAgent side (an ADR + code in that repo) adds a **new manifest `commands:` contribution type** and a `surfaces: [palette]` opt-in on the existing `views:`. Full contract: [command-palette-extensibility.md](../explanation/command-palette-extensibility.md).

## Consequences

- **`@protolabsai/ui` now depends on `framer-motion`** (was animation-lib-free) — chosen over CSS-only for the layout-FLIP morph between views.
- **The protoAgent adapter is the trust boundary.** Declarative-action → `run()` and iframe mounting live there; the published DS stays clean and reusable (desktop app, in-app, or any consumer).
- **Plugins extend the palette with zero core edits** — register on enable, unregister on disable — consistent with the live enable/disable model.
- The new manifest `commands:` type needs a protoAgent ADR + a `plugin-devkit` `building-plugins` update before plugins can declare palette entries.

## Alternatives considered

- **Plugins pass React `render()` views** — rejected: plugins are sandboxed/out-of-bundle; this breaks the trust + isolation model.
- **Static `views`/`commands` props (no registry)** — rejected: can't support dynamic plugin enable/disable or live search.
- **CSS-only morph (no new dep)** — rejected: framer's layout FLIP gives a materially better morph; the dep cost is acceptable for a flagship interaction.
- **Put the iframe/handshake glue in the adapter, keep DS native-only** — rejected: the DS already owns the handshake (`plugin-kit.js`), so `pluginView()` belongs beside it as the reusable sender.

## Deferred to the protoAgent ADR (before building the adapter)

1. Manifest `commands:` schema + `surfaces:[palette]` opt-in (the load-bearing new contract).
2. The declarative **action** set — start minimal (`open_view`, `tool`, `emit`), widen on demand.
3. `provider:` (live search via a plugin tool) — call shape, result mapping, per-query timeout/cancel budget.
4. Desktop global-shortcut + frameless-window lifecycle (Tauri specifics).
