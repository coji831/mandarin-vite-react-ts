/**
 * Tabs stories — the two variants, and the edge where a tab is disabled because
 * its prerequisite is unmet (the reason is shown, not just the state).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tabs, type TabConfig } from "@coji831/spine-react";

const TABS: TabConfig[] = [
  { id: "learn", label: "Learn" },
  { id: "practice", label: "Practice" },
  { id: "review", label: "Review" },
];

const meta: Meta<typeof Tabs> = {
  title: "Shared/Tabs",
  component: Tabs,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: {
    variant: { control: "select", options: ["default", "underline"] },
    align: { control: "select", options: ["start", "center", "end"] },
  },
};

export default meta;
type Story = StoryObj<typeof Tabs>;

export const Default: Story = {
  args: { tabs: TABS, defaultActiveTab: "learn", "aria-label": "Lesson sections" },
};

export const Underline: Story = {
  args: {
    tabs: TABS,
    defaultActiveTab: "practice",
    variant: "underline",
    "aria-label": "Lesson sections",
  },
};

export const Edge: Story = {
  name: "Edge — locked tab",
  args: {
    tabs: TABS,
    defaultActiveTab: "learn",
    disabledTabs: ["review"],
    disabledHint: "Review unlocks after 20 prompts",
    "aria-label": "Lesson sections",
  },
};
