import type { Meta, StoryObj } from "@storybook/react";
import { Empty, Button, Card, Eyebrow } from "./primitives";

const meta: Meta<typeof Empty> = { title: "Components/Primitives/Empty" };
export default meta;
type Story = StoryObj<typeof Empty>;

const Inbox = () => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 12h-6l-2 3h-4l-2-3H2" />
    <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
  </svg>
);

/** Slotted: icon + title + description + action — the standard scaffold. */
export const Slotted: Story = {
  render: () => (
    <div style={{ maxWidth: 420, border: "1px solid var(--pl-color-border)", borderRadius: 8 }}>
      <Empty
        icon={<Inbox />}
        title="No agents yet"
        description="Discover protoAgents on your network to add them as delegates."
        action={<Button>Discover</Button>}
      />
    </div>
  ),
};

/** Bare form still works unchanged (back-compat). */
export const Bare: Story = {
  render: () => <Empty>no open contracts</Empty>,
};

/** Start-aligned (`align="start"`): an in-list empty state that sits in the flow
 *  where rows would be, left-aligned under the list heading — for narrow list
 *  columns such as a Work view's Watches list. */
export const StartAligned: Story = {
  render: () => (
    <Card style={{ maxWidth: "calc(var(--pl-space-12) * 6)" }}>
      <Eyebrow>Watches</Eyebrow>
      <Empty
        align="start"
        title="No watches"
        description="The agent sets one when it needs to wait for something."
      />
    </Card>
  ),
};
