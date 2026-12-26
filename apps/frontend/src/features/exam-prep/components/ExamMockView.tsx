/**
 * @file features/exam-prep/components/ExamMockView.tsx
 * @description Presentational timed-mock body (Epic 46 / Story 46-7; `detail` archetype, Focus). One item at a time:
 * the prompt (reading text, or a Play button for listening), a RadioGroup of choices, ghost Back and a primary
 * Next/Submit. Props only: the clock, answers and submit live in `useExamMock`.
 *
 * Accessibility: the choices are native radios (arrow keys, Space); a polite live region announces progress, the
 * explicit time-up state and the autosubmit (WCAG 4.1.3); the countdown carries a state word, not only colour.
 * Offline: Submit is disabled, answers are kept and the reason is stated in text.
 */
import { Alert, Box, Button, RadioGroup, Stack } from "@coji831/spine-react";
import { useHanzi } from "shared/hooks";
import { EXAM_OFFLINE_MESSAGE } from "../constants";
import type { ExamSubmitStatus } from "../hooks";
import { examAnnouncement } from "./examLogic";
import type { ExamItem } from "../types";

export interface ExamMockViewProps {
  item: ExamItem;
  index: number;
  total: number;
  answeredCount: number;
  selectedOptionId: string | null;
  timeUp: boolean;
  online: boolean;
  isLast: boolean;
  submitStatus: ExamSubmitStatus;
  submitDisabled: boolean;
  onSelect: (optionId: string) => void;
  onNext: () => void;
  onBack: () => void;
  onSubmit: () => void;
  /** Plays a listening prompt (the page wires `POST /v1/tts`). */
  onPlayAudio: (text: string) => void;
}

export function ExamMockView({
  item,
  index,
  total,
  answeredCount,
  selectedOptionId,
  timeUp,
  online,
  isLast,
  submitStatus,
  submitDisabled,
  onSelect,
  onNext,
  onBack,
  onSubmit,
  onPlayAudio,
}: ExamMockViewProps) {
  const { text, lang } = useHanzi();
  const locked = timeUp || submitStatus === "submitting" || submitStatus === "done";
  const options = item.options.map((option) => ({
    value: option.id,
    label: text(option.text),
    disabled: locked,
  }));
  const showSubmit = isLast || timeUp;

  return (
    <Stack gap="md">
      <p role="status" aria-live="polite" data-testid="exam-live-region">
        {examAnnouncement(timeUp, submitStatus, online)}
      </p>
      {!online ? <Alert tone="warn" title={EXAM_OFFLINE_MESSAGE} /> : null}
      {submitStatus === "error" ? (
        <Alert
          tone="error"
          title="We could not submit your answers. Your answers are kept."
          action={{ label: "Try again", onClick: onSubmit }}
        />
      ) : null}

      <Box as="section" variant="card" padding="md" radius="lg" aria-label="Question">
        <Stack gap="md">
          <p className="font-sm text-secondary">
            Question {index + 1} of {total}. {answeredCount} answered.
          </p>
          {item.prompt.kind === "audio" ? (
            <Button
              variant="secondary"
              disabled={locked}
              onClick={() => onPlayAudio(item.prompt.text)}
            >
              Play audio
            </Button>
          ) : (
            <p lang={lang ?? "zh"} className="font-3xl">
              {text(item.prompt.text)}
            </p>
          )}
          <RadioGroup
            name={`exam-item-${item.itemId}`}
            label={
              item.prompt.kind === "audio" ? "Choose the pinyin you heard" : "Choose the meaning"
            }
            layout="vertical"
            options={options}
            value={selectedOptionId}
            onChange={onSelect}
          />
          <Stack direction="row" gap="sm" justify="between" wrap>
            <Button variant="ghost" onClick={onBack} disabled={index === 0 || locked}>
              Back
            </Button>
            {showSubmit ? (
              <Button
                variant="primary"
                onClick={onSubmit}
                disabled={submitDisabled}
                loading={submitStatus === "submitting"}
              >
                Submit
              </Button>
            ) : (
              <Button variant="primary" onClick={onNext}>
                Next
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>
    </Stack>
  );
}
