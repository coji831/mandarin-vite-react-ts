/**
 * TurnBubble stories — the component surface for one transcript turn (Epic 43 / 43-08).
 * States: user turn, assistant default, streaming (caret), failed. Hover and focus-visible are not
 * separate exports (the bubble is not interactive). This is a component story, not a page story.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TurnBubble } from "./TurnBubble";

const meta: Meta<typeof TurnBubble> = {
  title: "Features/Assistant/TurnBubble",
  component: TurnBubble,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<typeof TurnBubble>;

export const UserTurn: Story = {
  args: { role: "user", text: "How do I say thank you?", complete: true, failed: false },
};

export const Default: Story = {
  args: {
    role: "assistant",
    text: "Say 谢谢 (xièxie). For a stronger thanks, use 非常感谢.",
    complete: true,
    failed: false,
  },
};

export const Streaming: Story = {
  args: { role: "assistant", text: "Say 谢谢", complete: false, failed: false },
};

export const Failed: Story = {
  args: { role: "assistant", text: "Say 谢", complete: true, failed: true },
};
