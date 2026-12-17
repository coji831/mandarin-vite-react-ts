/**
 * @file apps/backend/src/modules/speech-scoring/services/attempt-response.ts
 * @description Maps a stored `ToneGateAttempt` result to the shared
 * `ToneGateAttemptResponse` union (Epic 31 / Story 31-3). `quotaState` is
 * included only when the stored row carries one.
 */
import type { ToneGateAttemptResponse, ToneScoreVerdict } from "@mandarin/shared-types";
import type { StoredScoringAttempt } from "../types/index.js";

export function toToneGateAttemptResponse(attempt: StoredScoringAttempt): ToneGateAttemptResponse {
  const quota =
    attempt.quotaState !== null && attempt.quotaState !== undefined
      ? { quotaState: attempt.quotaState }
      : {};
  // Scored statuses always carry a verdict; only `self_check` stores null.
  const verdict = attempt.verdict as ToneScoreVerdict;

  switch (attempt.status) {
    case "passed":
      return { status: "passed", verdict, ...quota };
    case "retry":
      return {
        status: "retry",
        verdict,
        failingPairs: attempt.failingPairs,
        ...quota,
      };
    case "self_check":
      return {
        status: "self_check",
        nextStep: attempt.nextStep ?? "",
        verdict: attempt.verdict ?? null,
        ...quota,
      };
    case "in_progress":
    default:
      return { status: "in_progress", verdict, ...quota };
  }
}
