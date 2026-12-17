/**
 * @file apps/backend/src/modules/speech-scoring/services/attempt-response.ts
 * @description Maps a stored `ToneGateAttempt` result to the shared
 * `ToneGateAttemptResponse` union (Epic 31 / Story 31-3). `quotaState` is
 * included only when the stored row carries one.
 */
import type { ToneGateAttemptResponse } from "@mandarin/shared-types";
import type { StoredScoringAttempt } from "../types/index.js";

export function toToneGateAttemptResponse(attempt: StoredScoringAttempt): ToneGateAttemptResponse {
  const quota =
    attempt.quotaState !== null && attempt.quotaState !== undefined
      ? { quotaState: attempt.quotaState }
      : {};

  switch (attempt.status) {
    case "passed":
      return { status: "passed", verdict: attempt.verdict, ...quota };
    case "retry":
      return {
        status: "retry",
        verdict: attempt.verdict,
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
      return { status: "in_progress", verdict: attempt.verdict, ...quota };
  }
}
