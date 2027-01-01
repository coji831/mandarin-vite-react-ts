/**
 * TutorSheet stories — the open "Talk with a tutor" sheet with both tutor sites (Epic 56 / Story 56-4).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TutorSheet, type TutorSheetProps } from "./TutorSheet";

const meta: Meta<TutorSheetProps> = {
  title: "Features/SpeakingGuardrail/TutorSheet",
  component: TutorSheet,
  tags: ["autodocs"],
  args: { isOpen: true, onClose: () => {} },
};

export default meta;
type Story = StoryObj<typeof TutorSheet>;

export const Default: Story = {};
