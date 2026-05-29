import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  // Storybook 9+ folds the former addon-essentials (controls, actions,
  // viewport, backgrounds, docs, toolbars) into core — no addon needed.
  addons: [],
  framework: { name: "@storybook/react-vite", options: {} },
  // Vite 6 rejects any Host header that isn't localhost/IP. The dev box (ava)
  // is reachable over the tailnet at ava.taild25506.ts.net, so allow the
  // MagicDNS domain + the bare hostname. Leading dot matches subdomains.
  viteFinal: async (cfg) => {
    cfg.server = {
      ...cfg.server,
      host: true,
      allowedHosts: [".ts.net", "ava"],
    };
    return cfg;
  },
};

export default config;
