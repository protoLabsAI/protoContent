import type { Meta, StoryObj } from "@storybook/react";
import { Section } from "./layout";
import { Check, Checks, Deliverable, Deliverables, Heading, Step, Steps } from "./marketing";

const meta: Meta = { title: "Components/Marketing/Process" };
export default meta;
type Story = StoryObj;

export const NumberedSteps: Story = {
  render: () => (
    <Section style={{ maxWidth: 560 }}>
      <Heading>Engagement shape</Heading>
      <Steps>
        <Step n="01" title="Scope">
          One call. We map the system you have to the system that builds itself.
        </Step>
        <Step n="02" title="Build">
          Agents land PRs against a green CI gate. You watch the work merge.
        </Step>
        <Step n="03" title="Hand off">
          You keep the patterns. Fork, hack to fit, run it without us.
        </Step>
      </Steps>
    </Section>
  ),
};

export const Checklist: Story = {
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <Checks>
        <Check>
          <strong>PWYW + donations only.</strong> No paid tiers, no gated features.
        </Check>
        <Check>
          <strong>Open source.</strong> The code has no audience filter — anyone can fork it.
        </Check>
        <Check>
          <strong>Patterns over products.</strong> Study and steal, not subscribe.
        </Check>
      </Checks>
    </div>
  ),
};

export const DeliverableGrid: Story = {
  render: () => (
    <div style={{ maxWidth: 720 }}>
      <Deliverables>
        <Deliverable title="voice-as-code">
          A JSON-Schema voice spec that composes into the system prompt every agent reads.
        </Deliverable>
        <Deliverable title="content pipeline">
          Intake → draft → corpus capture, modeled as Payload collections.
        </Deliverable>
        <Deliverable title="design system">
          Tokens → CSS → Tailwind, generated from one source. No drift.
        </Deliverable>
        <Deliverable title="release flow">
          Tag push → LLM changelog → Discord + GitHub release. Hands-off.
        </Deliverable>
      </Deliverables>
    </div>
  ),
};
