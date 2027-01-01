/**
 * HskPageView stories — props-based (Epic 55 / Stories 55-8, 55-9), one per design-note state: signed-in ready, guest,
 * guest save error, signed-in save error, loading, load error, new and resume. The page container wires the data.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import type { ProgressSummary } from "@mandarin/shared-types";
import { HskPageView, type HskPageViewProps } from "./HskPageView";

const SUMMARY: ProgressSummary = {
  level: 1,
  words: { total: 300, read: 180, hear: null, say: null },
  characters: { total: 74, write: 20 },
  week: { days: 1, reviews: 4 },
  hasActivity: true,
};

const meta: Meta<HskPageViewProps> = {
  title: "Features/Hsk/HskPageView",
  component: HskPageView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: {
    view: "ready",
    level: 1,
    onLevelChange: () => {},
    summary: SUMMARY,
    totals: null,
    onBackToLevel: () => {},
    isFastCasual: false,
    onRetry: () => {},
    saveFailed: false,
    onRetrySave: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof HskPageView>;

export const SignedIn: Story = {};

export const Resume: Story = {
  args: { view: "resume" },
};

export const SaveFailed: Story = {
  args: { saveFailed: true, level: 1 },
};

export const Guest: Story = {
  args: { view: "guest", summary: null, totals: { level: 1, words: 300, characters: 74 } },
};

export const GuestSaveFailed: Story = {
  args: { view: "guest", summary: null, saveFailed: true },
};

export const Loading: Story = {
  args: { view: "loading", summary: null },
};

export const LoadError: Story = {
  args: { view: "error", summary: null },
};

export const New: Story = {
  args: { view: "new", summary: { ...SUMMARY, words: { ...SUMMARY.words, read: 0 } } },
};
