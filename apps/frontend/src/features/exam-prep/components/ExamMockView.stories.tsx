/**
 * ExamMockView stories — the timed whole-mock question states (Epic 46 / Story 46-7; Epic 55 / Story 55-12).
 * States: default, selected, last item (See results), listening with audio, listening text fallback, time up,
 * offline (submit disabled, answers kept), submit error, leave confirm open.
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
    item: MOCK.items[1],
    index: 1,
    total: 2,
    secondsLeft: 1200,
    selectedOptionId: null,
    timeUp: false,
    textOnly: false,
    online: true,
    isLast: false,
    submitStatus: "idle",
    submitDisabled: false,
    leaveOpen: false,
    onSelect: () => undefined,
    onNext: () => undefined,
    onSubmit: () => undefined,
    onPlayAudio: () => undefined,
    onSwitchToText: () => undefined,
    onOpenLeave: () => undefined,
    onKeepGoing: () => undefined,
    onLeave: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof ExamMockView>;

export const Default: Story = {};
export const Selected: Story = { args: { selectedOptionId: "a" } };
export const LastItem: Story = { args: { isLast: true, selectedOptionId: "a" } };
export const Listening: Story = { args: { item: MOCK.items[0], index: 0 } };
export const ListeningTextFallback: Story = {
  args: { item: MOCK.items[0], index: 0, textOnly: true },
};
export const TimeUp: Story = {
  args: { timeUp: true, secondsLeft: 0, submitStatus: "submitting", submitDisabled: true },
};
export const Offline: Story = {
  args: { online: false, isLast: true, selectedOptionId: "a", submitDisabled: true },
};
export const SubmitError: Story = { args: { isLast: true, submitStatus: "error" } };
export const LeaveConfirm: Story = { args: { leaveOpen: true } };
