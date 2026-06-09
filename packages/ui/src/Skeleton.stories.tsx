import type { Meta, StoryObj } from "@storybook/react";
import { Skeleton, SkeletonGroup } from "./data";

const meta: Meta = { title: "Components/Data/Skeleton" };
export default meta;
type Story = StoryObj;

export const Bars: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 12, maxWidth: 360 }}>
      <Skeleton />
      <Skeleton width={200} />
      <Skeleton width={120} height={28} />
    </div>
  ),
};

export const TextLines: Story = {
  render: () => (
    <div style={{ maxWidth: 360 }}>
      <Skeleton lines={4} />
    </div>
  ),
};

export const PanelSkeleton: Story = {
  render: () => (
    <SkeletonGroup style={{ maxWidth: 420, padding: 16, border: "1px solid var(--pl-color-border)", borderRadius: 4 }}>
      <Skeleton width={140} height={16} />
      <Skeleton lines={3} />
      <div style={{ display: "flex", gap: 8 }}>
        <Skeleton width={80} height={28} />
        <Skeleton width={80} height={28} />
      </div>
    </SkeletonGroup>
  ),
};
