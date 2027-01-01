/**
 * @file WriteResultView.tsx
 * @description The `write-result` frame (Epic 55 / Story 55-11): the stroke count from the stroke check, or the
 * learner's self-grade, the character with its pinyin and meaning, then Done (back to HSK) and Next character.
 * The count is derived from the check; nothing here is typed. Presentational only.
 */
import { Alert } from "@coji831/spine-react";
import { Button, CentredWords } from "shared/components";

import {
  correctStrokesCopy,
  DONE_LABEL,
  NEXT_CHARACTER_LABEL,
  RESULT_TONE_GOT_IT,
  RESULT_TONE_MISSED,
  SAVED_MESSAGE,
  SIGN_IN_TO_SAVE,
} from "../../constants/copy";
import type { CharacterFacts, GradeStatus, WriteOutcome } from "../../types";

export type WriteResultViewProps = {
  character: string;
  facts: CharacterFacts | undefined;
  outcome: WriteOutcome;
  signedIn: boolean;
  status: GradeStatus;
  errorMessage: string | null;
  onDone: () => void;
  onNext: () => void;
};

function outcomeMessage(outcome: WriteOutcome): string {
  if (outcome.kind === "strokes") return correctStrokesCopy(outcome.correct, outcome.total);
  return outcome.grade === "got_it" ? RESULT_TONE_GOT_IT : RESULT_TONE_MISSED;
}

export function WriteResultView({
  character,
  facts,
  outcome,
  signedIn,
  status,
  errorMessage,
  onDone,
  onNext,
}: WriteResultViewProps) {
  return (
    <>
      <Alert tone="neutral" title={outcomeMessage(outcome)} />

      <CentredWords lang="zh-Hans" className="font-5xl">
        {character}
      </CentredWords>
      {facts && (
        <CentredWords>
          {facts.pinyin} · {facts.meaning}
        </CentredWords>
      )}
      {!signedIn && <p className="font-sm text-secondary text-center m-0">{SIGN_IN_TO_SAVE}</p>}
      {status === "done" && (
        <p role="status" className="font-sm text-secondary text-center m-0">
          {SAVED_MESSAGE}
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="font-sm text-error m-0">
          {errorMessage}
        </p>
      )}

      <Button variant="secondary" onClick={onDone}>
        {DONE_LABEL}
      </Button>
      <Button variant="primary" onClick={onNext}>
        {NEXT_CHARACTER_LABEL}
      </Button>
    </>
  );
}
