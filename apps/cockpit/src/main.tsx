import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App";
import { IS_PLUGIN } from "./lib";
import "./index.css";

// Plugin-view mode: load the DS plugin-kit stylesheet (the --pl-* token defaults
// the console theme bridges onto) and start the handshake — initPluginView maps
// the console's curated theme onto :root and captures the bearer that apiFetch
// uses. Gated on IS_PLUGIN so the standalone bundle tree-shakes it out and keeps
// the @protolabsai/design + ui base tokens untouched.
if (IS_PLUGIN) {
  void import("@protolabsai/ui/plugin-kit.css");
  void import("@protolabsai/ui/plugin-kit.js").then((kit) => kit.initPluginView());
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
