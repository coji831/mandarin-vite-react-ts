/**
 * ChatTranscript stories — the transcript log surface (Epic 43 / 43-08).
 * States: default (turns), loading (busy, streaming), empty (new session), error (a failed turn).
 * Focus-visible is the scroll region's CSS focus ring, not a separate export. This is a component
 * story, not a page story.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChatTranscript } from "./ChatTranscript";
import { TurnBubble } from "./TurnBubble";
import { Empty } from "@coji831/spine-react";

const noop = () => {};
const scrollRef = { current: null };

const meta: Meta<typeof ChatTranscript> = {
  title: "Features/Assistant/ChatTranscript",
  component: ChatTranscript,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: { label: "Conversation", busy: false, scrollRef, onScroll: noop },
};

export default meta;
type Story = StoryObj<typeof ChatTranscript>;

export const Default: Story = {
  args: {
    children: (
      <>
        <TurnBubble role="user" text="How do I say thank you?" complete failed={false} />
        <TurnBubble role="assistant" text="Say 谢谢 (xièxie)." complete failed={false} />
      </>
    ),
  },
};

export const Loading: Story = {
  args: {
    busy: true,
    children: (
      <>
        <TurnBubble role="user" text="Explain 的 vs 得." complete failed={false} />
        <TurnBubble role="assistant" text="的 links a noun to" complete={false} failed={false} />
      </>
    ),
  },
};

export const NewSession: Story = {
  args: {
    children: (
      <Empty
        title="Ask a question to begin"
        description="Your conversation appears here as it streams in."
      />
    ),
  },
};

export const FailedTurn: Story = {
  args: {
    children: (
      <>
        <TurnBubble role="user" text="Quiz me on radicals." complete failed={false} />
        <TurnBubble role="assistant" text="Here is a" complete failed />
      </>
    ),
  },
};
