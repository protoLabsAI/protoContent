import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Where the dev server proxies /api → Payload. Same-origin to the browser, so
// no CORS config is needed on Payload for local dev. Defaults to a local
// Payload; point at prod with COCKPIT_API_TARGET=https://protolabs.studio.
const API_TARGET = process.env.COCKPIT_API_TARGET ?? "http://localhost:3000";

// Content Cockpit — the operator PWA front of the agent-native pipeline.
//
// Two build modes:
//  - default (standalone PWA): base "/", vite-plugin-pwa on.
//  - plugin (`--mode plugin` or VITE_PLUGIN=1): served as a protoAgent console
//    view by the content-plugin. base "/plugins/content/" so built asset URLs
//    resolve under the plugin route on ava, and the PWA/service-worker is
//    disabled (no SW inside the console iframe). VITE_PLUGIN is inlined into the
//    client so lib.ts routes calls through the plugin proxy + console bearer.
export default defineConfig(({ mode }) => {
  const isPlugin = mode === "plugin" || process.env.VITE_PLUGIN === "1";
  return {
    base: isPlugin ? "/plugins/content/" : "/",
    define: {
      "import.meta.env.VITE_PLUGIN": JSON.stringify(isPlugin ? "1" : ""),
    },
    plugins: [
      react(),
      ...(isPlugin
        ? []
        : [
            VitePWA({
              registerType: "autoUpdate",
              includeAssets: ["icon.svg"],
              manifest: {
                name: "Content Cockpit — protoLabs.studio",
                short_name: "Cockpit",
                description: "Drive the agent-native content pipeline.",
                display: "standalone",
                theme_color: "#0a0a0c",
                background_color: "#0a0a0c",
                icons: [
                  { src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" },
                ],
              },
            }),
          ]),
    ],
    server: {
      port: 5180,
      // Bind to all interfaces + allow any Host so the cockpit is reachable over
      // Tailscale MagicDNS by either the bare name ("ava") or the full name
      // ("ava.taild25506.ts.net"). Vite 6 blocks unknown Host headers otherwise;
      // it's a dev server on a private tailnet, so allow-all is fine here.
      host: true,
      allowedHosts: true,
      proxy: {
        "/api": {
          target: API_TARGET,
          changeOrigin: true,
          secure: true,
        },
      },
    },
  };
});
