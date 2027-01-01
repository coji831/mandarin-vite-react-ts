/**
 * useComprehensionQuestion.ts
 * Comprehension question (Epic 35 / Story 35-12, D9) — answer, submit guard and focus state
 * for ComprehensionQuestionView. Typed correctness is server-graded; the store replaces the
 * optimistic verdict with the server's.
 */

import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useHanzi } from "shared/hooks";
import { useQuizSessionStore } from "../stores/quizSessionStore";
import { isComposingKey } from "../components/formats/keyGuard";

export function useComprehensionQuestion() {
  const questions = useQuizSessionStore((s) => s.questions);
  const currentIndex = useQuizSessionStore((s) => s.currentIndex);
  const submitAnswer = useQuizSessionStore((s) => s.submitAnswer);
  const error = useQuizSessionStore((s) => s.error);
  const question = questions[currentIndex];

  const { text, answer: toGraded, lang } = useHanzi();

  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fieldId = useId();

  useEffect(() => {
    setAnswer("");
    setSubmitting(false);
    headingRef.current?.focus();
  }, [currentIndex, question?.id]);

  const isLocked = submitting;
  const canCommit = answer.trim().length > 0 && !isLocked;
  const prompt = question?.question ?? question?.prompt ?? "Answer the comprehension question";
  const sentence = question?.sentence ?? question?.chinese ?? "";

  const commit = () => {
    if (!canCommit || !question) return;
    setSubmitting(true);
    const expected =
      question.acceptedAnswers ?? (question.correctAnswer ? [question.correctAnswer] : []);
    void submitAnswer(toGraded(answer.trim(), expected), 0).finally(() => setSubmitting(false));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || isComposingKey(event)) return;
    event.preventDefault();
    commit();
  };

  return {
    question,
    text,
    lang,
    error,
    answer,
    setAnswer,
    submitting,
    isLocked,
    canCommit,
    prompt,
    sentence,
    commit,
    handleKeyDown,
    headingRef,
    fieldId,
  };
}
