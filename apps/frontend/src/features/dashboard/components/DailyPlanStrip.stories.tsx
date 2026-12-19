/**
 * DailyPlanStrip stories — props-based state surface (Epic 35 / Story 35-8).
 *
 * The story renders the presentational `DailyPlanStripView` with literal props:
 * no hooks, no services, no router, no API. States follow the design note
 * Surface 1 vocabulary: default (populated), loading, empty (no track), gated,
 * error and edge (degraded band shortfall). `hidden` (guest) renders nothing and is
 * covered by the RTL suite instead of a story.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { StudyQueueItem, StudyQueueResponse, StudySkillMode } from "@mandarin/shared-types";
import { DailyPlanStripView, type DailyPlanStripViewProps } from "./DailyPlanStripView";

function makeItems(skillMode: StudySkillMode, count: number): StudyQueueItem[] {
  return Array.from({ length: count }, (_, index) => ({
    key: `word:fixture-${skillMode}-${index}`,
    itemType: skillMode === "writing" ? "character" : "word",
    itemId: `fixture-${skillMode}-${index}`,
    skillDimension:
      skillMode === "listening_speaking"
        ? "audio_spoken"
        : skillMode === "writing"
          ? "handwriting"
          : "digital_recognition",
    skillMode,
    kind:
      skillMode === "listening_speaking"
        ? "word_production"
        : skillMode === "writing"
          ? "writing_subset_character"
          : "word_recognition",
    hskLevel: 1,
    front: `fixture-front-${index}`,
    back: `fixture-back-${index}`,
  }));
}

const STANDARD_PLAN: StudyQueueResponse = {
  activeTrack: "standard_hsk",
  skillWeights: {
    listening_speaking: { min: 0.4, max: 0.5 },
    reading_recognition: { min: 0.4, max: 0.45 },
    writing: { min: 0.1, max: 0.15 },
  },
  bands: [
    { skillMode: "listening_speaking", count: 9, ratio: 0.45, inBounds: true },
    { skillMode: "reading_recognition", count: 9, ratio: 0.45, inBounds: true },
    { skillMode: "writing", count: 2, ratio: 0.1, inBounds: true },
  ],
  blocks: [
    { skillMode: "listening_speaking", lane: "review", items: makeItems("listening_speaking", 9) },
    {
      skillMode: "reading_recognition",
      lane: "review",
      items: makeItems("reading_recognition", 9),
    },
    { skillMode: "writing", lane: "review", items: makeItems("writing", 2) },
  ],
  degraded: false,
};

/** Server band shortfall: the writing pool is empty (server values 50/50/0). */
const DEGRADED_PLAN: StudyQueueResponse = {
  activeTrack: "standard_hsk",
  skillWeights: STANDARD_PLAN.skillWeights,
  bands: [
    { skillMode: "listening_speaking", count: 10, ratio: 0.5, inBounds: true },
    { skillMode: "reading_recognition", count: 10, ratio: 0.5, inBounds: false },
    { skillMode: "writing", count: 0, ratio: 0, inBounds: false },
  ],
  blocks: [
    {
      skillMode: "listening_speaking",
      lane: "review",
      items: makeItems("listening_speaking", 10),
    },
    {
      skillMode: "reading_recognition",
      lane: "review",
      items: makeItems("reading_recognition", 10),
    },
    { skillMode: "writing", lane: "review", items: [] },
  ],
  degraded: true,
};

/** fast_casual audio-first mix: server bands 80/20, no writing band (Epic 38). */
const FAST_CASUAL_PLAN: StudyQueueResponse = {
  activeTrack: "fast_casual",
  skillWeights: STANDARD_PLAN.skillWeights,
  bands: [
    { skillMode: "listening_speaking", count: 16, ratio: 0.8, inBounds: true },
    { skillMode: "reading_recognition", count: 4, ratio: 0.2, inBounds: true },
  ],
  blocks: [
    {
      skillMode: "listening_speaking",
      lane: "review",
      items: makeItems("listening_speaking", 16),
    },
    {
      skillMode: "reading_recognition",
      lane: "review",
      items: makeItems("reading_recognition", 4),
    },
  ],
  degraded: false,
};

const noop = () => {};

const meta: Meta<DailyPlanStripViewProps> = {
  title: "Features/Dashboard/DailyPlanStrip",
  component: DailyPlanStripView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    onStart: noop,
    onChooseTrack: noop,
    onTakeToneGate: noop,
    onRetry: noop,
  },
};

export default meta;
type Story = StoryObj<DailyPlanStripViewProps>;

export const Default: Story = {
  name: "Default — populated",
  args: {
    state: "populated",
    plan: STANDARD_PLAN,
    degraded: false,
  },
};

export const Loading: Story = {
  args: {
    state: "loading",
  },
};

export const Empty: Story = {
  name: "Empty — no track",
  args: {
    state: "no-track",
  },
};

export const Gated: Story = {
  name: "Gated — tone check required",
  args: {
    state: "gated",
  },
};

export const Error: Story = {
  name: "Error — load failed",
  args: {
    state: "error",
    errorMessage: "Failed to load study queue",
  },
};

export const Degraded: Story = {
  name: "Edge — degraded band shortfall",
  args: {
    state: "populated",
    plan: DEGRADED_PLAN,
    degraded: true,
  },
};

export const FastCasual: Story = {
  name: "Fast casual — audio-first mix",
  args: {
    state: "populated",
    plan: FAST_CASUAL_PLAN,
    degraded: false,
  },
};
