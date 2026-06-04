import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Content Cockpit — the operator PWA front of the agent-native pipeline.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Content Cockpit — protoLabs.studio",
        short_name: "Cockpit",
        description: "Drive the agent-native content pipeline.",
        display: "standalone",
        theme_color: "#0a0a0c",
        background_color: "#0a0a0c",
        icons: [],
      },
    }),
  ],
  server: { port: 5180 },
});
