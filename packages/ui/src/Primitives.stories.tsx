import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Avatar, AvatarGroup, Banner, Button, Callout, Count, Divider, Kbd, Tag, TextLink } from "./primitives";

const meta: Meta = { title: "Components/Primitives/Atoms" };
export default meta;
type Story = StoryObj;

export const Avatars: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
      <Avatar name="Jon Reed" />
      <Avatar name="Cindi Vox" size={40} />
      <Avatar name="ORBIS" size={22} />
      <AvatarGroup>
        <Avatar name="Jon Reed" />
        <Avatar name="Cindi Vox" />
        <Avatar name="Beads" />
        <Avatar name="+3" />
      </AvatarGroup>
    </div>
  ),
};

export const Tags: Story = {
  render: () => {
    function Demo() {
      const [tags, setTags] = useState(["streaming", "a2a", "voice", "router"]);
      return (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <Tag>read-only</Tag>
          {tags.map((t) => (
            <Tag key={t} onRemove={() => setTags((ts) => ts.filter((x) => x !== t))}>
              {t}
            </Tag>
          ))}
        </div>
      );
    }
    return <Demo />;
  },
};

export const Counts: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
      {/* Default numeric — an unread / tab count. */}
      <Count>3</Count>
      {/* A frequency count — the same pill carrying a "×N" occurrence tally. */}
      <Count>×12</Count>
      {/* The rail variant — the position delta used on the vertical SurfaceRail. */}
      <Count variant="rail">9+</Count>
    </div>
  ),
};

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

export const Banners: Story = {
  render: () => {
    function Demo() {
      const [dismissed, setDismissed] = useState(false);
      return (
        <div style={{ display: "grid", gap: 16, maxWidth: 640 }}>
          {/* The motivating case: a stopped agent, recoverable in one click. */}
          <Banner
            tone="warning"
            title="agent stopped"
            action={
              <Button size="sm" variant="primary">
                Start
              </Button>
            }
          >
            Roxy isn’t running — start her to load this view.
          </Banner>
          <Banner tone="info" title="update ready" action={<Button size="sm">Reload</Button>}>
            A new desktop build (v0.87.0) is available.
          </Banner>
          <Banner tone="success" title="connected">Fleet supervisor is live; 2 members reachable.</Banner>
          <Banner tone="error" title="gateway down" action={<Button size="sm">Retry</Button>}>
            The model gateway returned 503 — recall degraded to keyword-only.
          </Banner>
          {!dismissed && (
            <Banner tone="neutral" onDismiss={() => setDismissed(true)}>
              A plain, dismissible banner — no tone, no title, just a message and a ✕.
            </Banner>
          )}
        </div>
      );
    }
    return <Demo />;
  },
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
