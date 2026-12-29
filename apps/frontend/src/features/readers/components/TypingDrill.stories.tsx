/**
 * @file TypingDrill.stories.tsx
 * @description Storybook states for the Pinyin typing drill (Epic 54 / Story 54-5): the word,
 * the answer shown, the last word, loading, error and no words. Props only.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TypingDrill } from "./TypingDrill";

const meta: Meta<typeof TypingDrill> = {
  title: "Readers/TypingDrill",
  component: TypingDrill,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    status: "ready",
    current: { glyph: "喜欢", pinyin: "xǐhuan" },
    isLast: false,
    typed: "",
    onTypedChange: () => {},
    revealed: false,
    onToggleAnswer: () => {},
    meaning: undefined,
    onNext: () => {},
    onRetry: () => {},
    onLeave: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof TypingDrill>;

export const Word: Story = {};

export const AnswerShown: Story = {
  args: { revealed: true, meaning: "to like" },
};

export const LastWord: Story = {
  args: { isLast: true, revealed: true, meaning: "to like" },
};

export const Loading: Story = {
  args: { status: "loading", current: null },
};

export const Error: Story = {
  args: { status: "error", current: null },
};

export const NoWords: Story = {
  args: { status: "empty", current: null },
};
