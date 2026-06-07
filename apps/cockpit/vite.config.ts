import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Where the dev server proxies /api → Payload. Same-origin to the browser, so
// no CORS config is needed on Payload for local dev. Defaults to a local
// Payload; point at prod with COCKPIT_API_TARGET=https://protolabs.studio.
const API_TARGET = process.env.COCKPIT_API_TARGET ?? "http://localhost:3000";

// Content Cockpit — the operator PWA front of the agent-native pipeline.
export default defineConfig({
  plugins: [
    react(),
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
});
