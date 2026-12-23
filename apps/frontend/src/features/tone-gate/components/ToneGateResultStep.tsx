/**
 * @file features/tone-gate/components/ToneGateResultStep.tsx
 * @description Step 4 of the tone-gate wizard: the server-driven result
 * (Epic 31 Story 31-8; design gate 2026-12-14).
 *
 *   - pass       → `Box variant="pass"` + check icon + text (server-confirmed).
 *   - retry      → `Box variant="fail"` + cross icon + text + the failing pairs
 *                  named in `Card`s (pair text, id, tone pattern).
 *   - in_progress → the final drill is not yet a pass: `Empty` with guidance and
 *                  a working action that returns the learner to that drill — never
 *                  the confirm-pass dead end.
 *   - self_check → guest 4th-attempt / quota-exhausted: `Empty` with the
 *                  server's next step in the description and the review action
 *                  in the action slot (no pass, no token, no queue).
 *   - error      → `ErrorScreen` with retry (never a pass).
 *
 * Colour is never the sole signal: every outcome has an icon plus text.
 */
import { Box, Card, Empty } from "@coji831/spine-react";
import { Button, ErrorScreen, Icon } from "shared/components";
import { useHanzi } from "shared/hooks";
import {
  CONFIRM_PASS_FALLBACK,
  CONFIRM_PASS_TITLE,
  FAIL_DESCRIPTION,
  FAIL_TITLE,
  IN_PROGRESS_DESCRIPTION,
  IN_PROGRESS_TITLE,
  PASS_DESCRIPTION,
  PASS_TITLE,
  RETRY_LAST_DRILL_LABEL,
  REVIEW_TONE_PAIRS_LABEL,
  SELF_CHECK_DEFAULT_DESCRIPTION,
  SELF_CHECK_TITLE,
  TRY_AGAIN_LABEL,
} from "../constants";
import type { ToneGateOutcome } from "../types";

export type ToneGateResultStepProps = {
  outcome: ToneGateOutcome | null;
  selfCheckNextStep: string | null;
  onReviewTonePairs: () => void;
  onRetryDrills: () => void;
  onConfirmPassRetry: () => void;
};

export function ToneGateResultStep({
  outcome,
  selfCheckNextStep,
  onReviewTonePairs,
  onRetryDrills,
  onConfirmPassRetry,
}: ToneGateResultStepProps) {
  const { text } = useHanzi();

  if (outcome?.status === "passed") {
    return (
      <Box variant="pass" padding="lg" className="flex-col gap-sm">
        <div className="flex items-center gap-sm flex-wrap">
          <Icon name="check" aria-hidden />
          <p className="font-md fw-600 text-primary m-0">{PASS_TITLE}</p>
        </div>
        <p className="font-sm text-secondary m-0">{PASS_DESCRIPTION}</p>
      </Box>
    );
  }

  if (outcome?.status === "retry") {
    return (
      <div className="flex-col gap-md">
        <Box variant="fail" padding="lg" className="flex-col gap-xs">
          <div className="flex items-center gap-sm flex-wrap">
            <Icon name="cross" aria-hidden />
            <p className="font-md fw-600 text-primary m-0">{FAIL_TITLE}</p>
          </div>
          <p className="font-sm text-secondary m-0">{FAIL_DESCRIPTION}</p>
        </Box>
        <div className="flex-col gap-sm">
          {outcome.failingPairs.map((pair) => (
            <Card
              key={pair.id}
              title={text(pair.pairText)}
              subtitle={`Pair ${pair.id}`}
              supportingText={`Tone pattern ${pair.tonePattern}`}
              badge={pair.tonePattern}
            />
          ))}
        </div>
      </div>
    );
  }

  if (outcome?.status === "in_progress") {
    return (
      <Empty
        title={IN_PROGRESS_TITLE}
        description={IN_PROGRESS_DESCRIPTION}
        action={
          <Button variant="secondary" onClick={onRetryDrills}>
            {RETRY_LAST_DRILL_LABEL}
          </Button>
        }
      />
    );
  }

  if (outcome?.status === "self_check") {
    // The server's next step lives in the Empty action slot; the action is a
    // local review path — never a pass, token or queue.
    return (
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
    );
  }

  if (outcome?.status === "error") {
    return (
      <ErrorScreen
        title={CONFIRM_PASS_TITLE}
        error={outcome.message}
        onRetry={onConfirmPassRetry}
      />
    );
  }

  return (
    <Empty
      title={CONFIRM_PASS_TITLE}
      description={CONFIRM_PASS_FALLBACK}
      action={
        <Button variant="secondary" onClick={onConfirmPassRetry}>
          {TRY_AGAIN_LABEL}
        </Button>
      }
    />
  );
}
