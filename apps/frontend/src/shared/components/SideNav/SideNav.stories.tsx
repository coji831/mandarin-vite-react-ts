/**
 * SideNav stories — the five-tab rail (Epic 50 Story 50-2). The rail is
 * `display: none` at 767px and below, where BottomNav takes over.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TABS } from "shared/constants";
import { withRouter } from "../../../../.storybook/decorators";
import { SideNav } from "./SideNav";

const meta: Meta<typeof SideNav> = {
  title: "Shared/SideNav",
  component: SideNav,
  tags: ["autodocs"],
  decorators: [withRouter(["/"])],
  parameters: { layout: "fullscreen" },
  args: { tabs: TABS, currentTab: "today", onToggleCollapse: () => {} },
};

export default meta;
type Story = StoryObj<typeof SideNav>;

export const Default: Story = {
  name: "Expanded — Today current",
};

export const NoneCurrent: Story = {
  name: "Expanded — no tab current",
  args: { currentTab: null },
};

export const Edge: Story = {
  name: "Collapsed rail — current tab",
  args: { currentTab: "hsk", collapsed: true },
};
