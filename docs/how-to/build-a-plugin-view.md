# Build an on-brand plugin console view

A protoAgent plugin's console view is a **self-contained, no-build HTML page** your
plugin serves (e.g. from FastAPI), rendered as an **iframe** in the console. This
recipe makes that page inherit the operator's live theme and use the official
design-system components — instead of hand-rolling chrome and hardcoding colors.

> **Why this exists.** Early plugins copied a broken handshake stub that mapped only
> `bg`/`accent` onto private vars and dropped every other token, then reinvented
> buttons/badges/stats/tables in bespoke CSS with the brand purple baked in as a
> literal. Result: pages that ignore the console theme and drift off-brand. The kit
> below is the canonical replacement. See the audit in protoContent issue #176.

## The two pieces

The design system ships a no-build bundle from `@protolabsai/ui`:

| Piece | What it is |
|---|---|
| `@protolabsai/ui/plugin-kit.css` | One flattened stylesheet: the `--pl-*` token defaults + every `.pl-*` component class. No `@import`, no deps. |
| `@protolabsai/ui/plugin-kit.js` | The ADR 0026 handshake: applies the console's **full** `--pl-*` theme bundle to `:root` and captures the bearer token. |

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
  // authenticated, same-origin calls get the bearer token automatically:
  // const res = await apiFetch("/api/whatever");
</script>
```

No-build pages that inline everything can paste this equivalent snippet instead of
loading the module — it is the **entire** correct handshake:

```html
<script>
  let TOKEN = null;
  addEventListener("message", (e) => {
    const d = e.data || {};
    if (d.type !== "protoagent:init") return;
    if (d.token) TOKEN = d.token;
    const root = document.documentElement;
    for (const [k, v] of Object.entries(d.theme || {}))
      if (k.startsWith("--pl-")) root.style.setProperty(k, v); // apply the WHOLE bundle
  });
  try { parent.postMessage({ type: "protoagent:ready" }, "*"); } catch (_) {}
</script>
```

The load-bearing line is `if (k.startsWith("--pl-")) root.style.setProperty(k, v)` —
apply **every** `--pl-*` token, not just `bg`/`accent`. That single change is what
makes the console theme actually reach your page.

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
- [ ] handshake applies the **whole** `--pl-*` bundle to `:root` (kit or the snippet above)
- [ ] zero hardcoded colors; all `var(--pl-*)`
- [ ] chrome uses `.pl-*` classes, not hand-rolled CSS
- [ ] bearer token used for same-origin API calls (`apiFetch`)
