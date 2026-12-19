/**
 * AudioFirstHostNotes stories: quiet, expiry announcement and offline note
 * (Epic 38 / Story 38-7).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AudioFirstHostNotes } from "./AudioFirstHostNotes";
import { WINDOW_EXPIRED_ANNOUNCEMENT } from "../constants";

const meta: Meta<typeof AudioFirstHostNotes> = {
  title: "Audio First/AudioFirstHostNotes",
  component: AudioFirstHostNotes,
};
export default meta;
type Story = StoryObj<typeof AudioFirstHostNotes>;

export const Quiet: Story = { args: { announcement: "", showOffline: false } };
export const Expired: Story = {
  args: { announcement: WINDOW_EXPIRED_ANNOUNCEMENT, showOffline: false },
};
export const OfflineAtResult: Story = { args: { announcement: "", showOffline: true } };
