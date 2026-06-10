---
"@protolabsai/ui": minor
---

**plugin-kit**: `apiFetch` is slug-aware — fleet-proxy-safe by default (#208).

- A view under the protoAgent fleet proxy (ADR 0042) lives at `/agents/<slug>/plugins/<id>/...`; a root-absolute `apiFetch("/api/plugins/<id>/x")` used to escape the proxy and silently hit the **host** agent. `apiFetch` now derives the slug-aware base from the page's own pathname (the prefix before `/plugins/`) and prepends it, so the same call reaches the right agent in the host window and under the proxy.
- New export **`apiUrl(path)`** (also on the `window.protoPluginView` global) for asset URLs and anything else that needs the base. Full URLs, relative paths, and already-prefixed paths pass through untouched — existing manual-base callers don't double-prefix.
