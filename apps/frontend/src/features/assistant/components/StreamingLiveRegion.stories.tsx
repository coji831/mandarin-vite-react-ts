/**
 * StreamingLiveRegion stories — the polite live region for the assistant (Epic 43 / 43-08).
 * States: streaming (no announcement yet, renders nothing) and done (the completed reply). The region
 * is visually hidden, so the stories show a note beside it. This is a component story, not a page story.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { StreamingLiveRegion } from "./StreamingLiveRegion";

const meta: Meta<typeof StreamingLiveRegion> = {
  title: "Features/Assistant/StreamingLiveRegion",
  component: StreamingLiveRegion,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<typeof StreamingLiveRegion>;

export const Streaming: Story = { args: { message: null } };

export const Done: Story = { args: { message: "Say 谢谢 (xièxie)." } };
