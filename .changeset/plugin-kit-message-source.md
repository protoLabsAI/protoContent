---
"@protolabsai/ui": patch
---

plugin-kit: accept `protoagent:init`, `protoagent:theme`, `protoagent:event` and `protoagent:state` messages only from the host frame — `e.source === window.parent` **and** `e.origin === location.origin` (the console serves plugin views same-origin). Messages from any other window, or from a parent on a foreign or opaque origin, are ignored, so they can no longer set the bearer token or theme, inject bus events, or answer a pending getState/setState request. Theme values are also restricted to inert CSS values (no `url(…)`/`image-set(…)`/`src(…)`, no `;`, braces or escapes), and `--pl-*` passthrough keys must be plain custom-property names.
