---
"@protolabsai/ui": patch
---

plugin-kit: fix the handshake to match the real protoAgent console contract. The console (ADR 0038 theming bridge) posts a **curated** theme — `{ bg, bgPanel, fg, fgMuted, brand, border }` read from its own vars — not the full `--pl-*` set. The previous handshake applied only keys starting with `--pl-`, so against the real console it applied **nothing**. It now bridges the six curated keys onto the `--pl-*` tokens the components read (notably `brand → --pl-color-accent`) and handles the live `protoagent:theme` re-theme message. Verified against protoAgent `PluginView.tsx`, `docs/guides/plugin-views.md`, and `examples/plugins/chat_example`. Doc corrected to match.
