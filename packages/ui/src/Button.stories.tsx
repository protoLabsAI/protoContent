import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./primitives";

const meta: Meta<typeof Button> = {
  title: "Components/Primitives/Button",
  component: Button,
  args: { children: "Breakdowns" },
  argTypes: { variant: { control: "inline-radio", options: ["default", "primary", "ghost", "danger"] } },
};
export default meta;
type Story = StoryObj<typeof Button>;

export const Default: Story = {};
export const Primary: Story = { args: { variant: "primary", children: "Get started" } };
export const Disabled: Story = { args: { disabled: true, children: "Disabled" } };

const Sq = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M8 3v10M3 8h10" strokeLinecap="round" />
  </svg>
);

export const Variants: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <Button>default</Button>
      <Button variant="primary">primary</Button>
      <Button variant="ghost">ghost</Button>
      <Button variant="danger">danger</Button>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <Button size="sm">small</Button>
      <Button>medium</Button>
      <Button size="sm" variant="primary">
        small primary
      </Button>
    </div>
  ),
};

export const IconOnly: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <Button icon aria-label="Add">
        <Sq />
      </Button>
      <Button icon variant="ghost" aria-label="Add">
        <Sq />
      </Button>
      <Button icon size="sm" aria-label="Add">
        <Sq />
      </Button>
    </div>
  ),
};
