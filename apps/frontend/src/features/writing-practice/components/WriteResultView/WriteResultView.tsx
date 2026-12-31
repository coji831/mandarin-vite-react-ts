/**
 * @file WriteResultView.tsx
 * @description The `write-result` frame (Epic 55 / Story 55-11): the stroke count from the stroke check, or the
 * learner's self-grade, then Done (back to HSK) or Next character (a new pick). The count is derived from the check;
 * nothing here is typed. Presentational only.
 */
import { Alert } from "@coji831/spine-react";
import { Button } from "shared/components";

import {
  BACK_LABEL,
  correctStrokesCopy,
  DONE_LABEL,
  NEXT_CHARACTER_LABEL,
  RESULT_TONE_GOT_IT,
  RESULT_TONE_MISSED,
} from "../../constants/copy";
import type { WriteOutcome } from "../../types";

export type WriteResultViewProps = {
  character: string;
  outcome: WriteOutcome;
  onDone: () => void;
  onNext: () => void;
};

function outcomeMessage(outcome: WriteOutcome): string {
  if (outcome.kind === "strokes") return correctStrokesCopy(outcome.correct, outcome.total);
  return outcome.grade === "got_it" ? RESULT_TONE_GOT_IT : RESULT_TONE_MISSED;
}

export function WriteResultView({ character, outcome, onDone, onNext }: WriteResultViewProps) {
  return (
    <>
      <div className="flex items-center gap-sm flex-wrap">
        <Button variant="secondary" onClick={onDone}>
          {BACK_LABEL}
        </Button>
      </div>

      <Alert tone="neutral" title={outcomeMessage(outcome)} />

      <p className="font-5xl text-center" lang="zh-Hans">
        {character}
      </p>

      <div className="flex items-center gap-sm flex-wrap">
        <Button variant="secondary" size="lg" onClick={onDone}>
          {DONE_LABEL}
        </Button>
        <Button variant="primary" size="lg" onClick={onNext}>
          {NEXT_CHARACTER_LABEL}
        </Button>
      </div>
    </>
  );
}
