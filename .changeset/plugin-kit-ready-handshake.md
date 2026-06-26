---
"@protolabsai/ui": patch
---

plugin-kit: `initPluginView` now posts `protoagent:ready` to the parent console on
startup. A plugin page registers its `message` listener asynchronously (it
dynamic-`import()`s the kit, then calls `initPluginView`), so the console's `protoagent:init`
(bearer + theme), which it sends on the iframe's `load` event, can land before the
listener exists and be dropped — leaving the view on the kit's default theme until a
manual theme switch. The console re-sends `protoagent:init` on this ready ping, closing
the race so views theme correctly on first paint. Best-effort and side-effect-free in a
top-level/detached context.
