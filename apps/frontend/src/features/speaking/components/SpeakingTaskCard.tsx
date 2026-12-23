/**
 * @file features/speaking/components/SpeakingTaskCard.tsx
 * @description The one-prompt speaking task card (Epic 31 Story 31-7; README
 * Design note §1): metadata row (`Badge` format + tone pattern, non-interactive
 * syllable `Chip`s, explicit model-audio icon `Button` — never autoplay), the
 * shared `PitchRecorder` (31-6), then the server score feedback block.
 *
 * The recorder's own verdict slot is intentionally left null on this surface:
 * the Design note places the server verdict once in the score-feedback `Box`
 * below the recorder, so the verdict text is not duplicated.
 */
import { Badge, Box, Chip } from "@coji831/spine-react";
import { Button, Icon, PitchRecorder } from "shared/components";
import type { PitchRecorderError, PitchTake, PitchVerdict } from "shared/components";
import { useHanzi } from "shared/hooks";
import { MODEL_AUDIO_ERROR_MESSAGE, MODEL_AUDIO_LABEL } from "../constants";
import type { SpeakingPrompt } from "../types";
import { SpeakingScoreFeedback } from "./SpeakingScoreFeedback";

export type SpeakingTaskCardProps = {
  formatLabel: string;
  prompt: SpeakingPrompt;
  take: PitchTake | null;
  evaluating: boolean;
  verdict: PitchVerdict | null;
  error: PitchRecorderError | null;
  /** Locked when the server says scoring is disabled (quota exhausted). */
  disabled: boolean;
  modelAudioPlaying: boolean;
  modelAudioLoading: boolean;
  modelAudioError: string | null;
  onPlayModelAudio: () => void;
  onTake: (take: PitchTake) => void;
  onRetry: () => void;
  onDiscard: () => void;
};

export function SpeakingTaskCard({
  formatLabel,
  prompt,
  take,
  evaluating,
  verdict,
  error,
  disabled,
  modelAudioPlaying,
  modelAudioLoading,
  modelAudioError,
  onPlayModelAudio,
  onTake,
  onRetry,
  onDiscard,
}: SpeakingTaskCardProps) {
  const { text } = useHanzi();

  return (
    <Box variant="card" padding="md" className="flex-col gap-md">
      <div className="flex items-center flex-wrap gap-sm">
        <Badge variant="surface">{formatLabel}</Badge>
        <Badge variant="primary">{prompt.pattern}</Badge>
        {prompt.syllables.map((syllable, index) => (
          <Chip
            key={`${syllable}-${index}`}
            variant="outline"
            interactive={false}
            label={syllable}
          />
        ))}
        <Button
          variant="icon"
          aria-label={`${MODEL_AUDIO_LABEL}: ${text(prompt.chinese)}`}
          onClick={onPlayModelAudio}
          disabled={modelAudioLoading}
        >
          <Icon name={modelAudioPlaying ? "audio" : "play"} size={20} aria-hidden />
        </Button>
      </div>

      {modelAudioError && <p className="font-sm text-error m-0">{MODEL_AUDIO_ERROR_MESSAGE}</p>}

      <PitchRecorder
        target={prompt.target}
        prompt={{
          pinyin: prompt.spokenPinyin || prompt.dictionaryPinyin,
          tonePattern: prompt.pattern,
        }}
        take={take}
        evaluating={evaluating}
        verdict={null}
        error={error}
        disabled={disabled}
        onTake={onTake}
        onRetry={onRetry}
        onDiscard={onDiscard}
      />

      {verdict && !evaluating && <SpeakingScoreFeedback verdict={verdict} />}
    </Box>
  );
}
