/**
 * @file features/exam-prep/hooks/useExamMock.ts
 * @description Timed whole-mock state (Epic 46 / Story 46-7; Epic 55 / Story 55-12). Reads the mock, answers and
 * deadline from the session store. The clock is `timeLimitSeconds` from the start response (one clock for 40 items).
 *
 *   - The countdown is derived from the stored deadline once a second, so a throttled tab catches up on return.
 *   - At zero the mock autosubmits once with the answers given; `timeUp` is an explicit state the page announces.
 *   - Submit goes through the service (never `apiClient`). While offline the submit is disabled, the answers are
 *     kept, and a time-up autosubmit waits for the connection and then sends.
 *   - A failed submit keeps the answers and shows `error`; `submit` retries.
 *   - A listening item can switch to its text prompt: "Can't listen now" or a failed audio play. The switch is local
 *     to the item and does not change the answer.
 *   - `abandon` clears the mock and its answers; the leave confirm calls it before the learner leaves.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "features/auth";
import { useOnlineStatus } from "features/audio-first";
import { submitMock } from "../services";
import { answersFor, useExamSessionStore } from "../stores";
import type { ExamItem, MockExam } from "../types";

export type ExamSubmitStatus = "idle" | "submitting" | "error" | "done";

export interface UseExamMockResult {
  mock: MockExam | null;
  item: ExamItem | null;
  index: number;
  total: number;
  secondsLeft: number;
  timeUp: boolean;
  selectedOptionId: string | null;
  answeredCount: number;
  online: boolean;
  submitStatus: ExamSubmitStatus;
  /** True while Submit must not be used: offline or already sending. */
  submitDisabled: boolean;
  isLast: boolean;
  /** True when the current listening item shows its text prompt instead of audio. */
  textOnly: boolean;
  select: (optionId: string) => void;
  next: () => void;
  submit: () => void;
  /** "Can't listen now", or a failed audio play: the current item shows its text. */
  switchToText: () => void;
  /** Clears the mock and its answers. */
  abandon: () => void;
}

function secondsUntil(deadline: number | null, now: number): number {
  if (deadline === null) return 0;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function useExamMock(): UseExamMockResult {
  const { isAuthenticated } = useAuth();
  const online = useOnlineStatus();
  const { mock, answers, index, deadline } = useExamSessionStore();
  const selectAnswer = useExamSessionStore((s) => s.select);
  const goTo = useExamSessionStore((s) => s.goTo);
  const finish = useExamSessionStore((s) => s.finish);
  const reset = useExamSessionStore((s) => s.reset);
  const [now, setNow] = useState(() => Date.now());
  const [submitStatus, setSubmitStatus] = useState<ExamSubmitStatus>("idle");
  const [textItemIds, setTextItemIds] = useState<Record<string, true>>({});
  const sending = useRef(false);

  useEffect(() => {
    if (!mock || deadline === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [mock, deadline]);

  const secondsLeft = secondsUntil(deadline, now);
  const timeUp = mock !== null && deadline !== null && secondsLeft <= 0;

  const submit = useCallback(async () => {
    if (!mock || sending.current || !online) return;
    sending.current = true;
    setSubmitStatus("submitting");
    try {
      const score = await submitMock(
        { level: mock.level, seed: mock.seed },
        answersFor(mock, useExamSessionStore.getState().answers),
      );
      finish(score, new Date().toISOString(), !isAuthenticated);
      setSubmitStatus("done");
    } catch {
      setSubmitStatus("error");
    } finally {
      sending.current = false;
    }
  }, [mock, online, finish, isAuthenticated]);

  // Autosubmit at zero; offline it waits, and fires once the connection returns.
  useEffect(() => {
    if (timeUp && online && submitStatus === "idle") void submit();
  }, [timeUp, online, submitStatus, submit]);

  const total = mock?.items.length ?? 0;
  const item = mock?.items[index] ?? null;
  const textOnly =
    item !== null && item.prompt.kind === "audio" && textItemIds[item.itemId] === true;
  const itemId = item?.itemId ?? null;
  const switchToText = useCallback(() => {
    if (itemId) setTextItemIds((ids) => ({ ...ids, [itemId]: true }));
  }, [itemId]);

  return {
    mock,
    item,
    index,
    total,
    secondsLeft,
    timeUp,
    selectedOptionId: item ? (answers[item.itemId] ?? null) : null,
    answeredCount: Object.keys(answers).length,
    online,
    submitStatus,
    submitDisabled: !online || submitStatus === "submitting" || submitStatus === "done",
    isLast: index >= total - 1,
    textOnly,
    select: (optionId) => {
      if (item && !timeUp && submitStatus !== "done") selectAnswer(item.itemId, optionId);
    },
    next: () => goTo(Math.min(index + 1, Math.max(total - 1, 0))),
    submit: () => void submit(),
    switchToText,
    abandon: () => reset(),
  };
}
