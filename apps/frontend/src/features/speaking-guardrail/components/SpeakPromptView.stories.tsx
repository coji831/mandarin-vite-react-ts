/**
 * SpeakPromptView stories — props-based (Epic 56 / Story 56-5): the sentence and the audio-failure state.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SPEAKING_PHRASE_PROMPTS } from "@mandarin/shared-constants";
import { SpeakPromptView, type SpeakPromptViewProps } from "./SpeakPromptView";

const noop = () => {};

const meta: Meta<SpeakPromptViewProps> = {
  title: "Features/SpeakingGuardrail/SpeakPromptView",
  component: SpeakPromptView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="flex-col gap-sm">
        <Story />
      </div>
    ),
  ],
  args: {
    prompt: SPEAKING_PHRASE_PROMPTS[0],
    audioFailed: false,
    onModel: noop,
    onLater: noop,
    onDone: noop,
  },
};

export default meta;
type Story = StoryObj<typeof SpeakPromptView>;

export const Default: Story = {};
export const AudioFailed: Story = { args: { audioFailed: true } };
export const LongSentence: Story = { args: { prompt: SPEAKING_PHRASE_PROMPTS[2] } };
