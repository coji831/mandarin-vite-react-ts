/**
 * QuickTestUndoNotice stories: offered, undone and failed.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { QuickTestUndoNotice } from "./QuickTestUndoNotice";

const meta: Meta<typeof QuickTestUndoNotice> = {
  title: "Features/QuickTest/QuickTestUndoNotice",
  component: QuickTestUndoNotice,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: { count: 7, status: "idle", onUndo: () => undefined },
};

export default meta;
type Story = StoryObj<typeof QuickTestUndoNotice>;

export const Offered: Story = {};
export const Undone: Story = { args: { status: "undone" } };
export const Failed: Story = { args: { status: "failed" } };
