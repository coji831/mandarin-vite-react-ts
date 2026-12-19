/**
 * AudioFirstStateView stories: loading, empty and error (Epic 38 / Story 38-7).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AudioFirstStateView } from "./AudioFirstStateView";

const meta: Meta<typeof AudioFirstStateView> = {
  title: "Audio First/AudioFirstStateView",
  component: AudioFirstStateView,
};
export default meta;
type Story = StoryObj<typeof AudioFirstStateView>;

export const Loading: Story = { args: { state: "loading" } };
export const Empty: Story = { args: { state: "empty" } };
export const ErrorState: Story = {
  args: { state: "error", message: "The queue could not be loaded.", onRetry: () => {} },
};
