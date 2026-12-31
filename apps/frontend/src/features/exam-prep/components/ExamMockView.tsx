/**
 * @file features/exam-prep/components/ExamMockView.tsx
 * @description Presentational whole-mock question body (Epic 46 / Story 46-7; Epic 55 / Story 55-12; `detail`
 * archetype, Focus). One of 40 items at a time: a Progress bar with "Question n of 40", the countdown, the prompt
 * (reading text, or a Play button for listening, or its text fallback), a RadioGroup of choices, "Can't listen now"
 * on listening items, and a primary Next, or "See results" on the last step. "Close" opens the leave confirm, a
 * spine Modal with "Keep going" (initial focus) and "Leave".
 *
 * The countdown sits in the Focus region of this body. That placement is temporary: AppTopBar has no timer slot, and a
 * spine issue tracks moving it there. Accessibility: the choices are native radios; a polite live region announces
 * the time-up state and the submit (WCAG 4.1.3); the countdown carries a state word, not only colour; focus returns
 * to Close when the confirm closes.
 */
import { useEffect, useRef } from "react";
import { Alert, Box, Button, Modal, Progress, RadioGroup, Stack } from "@coji831/spine-react";
import { CountdownTimer } from "shared/components";
import { useHanzi } from "shared/hooks";
import { EXAM_LEAVE_COPY, EXAM_LEAVE_TITLE, EXAM_OFFLINE_MESSAGE } from "../constants";
import type { ExamSubmitStatus } from "../hooks";
import { examAnnouncement } from "./examLogic";
import type { ExamItem } from "../types";

export interface ExamMockViewProps {
  item: ExamItem;
  index: number;
  total: number;
  secondsLeft: number;
  selectedOptionId: string | null;
  timeUp: boolean;
  /** True when the listening item shows its text prompt instead of audio. */
  textOnly: boolean;
  online: boolean;
  isLast: boolean;
  submitStatus: ExamSubmitStatus;
  submitDisabled: boolean;
  leaveOpen: boolean;
  onSelect: (optionId: string) => void;
  onNext: () => void;
  onSubmit: () => void;
  /** Plays a listening prompt (the page wires `POST /v1/tts`). */
  onPlayAudio: (text: string) => void;
  onSwitchToText: () => void;
  onOpenLeave: () => void;
  onKeepGoing: () => void;
  onLeave: () => void;
}

export function ExamMockView({
  item,
  index,
  total,
  secondsLeft,
  selectedOptionId,
  timeUp,
  textOnly,
  online,
  isLast,
  submitStatus,
  submitDisabled,
  leaveOpen,
  onSelect,
  onNext,
  onSubmit,
  onPlayAudio,
  onSwitchToText,
  onOpenLeave,
  onKeepGoing,
  onLeave,
}: ExamMockViewProps) {
  const { text, lang } = useHanzi();
  const closeRef = useRef<HTMLButtonElement>(null);
  const keepGoingRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Focus returns to the Close trigger once the confirm closes (Keep going or Escape).
  useEffect(() => {
    if (wasOpen.current && !leaveOpen) closeRef.current?.focus();
    wasOpen.current = leaveOpen;
  }, [leaveOpen]);

  const locked = timeUp || submitStatus === "submitting" || submitStatus === "done";
  const options = item.options.map((option) => ({
    value: option.id,
    label: text(option.text),
    disabled: locked,
  }));
  const showSubmit = isLast || timeUp;
  const isListening = item.prompt.kind === "audio";
  const showAudio = isListening && !textOnly;
  const answered = selectedOptionId !== null;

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

      <Stack direction="row" gap="sm" justify="between" align="center" wrap>
        <Button ref={closeRef} variant="secondary" onClick={onOpenLeave}>
          Close
        </Button>
        <CountdownTimer seconds={secondsLeft} />
      </Stack>

      <Stack gap="xs">
        <span className="font-sm text-secondary">
          Question {index + 1} of {total}. {answered ? "Answered." : "Not answered yet."}
        </span>
        <Progress
          value={Math.round(((index + 1) / total) * 100)}
          label={`${index + 1} of ${total}`}
          aria-label="Mock progress"
        />
      </Stack>

      <Box as="section" variant="card" padding="md" radius="lg" aria-label="Question">
        <Stack gap="md">
          {showAudio ? (
            <Stack direction="row" gap="sm" wrap>
              <Button
                variant="secondary"
                disabled={locked}
                onClick={() => onPlayAudio(item.prompt.text)}
              >
                Play
              </Button>
              <Button variant="secondary" disabled={locked} onClick={onSwitchToText}>
                Can&apos;t listen now
              </Button>
            </Stack>
          ) : (
            <p lang={lang ?? "zh"} className="font-3xl">
              {text(item.prompt.text)}
            </p>
          )}
          <RadioGroup
            name={`exam-item-${item.itemId}`}
            label={isListening ? "Listen and choose the meaning" : "Choose the meaning"}
            layout="vertical"
            options={options}
            value={selectedOptionId}
            onChange={onSelect}
          />
          <Stack direction="row" gap="sm" justify="end" wrap>
            {showSubmit ? (
              <Button
                variant="primary"
                onClick={onSubmit}
                disabled={submitDisabled}
                loading={submitStatus === "submitting"}
              >
                See results
              </Button>
            ) : (
              <Button variant="primary" onClick={onNext}>
                Next
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>

      <Modal
        isOpen={leaveOpen}
        onClose={onKeepGoing}
        title={EXAM_LEAVE_TITLE}
        size="sm"
        initialFocusRef={keepGoingRef}
        footer={
          <Stack direction="row" gap="sm" justify="end" wrap>
            <Button ref={keepGoingRef} variant="primary" onClick={onKeepGoing}>
              Keep going
            </Button>
            <Button variant="secondary" onClick={onLeave}>
              Leave
            </Button>
          </Stack>
        }
      >
        <p className="m-0">{EXAM_LEAVE_COPY}</p>
      </Modal>
    </Stack>
  );
}
