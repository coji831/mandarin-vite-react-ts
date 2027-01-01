/**
 * ExamResultsView stories — the results states (Epic 46 / Story 46-7; Epic 55 / Story 55-13).
 * States: passed, not passed, perfect score (no misses block), part-only sitting, misses not recorded, guest,
 * unsaved, loading, error, offline.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SCORE, SITTING } from "../__fixtures__/examFixtures";
import { resultsFromScore, resultsFromSitting } from "./examLogic";
import { ExamResultsView } from "./ExamResultsView";

const meta: Meta<typeof ExamResultsView> = {
  title: "Features/ExamPrep/ExamResultsView",
  component: ExamResultsView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    results: resultsFromSitting(SITTING),
    status: "ready",
    isGuest: false,
    offline: false,
    onRetry: () => undefined,
    onStudy: () => undefined,
    onBackToHsk: () => undefined,
    onSignIn: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof ExamResultsView>;

export const Passed: Story = {};
export const NotPassed: Story = {
  args: { results: resultsFromScore({ ...SCORE, scaledScore: 40 }) },
};
export const PerfectScore: Story = {
  args: {
    results: { ...resultsFromSitting(SITTING), correct: 40, scaledScore: 100, misses: [] },
  },
};
export const PartOnly: Story = {
  args: { results: { ...resultsFromSitting(SITTING), passed: null } },
};
export const MissesNotRecorded: Story = {
  args: { results: { ...resultsFromSitting(SITTING), misses: [], missesRecorded: false } },
};
export const Guest: Story = {
  args: { isGuest: true, results: resultsFromScore(SCORE) },
};
export const Unsaved: Story = {
  args: { results: { ...resultsFromSitting(SITTING), saved: false } },
};
export const Loading: Story = { args: { results: null, status: "loading" } };
export const ErrorState: Story = { args: { results: null, status: "error" } };
export const Offline: Story = {
  args: { offline: true, results: null, status: "loading" },
};
