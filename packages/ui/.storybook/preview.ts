import type { Preview, Decorator } from "@storybook/react";

// The design tokens + base layer, then the component styles. Importing the
// design CSS sets the dark ground on <body>, so the canvas matches production.
import "@protolabsai/design/css";
import "../src/styles.css";

// Toolbar toggle → forces [data-theme] on :root so every story is viewable in
// both modes (light mode is OS-driven in prod; this is the explicit override).
export const globalTypes = {
  theme: {
    description: "Theme",
    defaultValue: "dark",
    toolbar: {
      title: "Theme",
      icon: "contrast",
      items: [
        { value: "dark", title: "Dark" },
        { value: "light", title: "Light" },
      ],
      dynamicTitle: true,
    },
  },
};

const withTheme: Decorator = (Story, ctx) => {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", String(ctx.globals.theme ?? "dark"));
  }
  return Story();
};
export const decorators = [withTheme];

const preview: Preview = {
  parameters: {
    layout: "padded",
    controls: { expanded: true, matchers: { color: /(background|color)$/i } },
    // The design CSS owns the ground; don't let the backgrounds addon fight it.
    backgrounds: { disable: true },
    // Land on the Introduction page first, then Foundations, then components.
    options: {
      storySort: { order: ["Introduction", "Foundations", "Components"] },
    },
  },
};

export default preview;
