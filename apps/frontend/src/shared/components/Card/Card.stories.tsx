/**
 * Card stories — the navigation tile: resting, and the locked form (lessons
 * behind a prerequisite). `href` makes it a link; without it, `onClick` makes
 * it a button.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@coji831/spine-react";

const meta: Meta<typeof Card> = {
  title: "Shared/Card",
  component: Card,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: { isLocked: { control: "boolean" }, onClick: { action: "clicked" } },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Card>;

export const Default: Story = {
  args: {
    title: "Radicals",
    subtitle: "214 components",
    supportingText: "Learn the building blocks of every character",
    badge: "New",
  },
};

export const Edge: Story = {
  name: "Edge — locked",
  args: {
    title: "Grammar",
    subtitle: "Unlocks at HSK 2",
    supportingText: "Sentence patterns and measure words",
    isLocked: true,
  },
};
