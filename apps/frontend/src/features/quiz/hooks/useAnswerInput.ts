/**
 * useAnswerInput.ts
 * Phase 1 Gate Quiz — Local pinyin + tone state for AnswerInput with a debounced auto-submit.
 */

import { useEffect, useState } from "react";
import { useQuizSessionStore } from "../stores/quizSessionStore";

export interface UseAnswerInputResult {
  pinyin: string;
  tone: number;
  setPinyin: (value: string) => void;
  setTone: (value: number) => void;
}

/** Holds the answer being typed; submits 500 ms after both pinyin and tone are filled. */
export function useAnswerInput(): UseAnswerInputResult {
  const [pinyin, setPinyin] = useState("");
  const [tone, setTone] = useState(-1);
  const submitAnswer = useQuizSessionStore((s) => s.submitAnswer);

  useEffect(() => {
    if (pinyin.trim() && tone >= 0) {
      const timer = setTimeout(() => {
        submitAnswer(pinyin.trim().toLowerCase(), tone);
        setPinyin("");
        setTone(-1);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [pinyin, tone, submitAnswer]);

  return { pinyin, tone, setPinyin, setTone };
}
