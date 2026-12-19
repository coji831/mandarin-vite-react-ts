/**
 * ResponseWindowCueView stories: props-based state surface (Epic 38 / Story 38-7).
 * Component stories only; there is no page story. States: default (counting),
 * replaying, expired, paused with text fallback, offline.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ResponseWindowCueView } from "./ResponseWindowCueView";

const meta: Meta<typeof ResponseWindowCueView> = {
  title: "Audio First/ResponseWindowCueView",
  component: ResponseWindowCueView,
  args: {
    state: "counting",
    remainingSeconds: 5,
    replayAllowed: true,
    replayDisabled: false,
    onReplay: () => {},
    audioFailed: false,
    offline: false,
  },
};
export default meta;
type Story = StoryObj<typeof ResponseWindowCueView>;

export const Default: Story = {};
export const Replaying: Story = { args: { state: "replaying", replayDisabled: true } };
export const Expired: Story = { args: { state: "expired", remainingSeconds: 0 } };
export const AudioFailed: Story = {
  args: { state: "paused", audioFailed: true, fallbackText: "爱" },
};
export const Offline: Story = { args: { offline: true } };
