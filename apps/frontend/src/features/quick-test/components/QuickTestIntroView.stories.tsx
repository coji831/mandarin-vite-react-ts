/**
 * QuickTestIntroView stories — the quick test intro states (Epic 55 / Story 55-14). States: loading, ready, error, offline.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { QuickTestIntroView } from "./QuickTestIntroView";

const meta: Meta<typeof QuickTestIntroView> = {
  title: "Features/QuickTest/QuickTestIntroView",
  component: QuickTestIntroView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    status: "ready",
    onBegin: () => undefined,
    onRetry: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof QuickTestIntroView>;

export const Default: Story = {};
export const Loading: Story = { args: { status: "loading" } };
export const Error: Story = { args: { status: "error" } };
export const Offline: Story = { args: { status: "offline" } };
