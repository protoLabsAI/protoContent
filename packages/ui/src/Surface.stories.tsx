import type { Meta, StoryObj } from "@storybook/react";
import { Card, Eyebrow } from "./primitives";
import { Stat } from "./layout";

const meta: Meta = { title: "Components/Primitives/Surface" };
export default meta;
type Story = StoryObj;

export const CardWithStats: Story = {
  render: () => (
    <Card style={{ maxWidth: 420 }}>
      <Eyebrow>By the numbers</Eyebrow>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 12 }}>
        <Stat value="6,795" label="PRs merged" />
        <Stat value="82" label="repos · 26 open source" />
        <Stat value="14,000+" label="contributions, past year" />
        <Stat value="$8.56" label="avg agent cost / feature" />
      </div>
    </Card>
  ),
};
