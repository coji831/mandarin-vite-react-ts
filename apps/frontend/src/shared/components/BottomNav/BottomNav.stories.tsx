/**
 * BottomNav stories — the phone tab bar. The bar is `display: none` above
 * 767px, so every story renders in a phone viewport.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { TABS } from "shared/constants";
import { withRouter } from "../../../../.storybook/decorators";
import { BottomNav } from "./BottomNav";

const meta: Meta<typeof BottomNav> = {
  title: "Shared/BottomNav",
  component: BottomNav,
  tags: ["autodocs"],
  decorators: [withRouter(["/"])],
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "mobile1", isRotated: false } },
  args: { tabs: TABS, currentTab: null },
};

export default meta;
type Story = StoryObj<typeof BottomNav>;

/** A page no tab owns (library, settings, not found): nothing is current. */
export const Default: Story = {};

export const Current: Story = {
  args: { currentTab: "read" },
};

/** The longest label current, in the narrowest phone frame: nothing truncates. */
export const Edge: Story = {
  args: { currentTab: "progress" },
};

export const FocusVisible: Story = {
  args: { currentTab: "today" },
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    await expect(within(canvasElement).getByRole("link", { name: "Today" })).toHaveFocus();
  },
};
