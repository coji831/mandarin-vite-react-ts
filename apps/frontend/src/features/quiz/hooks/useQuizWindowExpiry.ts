/**
 * @file features/quiz/hooks/useQuizWindowExpiry.ts
 * @description Remembers which question's audio-first answer window expired (Epic 38 / Story 38-7). The cue unmounts
 *   on the FEEDBACK phase, so the session page keeps the index here and its persistent live region speaks the
 *   expiry announcement while that question is current.
 */
import { useState } from "react";

export interface UseQuizWindowExpiryResult {
  /** Index of the question whose window expired, or null. */
  expiredIndex: number | null;
  /** Records that the window of the question at `index` expired. */
  markExpired: (index: number) => void;
}

export function useQuizWindowExpiry(): UseQuizWindowExpiryResult {
  const [expiredIndex, setExpiredIndex] = useState<number | null>(null);
  return { expiredIndex, markExpired: setExpiredIndex };
}
