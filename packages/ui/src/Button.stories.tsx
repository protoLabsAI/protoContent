import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./index";

const meta: Meta<typeof Button> = {
  title: "Components/Button",
  component: Button,
  args: { children: "Breakdowns" },
  argTypes: { variant: { control: "inline-radio", options: ["default", "primary"] } },
};
export default meta;
type Story = StoryObj<typeof Button>;

export const Default: Story = {};
export const Primary: Story = { args: { variant: "primary", children: "Get started" } };
export const Disabled: Story = { args: { disabled: true, children: "Disabled" } };
