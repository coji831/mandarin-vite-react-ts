/**
 * ContentPlanStripView stories — the dashboard content-plan strip, one story per state (Epic 44 / Story 44-07).
 * States: populated, loading, empty, error, offline, hidden (guest: renders nothing), and summary absent.
 * This is a component story, not a page story.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ContentDailyPlanSummary } from "@mandarin/shared-types";
import { ContentPlanStripView } from "./ContentPlanStripView";

const SUMMARY: ContentDailyPlanSummary = {
  utcDay: "2026-12-21",
  tasks: [
    { kind: "review_due", count: 4, available: true },
    { kind: "new_words", count: 2, available: true },
    { kind: "made_for_you", count: null, available: true },
  ],
  summaryText: "Review four items, then try a short lesson.",
  nudge: null,
};

const meta: Meta<typeof ContentPlanStripView> = {
  title: "Features/ContentPlan/ContentPlanStripView",
  component: ContentPlanStripView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    summary: SUMMARY,
    onRetry: () => undefined,
    onStudy: () => undefined,
    onOpenMadeForYou: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof ContentPlanStripView>;

export const Populated: Story = { args: { state: "populated" } };
export const Loading: Story = { args: { state: "loading", summary: null } };
export const Empty: Story = {
  args: {
    state: "empty",
    summary: {
      ...SUMMARY,
      tasks: SUMMARY.tasks.map((task) => ({ ...task, available: false })),
      summaryText: null,
    },
  },
};
export const Error: Story = { args: { state: "error", summary: null } };
export const Offline: Story = { args: { state: "offline", summary: null } };
export const Hidden: Story = { args: { state: "hidden", summary: null } };
export const SummaryAbsent: Story = {
  args: { state: "populated", summary: { ...SUMMARY, summaryText: null } },
};
