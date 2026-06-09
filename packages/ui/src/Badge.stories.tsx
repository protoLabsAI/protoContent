import type { Meta, StoryObj } from "@storybook/react";
import { Badge, type Status } from "./primitives";

const meta: Meta<typeof Badge> = {
  title: "Components/Primitives/Badge",
  component: Badge,
  args: { children: "released" },
  argTypes: { status: { control: "inline-radio", options: ["neutral", "success", "warning", "error", "info"] } },
};
export default meta;
type Story = StoryObj<typeof Badge>;

export const Neutral: Story = {};
export const Success: Story = { args: { status: "success", children: "passed" } };

const ALL: Status[] = ["neutral", "success", "warning", "error", "info"];
export const AllStatuses: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {ALL.map((s) => (
        <Badge key={s} status={s}>
          {s}
        </Badge>
      ))}
    </div>
  ),
};
