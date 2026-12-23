---
"@protolabsai/ui": patch
---

pluginView: the bearer token is no longer posted to an iframe at targetOrigin `"*"`. A view rendered from `srcDoc`, or whose `url` can't be resolved to an origin (empty or unparseable), now receives `protoagent:init` and `protoagent:theme` with `type` and `theme` only. `protoagent:init` to a resolved origin still carries the token to that exact origin. `protoagent:theme` (the live re-theme) never carries the token, since no receiver reads it there; plugin-kit keeps the token from `init`.
