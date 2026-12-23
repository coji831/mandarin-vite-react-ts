/**
 * @file features/tone-gate/components/ToneGateDrillStep.tsx
 * @description Step 3 of the tone-gate wizard: one tone-pair drill per task,
 * with the drill sub-progress ("Drill N of 20"), the prompt box, the provider
 * recorder slot (filled by `ToneGatePage`), and the empty / quota-exhausted
 * states (Epic 31 Story 31-8; design gate 2026-12-14).
 *
 * The slot is invoked as a component (`<Slot {...slotProps} />`) so the real
 * `PitchRecorder` keeps its own hook/fiber identity; the wizard still never
 * imports `PitchRecorder` itself.
 */
import { Badge, Box, Chip, Empty, Progress } from "@coji831/spine-react";
import { Button } from "shared/components";
import { useHanzi } from "shared/hooks";
import type {
  PitchContourPoint,
  PitchRecorderError,
  PitchTake,
  PitchVerdict,
} from "shared/components";
import {
  CHECK_AGAIN_LABEL,
  DRILL_PROGRESS_LABEL,
  EMPTY_DRILLS_DESCRIPTION,
  EMPTY_DRILLS_TITLE,
  REVIEW_TONE_PAIRS_LABEL,
  SELF_CHECK_DEFAULT_DESCRIPTION,
  SELF_CHECK_TITLE,
} from "../constants";
import type { DrillRecorderSlot, ToneGateDrill } from "../types";

export type ToneGateDrillStepProps = {
  drill: ToneGateDrill | null;
  drillPosition: string | null;
  drillProgress: number | null;
  target: PitchContourPoint[];
  take: PitchTake | null;
  evaluating: boolean;
  verdict: PitchVerdict | null;
  error: PitchRecorderError | null;
  /** Locked when the guest quota is exhausted or the step is in flight. */
  disabled: boolean;
  quotaExhausted: boolean;
  selfCheckNextStep: string | null;
  recorderSlot: DrillRecorderSlot;
  onTake: (take: PitchTake) => void;
  onRetry: () => void;
  onDiscard: () => void;
  onReviewTonePairs: () => void;
  onReload: () => void;
};

export function ToneGateDrillStep({
  drill,
  drillPosition,
  drillProgress,
  target,
  take,
  evaluating,
  verdict,
  error,
  disabled,
  quotaExhausted,
  selfCheckNextStep,
  recorderSlot,
  onTake,
  onRetry,
  onDiscard,
  onReviewTonePairs,
  onReload,
}: ToneGateDrillStepProps) {
  const { text, lang } = useHanzi();
  if (!drill) {
    return (
      <Empty
        title={EMPTY_DRILLS_TITLE}
        description={EMPTY_DRILLS_DESCRIPTION}
        action={
          <Button variant="secondary" onClick={onReload}>
            {CHECK_AGAIN_LABEL}
          </Button>
        }
      />
    );
  }

  const Slot = recorderSlot;

  return (
    <div className="flex-col gap-md">
      <Progress
        value={drillProgress}
        label={drillPosition ?? DRILL_PROGRESS_LABEL}
        aria-label={DRILL_PROGRESS_LABEL}
      />
      {drillPosition && <p className="font-sm text-secondary m-0">{drillPosition}</p>}

      <Box variant="dark" padding="lg" className="flex-col gap-sm">
        <p lang={lang} className="font-xl fw-600 text-primary m-0">
          {text(drill.chinese)}
        </p>
        <div className="flex items-center gap-sm flex-wrap">
          <Badge variant="primary">{drill.tonePattern}</Badge>
          <Chip variant="outline" interactive={false} label={drill.firstPinyin} />
          <Chip variant="outline" interactive={false} label={drill.secondPinyin} />
        </div>
      </Box>

      <Slot
        drill={{
          id: drill.id,
          pairText: drill.chinese,
          pinyin: `${drill.firstPinyin} ${drill.secondPinyin}`,
          tonePattern: drill.tonePattern,
        }}
        target={target}
        take={take}
        evaluating={evaluating}
        verdict={verdict}
        error={error}
        disabled={disabled || evaluating}
        onTake={onTake}
        onRetry={onRetry}
        onDiscard={onDiscard}
      />

      {quotaExhausted && (
        <Empty
          title={SELF_CHECK_TITLE}
          action={
            <div className="flex-col gap-xs">
              <p className="font-sm text-secondary m-0">
                {selfCheckNextStep ?? SELF_CHECK_DEFAULT_DESCRIPTION}
              </p>
              <Button variant="secondary" onClick={onReviewTonePairs}>
                {REVIEW_TONE_PAIRS_LABEL}
              </Button>
            </div>
          }
        />
      )}
    </div>
  );
}
