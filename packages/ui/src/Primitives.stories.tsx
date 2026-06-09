import type { Meta, StoryObj } from "@storybook/react";
import { Callout, Divider, Kbd, TextLink } from "./primitives";

const meta: Meta = { title: "Components/Primitives/Atoms" };
export default meta;
type Story = StoryObj;

export const Callouts: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 16, maxWidth: 560 }}>
      <Callout title="note">The deps stage copied node_modules for the wrong packages. In-place install fixed it.</Callout>
      <Callout tone="success" title="shipped">Image build green after the sixth attempt. Deployed to the studio stack.</Callout>
      <Callout tone="warning" title="heads up">main is protected — every change lands via PR, admins included.</Callout>
      <Callout tone="error" title="rejected">Paid tiers, gated features, microtransactions. PWYW + donations only.</Callout>
      <Callout tone="info" title="context">Voice lives in JSON Schema and composes into the system prompt.</Callout>
    </div>
  ),
};

export const Rule: Story = {
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <p>Above the rule.</p>
      <Divider />
      <p>Below the rule.</p>
    </div>
  ),
};

export const KbdAndLink: Story = {
  render: () => (
    <p style={{ maxWidth: 560, lineHeight: 1.7 }}>
      Run <Kbd>pnpm seed</Kbd> to upsert the specs, then open the{" "}
      <TextLink href="#">admin</TextLink> — or read the{" "}
      <TextLink href="#" external>
        ADR
      </TextLink>{" "}
      for the rationale.
    </p>
  ),
};
