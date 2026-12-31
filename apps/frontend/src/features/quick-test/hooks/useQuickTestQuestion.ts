/**
 * @file features/quick-test/hooks/useQuickTestQuestion.ts
 * @description Question-step state (Epic 55 / Story 55-14). Next moves to the next step. On the last step:
 *   - a guest completes the test without a request and goes to the result, which asks them to sign in;
 *   - a signed-in learner submits all ten answers. Success stores the result and calls `onDone`; a failure keeps the
 *     answers and shows the save error, retried by calling `submit` again.
 * Offline, a signed-in submit is blocked. The page is never shown without loaded questions; the page redirects.
 */
import { useCallback, useMemo, useState } from "react";
import { useAuth } from "features/auth";
import { useOnlineStatus } from "features/audio-first";
import type { QuickTestQuestion } from "@mandarin/shared-types";
import { answersFor, submitQuickTest } from "../services";
import { useQuickTestStore } from "../stores";

export type QuickTestSubmitStatus = "idle" | "submitting" | "error";

export interface UseQuickTestQuestionResult {
  question: QuickTestQuestion;
  index: number;
  total: number;
  selectedOptionId: string | null;
  isLast: boolean;
  submitStatus: QuickTestSubmitStatus;
  online: boolean;
  /** Next is disabled until the step has an answer, and on the last step until the sign-in state is known. */
  nextDisabled: boolean;
  onSelect: (optionId: string) => void;
  onNext: () => void;
}

export function useQuickTestQuestion(
  question: QuickTestQuestion,
  onDone: () => void,
): UseQuickTestQuestionResult {
  const online = useOnlineStatus();
  const { isAuthenticated, isLoading } = useAuth();
  const storedQuestions = useQuickTestStore((s) => s.questions);
  const questions = useMemo(() => storedQuestions ?? [], [storedQuestions]);
  const answers = useQuickTestStore((s) => s.answers);
  const index = useQuickTestStore((s) => s.index);
  const select = useQuickTestStore((s) => s.select);
  const goTo = useQuickTestStore((s) => s.goTo);
  const complete = useQuickTestStore((s) => s.complete);
  const [submitStatus, setSubmitStatus] = useState<QuickTestSubmitStatus>("idle");

  const total = questions.length;
  const isLast = index === total - 1;
  const selectedOptionId = answers[question.id] ?? null;

  const submit = useCallback(async () => {
    setSubmitStatus("submitting");
    try {
      const result = await submitQuickTest(answersFor(questions, answers));
      complete(result);
      setSubmitStatus("idle");
      onDone();
    } catch {
      setSubmitStatus("error");
    }
  }, [questions, answers, complete, onDone]);

  const onNext = useCallback(() => {
    if (!isLast) {
      goTo(index + 1);
      return;
    }
    if (!isAuthenticated) {
      complete(null);
      onDone();
      return;
    }
    void submit();
  }, [isLast, isAuthenticated, goTo, index, complete, onDone, submit]);

  const submitBlocked = isLast && isAuthenticated && !online;
  const nextDisabled =
    selectedOptionId === null ||
    submitStatus === "submitting" ||
    submitBlocked ||
    (isLast && isLoading);

  return {
    question,
    index,
    total,
    selectedOptionId,
    isLast,
    submitStatus,
    online,
    nextDisabled,
    onSelect: (optionId) => select(question.id, optionId),
    onNext,
  };
}
