import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App";
import { IS_PLUGIN, markPluginTokenReady } from "./lib";
import "./index.css";

// Plugin-view mode: load the DS plugin-kit stylesheet (the --pl-* token defaults
// the console theme bridges onto) and start the handshake — initPluginView maps
// the console's curated theme onto :root and captures the bearer that apiFetch
// uses. Gated on IS_PLUGIN so the standalone bundle tree-shakes it out and keeps
// the @protolabsai/design + ui base tokens untouched.
//
// The onInit callback is the critical wiring: the bearer arrives asynchronously
// (the console replies to our `protoagent:ready` with `protoagent:init`), so we
// release lib.ts's token gate the moment it lands. Without it, a board/inbox
// load fired on mount races ahead of the token and 401s into an empty view.
if (IS_PLUGIN) {
  void import("@protolabsai/ui/plugin-kit.css");
  void import("@protolabsai/ui/plugin-kit.js").then((kit) =>
    kit.initPluginView((e) => {
      if (e.token) markPluginTokenReady();
    }),
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
