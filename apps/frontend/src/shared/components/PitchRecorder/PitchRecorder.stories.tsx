/**
 * PitchRecorder.stories.tsx — the closed registry state set (Story 31-6).
 *
 * Every state renders from props (`target`, `take`, `verdict`, `evaluating`,
 * `error`, `disabled`) — no mic, no WebAudio, no fetch, no router, no store.
 * Hover / focus-visible / active (recording) are CSS + markup states, not
 * registry story states.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { PitchRecorder } from "./PitchRecorder";
import type { PitchContourPoint, PitchSample, PitchTake, PitchVerdict } from "./PitchRecorder";

const TARGET: PitchContourPoint[] = [
  { t: 0, level: 4 },
  { t: 0.2, level: 4.4 },
  { t: 0.45, level: 4.1 },
  { t: 0.65, level: 4.3 },
  { t: 0.85, level: 3.8 },
  { t: 1, level: 3.4 },
];

const F0: PitchSample[] = [
  { tMs: 0, hz: 196 },
  { tMs: 150, hz: 204 },
  { tMs: 300, hz: 212 },
  { tMs: 450, hz: 221 },
  { tMs: 600, hz: 218 },
  { tMs: 750, hz: 210 },
  { tMs: 900, hz: 198 },
  { tMs: 1050, hz: 184 },
  { tMs: 1200, hz: 172 },
  { tMs: 1350, hz: 160 },
  { tMs: 1500, hz: 150 },
];

function demoTake(): PitchTake {
  return {
    takeId: "demo-take-31-6",
    audio: new Blob(["ephemeral-demo-take"], { type: "audio/webm" }),
    f0: F0,
    durationMs: 1600,
  };
}

const VERDICT: PitchVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā — high and level" },
    { index: 1, tone: 1, verdict: "fail", label: "ma — fell too low" },
  ],
  summary:
    "First syllable matched the high level tone. Keep the second syllable level instead of letting it drop.",
};

const prompt = { pinyin: "māma", tonePattern: "1 · 1" };

const meta = {
  title: "Shared/PitchRecorder",
  component: PitchRecorder,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="w-full max-w-480">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PitchRecorder>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Populated instrument: target contour + learner F0 overlay + playback + verdict markers. */
export const Default: Story = {
  args: {
    target: TARGET,
    prompt,
    take: demoTake(),
    verdict: VERDICT,
    onTake: fn(),
    onRetry: fn(),
    onDiscard: fn(),
  },
};

/** Locked step: every capture control is disabled. */
export const Disabled: Story = {
  args: {
    target: TARGET,
    prompt,
    take: null,
    disabled: true,
    onTake: fn(),
    onRetry: fn(),
    onDiscard: fn(),
  },
};

/** UI-FIX-07 evaluating state: spinner + "Scoring…" in the status region, controls locked. */
export const Loading: Story = {
  args: {
    target: TARGET,
    prompt,
    take: demoTake(),
    evaluating: true,
    verdict: null,
    onTake: fn(),
    onRetry: fn(),
    onDiscard: fn(),
  },
};

/** Empty: no take yet — text guidance, target contour only. */
export const Empty: Story = {
  args: {
    target: TARGET,
    prompt,
    take: null,
    verdict: null,
    onTake: fn(),
    onRetry: fn(),
    onDiscard: fn(),
  },
};

/** Error: 504 SPEECH_API_LATENCY_EXCEEDED renders the self-check retry fallback. */
export const Error: Story = {
  name: "Error — 504 latency retry fallback",
  args: {
    target: TARGET,
    prompt,
    take: demoTake(),
    error: {
      code: "SPEECH_API_LATENCY_EXCEEDED",
      message: "Scoring did not finish in time. Retry this take without re-recording.",
    },
    onTake: fn(),
    onRetry: fn(),
    onDiscard: fn(),
  },
};

/**
 * Edge: 320px reflow with a long prompt, a take whose F0 has silent gaps
 * (needs the text guidance), explicit play (no autoplay), reduced motion,
 * forced colors and take discard.
 */
export const Edge: Story = {
  args: {
    target: TARGET,
    prompt: {
      pinyin: "zhōngguó chéngshì de míngzi",
      tonePattern: "1 · 2 · 2 · 4 · 0 · 2 · 4 · 2",
    },
    take: {
      takeId: "demo-take-edge",
      audio: new Blob(["ephemeral-demo-take"], { type: "audio/webm" }),
      f0: [
        { tMs: 0, hz: null },
        { tMs: 200, hz: 210 },
        { tMs: 400, hz: null },
        { tMs: 600, hz: 188 },
        { tMs: 800, hz: null },
      ],
      durationMs: 900,
    },
    verdict: VERDICT,
    onTake: fn(),
    onRetry: fn(),
    onDiscard: fn(),
  },
  parameters: { viewport: { defaultViewport: "mobileSmall" } },
};
