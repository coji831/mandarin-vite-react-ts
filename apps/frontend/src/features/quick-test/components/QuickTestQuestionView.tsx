/**
 * @file features/quick-test/components/QuickTestQuestionView.tsx
 * @description Presentational quick test step (Epic 55 / Story 55-14; `quick-question` frame, Focus `detail`). One of
 * ten questions: "Step n of 10", a Progress bar, the word as the heading, a RadioGroup of meanings, and Next (or "See
 * result" on the last step). Close returns to HSK. States: question, answer selected, last step, submitting, save
 * failed (Alert with a retry that submits again), offline (Alert; submit blocked on the last step).
 */
import { Alert, Button, Progress, RadioGroup, Stack } from "@coji831/spine-react";
import type { QuickTestQuestion } from "@mandarin/shared-types";
import { QUICK_TEST_OFFLINE, QUICK_TEST_SAVE_ERROR } from "../constants";
import type { QuickTestSubmitStatus } from "../hooks";

export interface QuickTestQuestionViewProps {
  question: QuickTestQuestion;
  index: number;
  total: number;
  selectedOptionId: string | null;
  isLast: boolean;
  submitStatus: QuickTestSubmitStatus;
  online: boolean;
  nextDisabled: boolean;
  onSelect: (optionId: string) => void;
  onNext: () => void;
  onClose: () => void;
}

export function QuickTestQuestionView({
  question,
  index,
  total,
  selectedOptionId,
  isLast,
  submitStatus,
  online,
  nextDisabled,
  onSelect,
  onNext,
  onClose,
}: QuickTestQuestionViewProps) {
  const submitting = submitStatus === "submitting";
  const options = question.options.map((option) => ({
    value: option.id,
    label: option.meaning,
    disabled: submitting,
  }));

  return (
    <Stack gap="md">
      {!online && isLast ? <Alert tone="warn" title={QUICK_TEST_OFFLINE} /> : null}
      {submitStatus === "error" ? (
        <Alert
          tone="error"
          title={QUICK_TEST_SAVE_ERROR}
          action={{ label: "Try again", onClick: onNext }}
        />
      ) : null}

      <Stack direction="row" gap="sm" justify="between" align="center" wrap>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        <span className="font-sm text-secondary">
          Step {index + 1} of {total}
        </span>
      </Stack>

      <Progress
        value={Math.round(((index + 1) / total) * 100)}
        label={`${index + 1} of ${total}`}
        aria-label="Quick test progress"
      />

      <p className="font-sm text-secondary m-0">{question.pinyin}</p>
      <RadioGroup
        name={`quick-test-${question.id}`}
        label="Choose the meaning"
        layout="vertical"
        options={options}
        value={selectedOptionId}
        onChange={onSelect}
      />

      <Stack direction="row" gap="sm" justify="end" wrap>
        <Button variant="primary" onClick={onNext} disabled={nextDisabled} loading={submitting}>
          {isLast ? "See result" : "Next"}
        </Button>
      </Stack>
    </Stack>
  );
}
