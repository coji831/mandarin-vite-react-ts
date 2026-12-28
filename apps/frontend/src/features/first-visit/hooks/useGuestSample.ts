/**
 * @file features/first-visit/hooks/useGuestSample.ts
 * @description State of the guest sample (Epic 52 / Story 52-5): one word (card, answer, sentence) and a summary. Nothing
 *   is written until Finish, so Close part way keeps nothing. "Skip this" goes to the sentence with no rating. No request
 *   carries the rating; the record keeps it for the carry step (52-6). A finished sample on this device sets `alreadyDone`.
 */
import { useCallback, useState } from "react";
import type { Rating } from "../../review/types";
import { GUEST_SAMPLE } from "../constants";
import { writeGuestSample } from "../services/guestSampleStorage";
import { useGuestSampleDone } from "./useGuestSampleDone";

export type GuestSampleStep = "front" | "answer" | "read" | "summary";

export interface UseGuestSampleResult {
  /** True when this device already finished the sample: the screen should show guest Today's done state. */
  alreadyDone: boolean;
  step: GuestSampleStep;
  meaningShown: boolean;
  showAnswer: () => void;
  /** "Again" or "Good" on the answer: keeps the rating and goes to the sentence. */
  rate: (rating: Rating) => void;
  /** "Skip this" on the card: goes to the sentence with no rating. */
  skip: () => void;
  toggleMeaning: () => void;
  /** "Finish" on the sentence: saves the record once and shows the summary. */
  finish: () => void;
}

export function useGuestSample(): UseGuestSampleResult {
  const alreadyDone = useGuestSampleDone();
  const [step, setStep] = useState<GuestSampleStep>("front");
  const [rating, setRating] = useState<Rating | null>(null);
  const [meaningShown, setMeaningShown] = useState(false);

  const showAnswer = useCallback(() => setStep("answer"), []);

  const rate = useCallback((next: Rating) => {
    setRating(next);
    setStep("read");
  }, []);

  const skip = useCallback(() => {
    setRating(null);
    setStep("read");
  }, []);

  const toggleMeaning = useCallback(() => setMeaningShown((shown) => !shown), []);

  const finish = useCallback(() => {
    writeGuestSample({
      word: GUEST_SAMPLE.word,
      rating,
      doneAt: new Date().toISOString(),
    });
    setStep("summary");
  }, [rating]);

  return { alreadyDone, step, meaningShown, showAnswer, rate, skip, toggleMeaning, finish };
}
