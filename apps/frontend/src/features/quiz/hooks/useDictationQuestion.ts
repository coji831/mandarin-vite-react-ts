/**
 * useDictationQuestion.ts
 * Listening dictation (Epic 26 §26.3.4) — the host state for DictationQuestion. Returns
 * the DictationQuestionView props. Playback is on demand only; nothing autoplays.
 */

import { useEffect, useRef, useState } from "react";
import { useAudioItemPlayback } from "shared/hooks";
import { useQuizSessionStore } from "../stores/quizSessionStore";

const INSTRUCTION = "Play the audio, then type what you hear. Tone numbers are fine (ma3).";

export function useDictationQuestion() {
  const questions = useQuizSessionStore((s) => s.questions);
  const currentIndex = useQuizSessionStore((s) => s.currentIndex);
  const submitAnswer = useQuizSessionStore((s) => s.submitAnswer);
  const question = questions[currentIndex];

  const [answer, setAnswer] = useState("");
  const [replayCount, setReplayCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { play, isPlaying, isLoading, error } = useAudioItemPlayback();

  useEffect(() => {
    setAnswer("");
    setReplayCount(0);
    setSubmitting(false);
    headingRef.current?.focus();
  }, [currentIndex]);

  const glyph = question?.character ?? question?.audioKey ?? "";

  return {
    instruction: INSTRUCTION,
    fieldLabel: "Your transcription",
    answer,
    onAnswerChange: setAnswer,
    onSubmit: () => {
      if (!answer.trim() || submitting) return;
      setSubmitting(true);
      void submitAnswer(answer.trim(), 0).finally(() => setSubmitting(false));
    },
    playing: isPlaying || isLoading,
    replayCount,
    onReplay: () => {
      if (!glyph || isPlaying || isLoading) return;
      play(glyph);
      setReplayCount((count) => count + 1);
    },
    submitting,
    locked: submitting,
    audioError: error ? "The audio did not play. Press Replay to try again." : null,
    empty: !question,
    headingRef,
  };
}
