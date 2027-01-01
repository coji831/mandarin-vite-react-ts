/**
 * useClozeQuestion.ts
 * Cloze surface (Epic 26 §26.3.2) — the host state for ClozeQuestion. Returns the
 * ClozeQuestionView props: the chosen token, the submit guard and the sentence split.
 */

import { useEffect, useRef, useState } from "react";
import { useQuizSessionStore } from "../stores/quizSessionStore";

export function useClozeQuestion() {
  const questions = useQuizSessionStore((s) => s.questions);
  const currentIndex = useQuizSessionStore((s) => s.currentIndex);
  const submitAnswer = useQuizSessionStore((s) => s.submitAnswer);
  const question = questions[currentIndex];

  const [selected, setSelected] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setSelected(null);
    setSubmitting(false);
    headingRef.current?.focus();
  }, [currentIndex]);

  const segments = question?.segments ?? [];
  const blankIndex = question?.blankIndex ?? segments.findIndex((segment) => segment.blank);
  const options = (question?.options ?? []).map((option) => ({
    value: option.glyph,
    label: `${option.glyph} — ${option.meaning}`,
  }));
  const hasBlank = blankIndex >= 0 && segments.length > blankIndex;

  return {
    patternName: question?.patternName ?? "",
    gloss: question?.english ?? "",
    sentenceBefore: hasBlank
      ? segments
          .slice(0, blankIndex)
          .map((s) => s.text)
          .join("")
      : "",
    sentenceAfter: hasBlank
      ? segments
          .slice(blankIndex + 1)
          .map((s) => s.text)
          .join("")
      : "",
    options,
    selected,
    onSelect: setSelected,
    onSubmit: () => {
      if (selected === null || submitting) return;
      setSubmitting(true);
      void submitAnswer(selected, 0).finally(() => setSubmitting(false));
    },
    submitting,
    locked: submitting,
    empty: !question || !hasBlank || options.length === 0,
    headingRef,
  };
}
