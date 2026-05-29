import type { Preview } from "@storybook/react";

// The design tokens + base layer, then the component styles. Importing the
// design CSS sets the dark ground on <body>, so the canvas matches production.
import "@protolabsai/design/css";
import "../src/styles.css";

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
