/**
 * ExamIntroView stories — the mock intro states (Epic 55 / Story 55-12). States: idle, loading, empty, error, offline.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ExamIntroView } from "./ExamIntroView";

const meta: Meta<typeof ExamIntroView> = {
  title: "Features/ExamPrep/ExamIntroView",
  component: ExamIntroView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    status: "idle",
    onBegin: () => undefined,
    onNotNow: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof ExamIntroView>;

export const Default: Story = {};
export const Loading: Story = { args: { status: "loading" } };
export const Empty: Story = { args: { status: "empty" } };
export const Error: Story = { args: { status: "error" } };
export const Offline: Story = { args: { status: "offline" } };
