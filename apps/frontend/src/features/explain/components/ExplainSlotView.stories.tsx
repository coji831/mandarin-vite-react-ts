/**
 * ExplainSlotView stories — the component surface for the Explain disclosure (Epic 42 / 42-7).
 * One export per design-note state: default (collapsed), loading, populated, empty, error,
 * offline, quota-exhausted, candidates, truncated, report-a-mistake-open, and disabled (guest).
 * Hover and focus-visible are CSS pseudo-states on the spine Button, not separate exports.
 * This is a component story, not a page story.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ExplainCandidate } from "@mandarin/shared-types";
import { ExplainSlotView, type ExplainSlotViewProps } from "./ExplainSlotView";

const noop = () => {};

const BASE: ExplainSlotViewProps = {
  panelId: "story-explain-panel",
  expanded: false,
  phase: "idle",
  body: undefined,
  truncated: false,
  candidates: [],
  canReport: false,
  isGuest: false,
  feedbackPhase: "closed",
  feedbackNote: "",
  onToggle: noop,
  onRetry: noop,
  onChooseCandidate: noop,
  onOpenFeedback: noop,
  onCloseFeedback: noop,
  onFeedbackNoteChange: noop,
  onSubmitFeedback: noop,
};

const CANDIDATES: ExplainCandidate[] = [
  { contentId: "我们", kind: "word", score: 0.82, matchedBy: "fuzzy_nfkc" },
  { contentId: "我", kind: "word", score: 0.61, matchedBy: "bm25" },
];

const meta: Meta<typeof ExplainSlotView> = {
  title: "Features/Explain/ExplainSlotView",
  component: ExplainSlotView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 560 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ExplainSlotView>;

export const Default: Story = { args: BASE };

export const Loading: Story = { args: { ...BASE, expanded: true, phase: "loading" } };

export const Populated: Story = {
  args: {
    ...BASE,
    expanded: true,
    phase: "populated",
    body: "我们 means “we” or “us”, the first-person plural pronoun.",
    canReport: true,
  },
};

export const Empty: Story = { args: { ...BASE, expanded: true, phase: "empty" } };

export const Error: Story = { args: { ...BASE, expanded: true, phase: "error" } };

export const Offline: Story = { args: { ...BASE, expanded: true, phase: "offline" } };

export const QuotaExhausted: Story = {
  args: { ...BASE, expanded: true, phase: "quota-exhausted" },
};

export const Candidates: Story = {
  args: { ...BASE, expanded: true, phase: "candidates", candidates: CANDIDATES },
};

export const Truncated: Story = {
  args: {
    ...BASE,
    expanded: true,
    phase: "populated",
    body: "This explanation was shortened at a sentence boundary to fit the per-turn budget.",
    truncated: true,
    canReport: true,
  },
};

export const ReportAMistakeOpen: Story = {
  args: {
    ...BASE,
    expanded: true,
    phase: "populated",
    body: "我们 means “we” or “us”, the first-person plural pronoun.",
    canReport: true,
    feedbackPhase: "open",
    feedbackNote: "The gloss looks wrong for this sentence.",
  },
};

export const Disabled: Story = {
  args: {
    ...BASE,
    expanded: true,
    phase: "populated",
    body: "我们 means “we” or “us”, the first-person plural pronoun.",
    isGuest: true,
  },
};

export const Edge: Story = {
  args: { ...BASE, expanded: true, phase: "candidates", candidates: CANDIDATES, isGuest: true },
};
