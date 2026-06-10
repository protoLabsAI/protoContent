import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { EditableText } from "./forms";

const meta: Meta = { title: "Components/Forms/EditableText" };
export default meta;
type Story = StoryObj;

/** Uncontrolled: double-click (or focus + Enter) to edit; Enter commits, Esc cancels.
 *  The input is `font: inherit`, so it flips in place seamlessly. */
export const Inline: Story = {
  render: () => {
    function Demo() {
      const [name, setName] = useState("untitled-agent");
      return (
        <div style={{ fontSize: 16, fontWeight: 600, color: "var(--pl-color-fg)" }}>
          <EditableText value={name} onCommit={setName} aria-label="Agent name" />
          <p style={{ fontFamily: "var(--pl-font-mono)", fontSize: 12, color: "var(--pl-color-fg-muted)", fontWeight: 400 }}>
            value: {name} · double-click to rename
          </p>
        </div>
      );
    }
    return <Demo />;
  },
};

/** With inline validation — slugs only; commit is blocked while invalid (red border). */
export const Validated: Story = {
  render: () => {
    function Demo() {
      const [slug, setSlug] = useState("my-project");
      return (
        <div style={{ fontFamily: "var(--pl-font-mono)", fontSize: 14, color: "var(--pl-color-fg)" }}>
          <EditableText value={slug} onCommit={setSlug} validate={(v) => /^[a-z0-9-]+$/.test(v)} aria-label="Slug" />
        </div>
      );
    }
    return <Demo />;
  },
};
