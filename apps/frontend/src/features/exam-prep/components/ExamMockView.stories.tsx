/**
 * ExamMockView stories — the timed mock states (Epic 46 / Story 46-7).
 * States: default, selected, last item, listening, time up, offline (submit disabled, answers kept), submit error.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MOCK } from "../__fixtures__/examFixtures";
import { ExamMockView } from "./ExamMockView";

const meta: Meta<typeof ExamMockView> = {
  title: "Features/ExamPrep/ExamMockView",
  component: ExamMockView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    item: MOCK.items[0],
    index: 0,
    total: 2,
    answeredCount: 0,
    selectedOptionId: null,
    timeUp: false,
    online: true,
    isLast: false,
    submitStatus: "idle",
    submitDisabled: false,
    onSelect: () => undefined,
    onNext: () => undefined,
    onBack: () => undefined,
    onSubmit: () => undefined,
    onPlayAudio: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof ExamMockView>;

export const Default: Story = {};
export const Selected: Story = { args: { selectedOptionId: "a", answeredCount: 1 } };
export const LastItem: Story = { args: { item: MOCK.items[1], index: 1, isLast: true } };
export const Listening: Story = { args: { item: MOCK.items[1], index: 1 } };
export const TimeUp: Story = {
  args: { timeUp: true, submitStatus: "submitting", submitDisabled: true },
};
export const Offline: Story = {
  args: {
    online: false,
    isLast: true,
    selectedOptionId: "a",
    answeredCount: 1,
    submitDisabled: true,
  },
};
export const SubmitError: Story = { args: { isLast: true, submitStatus: "error" } };
