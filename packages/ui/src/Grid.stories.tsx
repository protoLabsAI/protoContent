import type { Meta, StoryObj } from "@storybook/react";
import { Grid } from "./layout";
import { Card } from "./primitives";

const meta: Meta<typeof Grid> = { title: "Components/Layout/Grid" };
export default meta;
type Story = StoryObj<typeof Grid>;

const cards = (n: number) =>
  Array.from({ length: n }, (_, i) => (
    <Card key={i} style={{ padding: 16, fontFamily: "var(--pl-font-mono)", fontSize: 13, color: "var(--pl-color-fg-muted)" }}>
      card {i + 1}
    </Card>
  ));

/** `min` — auto-fill: as many columns of ≥ the floor as fit. Resize the canvas. */
export const AutoFill: Story = {
  render: () => <Grid min="14rem" gap="md">{cards(8)}</Grid>,
};

/** `cols` — responsive count, cascading by breakpoint (1 → 2 at md → 3 at xl). */
export const ResponsiveCols: Story = {
  render: () => (
    <Grid cols={{ base: 1, md: 2, xl: 3 }} gap="md">
      {cards(6)}
    </Grid>
  ),
};

/** `cols` — a fixed count. */
export const FixedCols: Story = {
  render: () => (
    <Grid cols={4} gap="lg">
      {cards(8)}
    </Grid>
  ),
};
