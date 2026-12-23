---
"@protolabsai/ui": patch
---

plugin-kit: accept `protoagent:init`, `protoagent:theme`, `protoagent:event` and `protoagent:state` messages only from the host frame (`window.parent`). Messages from any other window are now ignored, so another frame can no longer set the bearer token or theme, inject bus events, or answer a pending getState/setState request.
