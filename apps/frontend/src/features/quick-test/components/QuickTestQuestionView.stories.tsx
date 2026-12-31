/**
 * QuickTestQuestionView stories — the quick test step states (Epic 55 / Story 55-14). States: question, answer selected,
 * last step, submitting, save failed, offline.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { QuickTestQuestionView } from "./QuickTestQuestionView";

const QUESTION = {
  id: "q1",
  position: 1,
  chinese: "茶",
  pinyin: "chá",
  options: [
    { id: "a", meaning: "tea" },
    { id: "b", meaning: "water" },
    { id: "c", meaning: "rice" },
  ],
};

const meta: Meta<typeof QuickTestQuestionView> = {
  title: "Features/QuickTest/QuickTestQuestionView",
  component: QuickTestQuestionView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    question: QUESTION,
    index: 0,
    total: 10,
    selectedOptionId: null,
    isLast: false,
    submitStatus: "idle",
    online: true,
    nextDisabled: true,
    onSelect: () => undefined,
    onNext: () => undefined,
    onClose: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof QuickTestQuestionView>;

export const Question: Story = {};
export const AnswerSelected: Story = { args: { selectedOptionId: "a", nextDisabled: false } };
export const LastStep: Story = {
  args: { index: 9, isLast: true, selectedOptionId: "a", nextDisabled: false },
};
export const Submitting: Story = {
  args: {
    index: 9,
    isLast: true,
    selectedOptionId: "a",
    submitStatus: "submitting",
    nextDisabled: true,
  },
};
export const SaveFailed: Story = {
  args: {
    index: 9,
    isLast: true,
    selectedOptionId: "a",
    submitStatus: "error",
    nextDisabled: false,
  },
};
export const Offline: Story = {
  args: { index: 9, isLast: true, selectedOptionId: "a", online: false, nextDisabled: true },
};
