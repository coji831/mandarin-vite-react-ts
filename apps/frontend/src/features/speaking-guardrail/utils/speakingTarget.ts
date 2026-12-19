/**
 * @file utils/speakingTarget.ts
 * @description Client-side validation for the weekly speaking target (Epic 37
 * Story 37-7). Mirrors the server contract: an integer from the 120 floor to the
 * 1200 cap, so an out-of-range value never leaves the browser.
 */
import {
  SPEAKING_TARGET_FLOOR_MINUTES,
  SPEAKING_TARGET_MAX_MINUTES,
} from "@mandarin/shared-constants";

export type SpeakingTargetValidation = { ok: true; minutes: number } | { ok: false; error: string };

export const SPEAKING_TARGET_RANGE_ERROR = `Enter a whole number from ${SPEAKING_TARGET_FLOOR_MINUTES} to ${SPEAKING_TARGET_MAX_MINUTES} minutes.`;

export function validateSpeakingTarget(raw: string): SpeakingTargetValidation {
  const trimmed = raw.trim();
  const minutes = Number(trimmed);
  if (
    trimmed === "" ||
    !Number.isInteger(minutes) ||
    minutes < SPEAKING_TARGET_FLOOR_MINUTES ||
    minutes > SPEAKING_TARGET_MAX_MINUTES
  ) {
    return { ok: false, error: SPEAKING_TARGET_RANGE_ERROR };
  }
  return { ok: true, minutes };
}
