# Content Cockpit

The operator PWA that drives the agent-native content pipeline. Design:
[`docs/explanation/content-cockpit.md`](../../docs/explanation/content-cockpit.md).

This is the first runnable slice (build plan phases 1–3): the app shell, the
left **workspace drawer** wired to the Payload `ideas` chain, and **gated stage
tabs** (Idea │ Outline │ Draft │ Cuts │ Publish) that mirror the pipeline's human
gates. Editing fields debounce-saves to Payload; the gate buttons PATCH a status
and the pipeline's `afterChange` agentHooks fill the next stage.

## Run

```bash
pnpm --filter @protolabsai/cockpit dev      # http://localhost:5180
pnpm --filter @protolabsai/cockpit build    # PWA build → dist/
```

It's **local-first**: in the Connect bar, set the Payload base URL and paste an
**operator API key** (held in `localStorage` on your machine). A server proxy is
the path to a shared/hosted deploy — see the design doc.

## What's here vs. coming

| Built | Coming (design phases 4–7) |
|---|---|
| Drawer + workspace sync, gated stage tabs | TipTap editor (port the notes view) |
| Plain-field editing + debounced save | richText editing (Lexical ↔ TipTap) |
| Gate buttons → status PATCH → agents fill | ⌘K ask-cindi overlay (port ask-ava) |
| `content_review` / `cut_review` verdict panels | selection action ("✦ make on-voice") |
| PWA manifest + service worker | offline drafts, install polish |

## Stack
React 19 · Vite 6 · Zustand · `vite-plugin-pwa` · `@protolabsai/design` tokens.
Mirrors protoMaker's UI stack; ports the `notes-view` editor + `chat-overlay`
ask-ava patterns next.
