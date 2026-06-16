import type { Meta, StoryObj } from "@storybook/react";
import { Row, Stats, Stat } from "./layout";

const meta: Meta<typeof Row> = { title: "Components/Layout/Row", component: Row };
export default meta;
type Story = StoryObj<typeof Row>;

/** Tools-style: label + mono name + description (links out). */
export const WithName: Story = {
  args: {
    label: "Orchestration",
    name: "protoWorkstacean",
    desc: "Event orchestrator and fleet switchboard. Routes work across the portfolio.",
    href: "https://github.com/protoLabsAI/protoWorkstacean",
    external: true,
  },
};

/** Experiments-style: label + description only. */
export const LabelAndDesc: Story = {
  args: {
    label: "rabbit-hole",
    desc: "Multi-source research agent. A topic + a budget; out comes a knowledge graph.",
  },
};

/** Work-style: widens to label | body | status. */
export const WithStatus: Story = {
  args: {
    label: "mythxengine-sdk",
    desc: "Deterministic multi-agent worlds in Rust. Genre-agnostic; games are packs.",
    status: "in progress",
  },
};

export const Stack: StoryObj = {
  render: () => (
    <div>
      <Row label="Orchestration" name="protoWorkstacean" desc="Event orchestrator and fleet switchboard." />
      <Row label="Execution" name="protoMaker" desc="The dark factory. Board → features → worktrees → PRs." />
      <Row label="Runtime" name="protoCLI" desc="An AI agent that lives in your terminal; ships @protolabsai/sdk." />
    </div>
  ),
};

export const StatsGrid: StoryObj = {
  render: () => (
    <Stats>
      <Stat value="6,795" label="PRs merged" />
      <Stat value="14,000+" label="contributions, past year" />
      <Stat value="82" label="repos · 26 open source" />
      <Stat value="$8.56" label="avg agent cost / feature" />
    </Stats>
  ),
};
