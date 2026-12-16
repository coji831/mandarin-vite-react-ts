/**
 * Empty stories — the three shapes the app uses: bare text, a decorative
 * glyph, and a glyph with one action. The folder keeps the old `EmptyState`
 * name; the exported component is spine's `Empty`.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Empty } from "@coji831/spine-react";
import { Button, Icon } from "shared/components";

const meta: Meta<typeof Empty> = {
  title: "Shared/EmptyState",
  component: Empty,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<typeof Empty>;

export const Default: Story = {
  args: { title: "No reviews due", description: "Everything is scheduled. Come back tomorrow." },
};

export const WithIcon: Story = {
  name: "With icon",
  args: {
    title: "No lessons yet",
    description: "Pick a level to start learning.",
    icon: <Icon name="book" />,
  },
};

export const WithAction: Story = {
  name: "With action",
  args: {
    title: "No reviews due",
    description: "Nothing is scheduled for today.",
    icon: <Icon name="book" />,
    action: (
      <Button variant="secondary" size="sm">
        Browse lessons
      </Button>
    ),
  },
};
