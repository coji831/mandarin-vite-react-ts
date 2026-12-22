/**
 * ExamResultsView stories — the results states (Epic 46 / Story 46-7).
 * States: user, guest (no history, sign-in prompt), not yet, loading, error, empty history, offline.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { HISTORY, PREDICTION, SCORE } from "../__fixtures__/examFixtures";
import { ExamResultsView } from "./ExamResultsView";

const meta: Meta<typeof ExamResultsView> = {
  title: "Features/ExamPrep/ExamResultsView",
  component: ExamResultsView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    score: { ...SCORE, scaledScore: 75, correct: 3, total: 4 },
    isGuest: false,
    offline: false,
    history: HISTORY,
    historyStatus: "ready",
    prediction: PREDICTION,
    predictionStatus: "ready",
    onRetry: () => undefined,
    onSignIn: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof ExamResultsView>;

export const User: Story = {};
export const Guest: Story = { args: { isGuest: true, history: [] } };
export const NotYet: Story = { args: { score: { ...SCORE, scaledScore: 40 } } };
export const Loading: Story = {
  args: { historyStatus: "loading", predictionStatus: "loading", prediction: null, history: [] },
};
export const ErrorState: Story = {
  args: { historyStatus: "error", predictionStatus: "error", prediction: null, history: [] },
};
export const EmptyHistory: Story = { args: { history: [] } };
export const Offline: Story = {
  args: { offline: true, historyStatus: "loading", predictionStatus: "loading", prediction: null },
};
