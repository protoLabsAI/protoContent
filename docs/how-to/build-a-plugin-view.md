# Build an on-brand plugin console view

A protoAgent plugin's console view is a **self-contained, no-build HTML page** your
plugin serves (e.g. from FastAPI), rendered as an **iframe** in the console. This
recipe makes that page inherit the operator's live theme and use the official
design-system components — instead of hand-rolling chrome and hardcoding colors.

> **Why this exists.** Early plugins copied a handshake stub that mapped only
> `bg`/`accent` onto private vars (and `accent` isn't even a key the console sends),
> then reinvented buttons/badges/stats/tables in bespoke CSS with the brand purple
> baked in as a literal. Result: pages that barely track the console theme and drift
> off-brand. The kit below is the canonical replacement. See the audit in protoContent
> issue #176.
>
> **The contract (source of truth — don't guess):** protoAgent
> [`docs/guides/plugin-views.md`](https://github.com/protoLabsAI/protoAgent/blob/main/docs/guides/plugin-views.md),
> [ADR 0026](https://github.com/protoLabsAI/protoAgent/blob/main/docs/adr/0026-plugin-contributed-console-surfaces.md)
> (surfaces) + ADR 0038 (theming bridge) + ADR 0045 (chat slot), and the copy-me
> reference `examples/plugins/chat_example`. The console sends a **curated** theme —
> `{ bg, bgPanel, fg, fgMuted, brand, border }` (read from its own vars), **not** the
> full `--pl-*` set — via `protoagent:init` on load and `protoagent:theme` on a live
> theme switch. The kit bridges those six keys onto the `--pl-*` tokens the components
> read, so you don't have to.

## The two pieces

The design system ships a no-build bundle from `@protolabsai/ui`:

| Piece | What it is |
|---|---|
| `@protolabsai/ui/plugin-kit.css` | One flattened stylesheet: the `--pl-*` token defaults + every `.pl-*` component class. No `@import`, no deps. |
| `@protolabsai/ui/plugin-kit.js` | The console handshake: **bridges the console's curated `{ bg, bgPanel, fg, fgMuted, brand, border }` onto the `--pl-*` tokens the components read** (on `protoagent:init` and live `protoagent:theme`), and captures the bearer token. |

## 1. Link the CSS

Vendor the file into your package (recommended for a drop-in plugin — one file, no
network dependency) or `<link>` it from a CDN that serves the published package:

```html
<link rel="stylesheet" href="/static/plugin-kit.css">
<!-- or, from a CDN: https://cdn.jsdelivr.net/npm/@protolabsai/ui/dist/plugin-kit.css -->
```

Now `:root` carries the DS tokens and the `.pl-*` classes are available.

## 2. Apply the handshake

The console `postMessage`s `{ type: "protoagent:init", token, theme }` to your iframe.
**Do not** re-implement this — use the kit. Module form:

```html
<script type="module">
  import { initPluginView, apiFetch } from "/static/plugin-kit.js";
  initPluginView(() => {
    // optional: re-run anything that should react to a live theme switch
  });
  // authenticated, same-origin calls get the bearer token automatically — and the
  // slug-aware base: under the fleet proxy (/agents/<slug>/plugins/<id>/...) the
  // path is prefixed so it reaches the proxied agent, not the host. Never derive
  // the base by hand; `apiUrl(path)` exposes the same resolution for asset URLs.
  // const res = await apiFetch("/api/whatever");
</script>
```

No-build pages that inline everything can paste this equivalent snippet instead of
loading the module — it is the **entire** correct handshake:

```html
<script>
  // Bridge the console's curated theme keys onto the --pl-* tokens the kit's CSS reads.
  const MAP = {
    bg: ["--pl-color-bg"], bgPanel: ["--pl-color-bg-raised", "--pl-color-bg-subtle"],
    fg: ["--pl-color-fg"], fgMuted: ["--pl-color-fg-muted"],
    brand: ["--pl-color-accent"], border: ["--pl-color-border"],
  };
  let TOKEN = null;
  function applyTheme(theme) {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(theme || {}))
      if (typeof v === "string" && /^[#a-zA-Z0-9 .,%()+\-/*'"_]{1,256}$/.test(v) &&
          !/(url|image|image-set|cross-fade|element|src|expression|paint)\s*\(/i.test(v))
        ((Object.hasOwn(MAP, k) && MAP[k]) || (/^--pl-[a-z0-9-]+$/.test(k) ? [k] : [])).forEach((t) => root.style.setProperty(t, v));
  }
  // Console origins the protoAgent server allows (CONSOLE_ORIGIN_REGEX): the desktop
  // app (tauri://localhost, http://tauri.localhost on Windows) and local dev consoles.
  const CONSOLE_ORIGIN = /^(tauri:\/\/localhost|http:\/\/tauri\.localhost|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
  addEventListener("message", (e) => {
    // Only the console — our parent frame — speaks this protocol. It is same-origin in
    // a browser, but in the desktop app it is tauri://localhost framing a 127.0.0.1 page.
    if (e.source !== window.parent) return;
    // An opaque ("null") origin is never trusted — not even when our own origin is
    // also "null" (sandboxed iframe, file://), where "null" === "null" would pass.
    if (typeof e.origin !== "string" || !e.origin || e.origin === "null") return;
    if (e.origin !== location.origin && !CONSOLE_ORIGIN.test(e.origin)) return;
    const d = e.data || {};
    if (d.type === "protoagent:init") { if (d.token) TOKEN = d.token; applyTheme(d.theme); }
    else if (d.type === "protoagent:theme") applyTheme(d.theme); // live re-theme
  });
</script>
```

The load-bearing part is the `MAP` bridge: the console sends `{ bg, bgPanel, fg,
fgMuted, brand, border }` (its own curated tokens), and you translate them onto the
`--pl-*` variables the components read — **`brand → --pl-color-accent`** is what colors
the buttons/links/focus rings on-brand. Handle `protoagent:theme` too, or your page
won't follow a live theme switch. (The console posts `init` after load on its own —
no `ready` ping needed.)

## 3. Use tokens + components, not literals

- **Color:** never hardcode hex/rgb. Use `var(--pl-color-*)` — `--pl-color-bg`,
  `--pl-color-bg-raised`, `--pl-color-fg`, `--pl-color-fg-muted`, `--pl-color-border`,
  `--pl-color-brand-lavender` (the brand purple — never `#a78bfa`/`#9b87f2` literals),
  `--pl-color-status-{success,warning,error,info}`.
- **Spacing / radius / type / motion:** `var(--pl-space-*)`, `var(--pl-radius)`,
  `var(--pl-font-*)`, `var(--pl-motion-*)` — not raw `px`/`ms`.
- **Components:** reach for the shipped class instead of reinventing it:

  | Need | DS class |
  |---|---|
  | button (ghost/danger/size/icon-only) | `.pl-button` |
  | badge / status pill | `.pl-badge` |
  | live status indicator | `.pl-status-dot` |
  | metric / KPI | `.pl-stat`, `.pl-stats` |
  | panel title + actions | `.pl-panel-header` |
  | table | `.pl-table` |
  | tab / mode switch | `.pl-tabs` |
  | inline alert / note | `.pl-callout` |
  | loading | `.pl-spinner` |
  | empty state | `.pl-empty` |
  | keyboard hint | `.pl-kbd` |

  The full set lives in `plugin-kit.css` (125 component classes) and the Storybook.

## What stays bespoke

Domain canvases — a game viewport (doom-plugin), a third-party embedded app
(agent-browser-plugin's vercel viewport), a rendered chart's data colors — are not
DS chrome and stay as they are. Theme the **frame** around them, not the content.

## Checklist

- [ ] `plugin-kit.css` linked (vendored or CDN)
- [ ] handshake bridges the console's curated theme onto `--pl-*` (kit or the snippet above) **and** handles `protoagent:theme`
- [ ] zero hardcoded colors; all `var(--pl-*)`
- [ ] chrome uses `.pl-*` classes, not hand-rolled CSS
- [ ] bearer token used for same-origin API calls (`apiFetch` — also keeps requests fleet-proxy-safe; root-absolute paths by hand are how you silently hit the wrong agent)
