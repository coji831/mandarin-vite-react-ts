/**
 * ExamPartPicker stories — the part picker states (Epic 46 / Story 46-7).
 * States: default, loading, empty, error, offline. A component story, not a page story.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ExamPartPicker } from "./ExamPartPicker";

const meta: Meta<typeof ExamPartPicker> = {
  title: "Features/ExamPrep/ExamPartPicker",
  component: ExamPartPicker,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    status: "idle",
    parts: ["listening", "reading"],
    level: 1,
    onOpen: () => undefined,
    onRetry: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof ExamPartPicker>;

export const Default: Story = {};
export const Loading: Story = { args: { status: "loading" } };
export const Empty: Story = { args: { status: "empty" } };
export const ErrorState: Story = { args: { status: "error" } };
export const Offline: Story = { args: { status: "offline" } };
