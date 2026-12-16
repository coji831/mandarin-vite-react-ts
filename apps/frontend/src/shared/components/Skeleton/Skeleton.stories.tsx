/**
 * Skeleton stories — the four placeholder shapes, and a group standing in for a
 * list of cards. `hidden` makes the group decorative when a parent already
 * announces the wait.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Skeleton, type SkeletonProps } from "@coji831/spine-react";

const VARIANTS: NonNullable<SkeletonProps["variant"]>[] = ["line", "card", "circle", "custom"];

const meta: Meta<typeof Skeleton> = {
  title: "Shared/Skeleton",
  component: Skeleton,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: { variant: { control: "select", options: VARIANTS } },
};

export default meta;
type Story = StoryObj<typeof Skeleton>;

export const VariantCatalog: Story = {
  name: "Variant catalog",
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 360 }}>
      <Skeleton variant="line" />
      <Skeleton variant="line" width="60%" />
      <Skeleton variant="card" />
      <Skeleton variant="circle" width="48px" height="48px" />
      <Skeleton variant="custom" width="100%" height="72px" />
    </div>
  ),
};

export const Group: Story = {
  name: "Group — a list of cards",
  args: { variant: "card", count: 3 },
};
