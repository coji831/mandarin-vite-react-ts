/**
 * @file features/tone-gate/components/PitchRecorderSlot.tsx
 * @description Thin provider adapter that fills the gate wizard's step-3
 * `DrillRecorderSlot` with 31-6's registered `PitchRecorder` (Epic 31 README
 * Design note §4).
 *
 * `ToneGatePage` (the route container) is the provider and passes this adapter
 * as `recorderSlot`; `ToneGateWizard` never imports `PitchRecorder` itself.
 * Props map 1:1 onto `PitchRecorderProps`.
 */
import { PitchRecorder } from "shared/components";
import type { DrillRecorderSlotProps } from "../types";

export function PitchRecorderSlot({
  drill,
  target,
  take,
  evaluating,
  verdict,
  error,
  disabled,
  onTake,
  onRetry,
  onDiscard,
}: DrillRecorderSlotProps) {
  return (
    <PitchRecorder
      target={target}
      prompt={{ pinyin: drill.pinyin, tonePattern: drill.tonePattern }}
      take={take}
      evaluating={evaluating}
      verdict={verdict}
      error={error}
      disabled={disabled}
      onTake={onTake}
      onRetry={onRetry}
      onDiscard={onDiscard}
    />
  );
}
