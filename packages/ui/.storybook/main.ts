import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  // Storybook 9+ folds the former addon-essentials (controls, actions,
  // viewport, backgrounds, docs, toolbars) into core — no addon needed.
  addons: [],
  framework: { name: "@storybook/react-vite", options: {} },
};

export default config;
