/**
 * SpeakingLogSheet stories — the open sheet and what Save answers (Epic 56 / Story 56-4).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SpeakingLogSheet, type SpeakingLogSheetProps } from "./SpeakingLogSheet";

const noop = () => {};

const meta: Meta<SpeakingLogSheetProps> = {
  title: "Features/SpeakingGuardrail/SpeakingLogSheet",
  component: SpeakingLogSheet,
  tags: ["autodocs"],
  args: {
    isOpen: true,
    onClose: noop,
    sessionType: "external",
    suggestedMinutes: 5,
    isSubmitting: false,
    log: async () => "saved",
    pendingCount: 0,
    isPending: () => true,
    onSaved: noop,
  },
};

export default meta;
type Story = StoryObj<typeof SpeakingLogSheet>;

export const Default: Story = {};
export const Saving: Story = { args: { isSubmitting: true } };
export const Queued: Story = { args: { log: async () => "queued" } };
export const Rejected: Story = { args: { log: async () => "failed" } };
