/**
 * SpeakingNudgeBanner stories — props-based (Epic 37 Story 37-5).
 * States: the two-week banner (warning, no dismiss) and the below-pace nudge (info).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SpeakingNudgeBanner, type SpeakingNudgeBannerProps } from "./SpeakingNudgeBanner";

const meta: Meta<SpeakingNudgeBannerProps> = {
  title: "Features/SpeakingGuardrail/SpeakingNudgeBanner",
  component: SpeakingNudgeBanner,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    onStartPrompt: () => {},
    tutorLinks: [
      { id: "italki", label: "iTalki", url: "https://www.italki.com/en/teachers/chinese" },
      { id: "preply", label: "Preply", url: "https://preply.com/en/online/chinese-tutors" },
    ],
  },
};

export default meta;
type Story = StoryObj<SpeakingNudgeBannerProps>;

export const ZeroOutputBanner: Story = { name: "Two-week banner", args: { kind: "zero-output" } };

export const BelowPaceNudge: Story = {
  name: "Below-pace nudge",
  args: { kind: "below-pace", weekMinutes: 20, paceMinutes: 60 },
};
