/**
 * @file apps/backend/src/modules/telemetry/services/guardrailCompliance.ts
 * @description Epic 47 / Story 47-6: speaking guardrail compliance (pure, no I/O, no clock).
 *
 * Two measures over plain fixture records of the two Epic 37 guardrail events:
 *
 * - Weekly speaking minutes against the per-learner target. The minutes are the sum of
 *   `speaking_session_logged` payload minutes in the ISO week (UTC, Monday start) that contains
 *   `weekOf`. The target is `resolveSpeakingTargetMinutes(weeklyStudyHours)`: the 120-minute floor
 *   when `weeklyStudyHours` is unset, otherwise hours times 60, clamped to [floor, cap].
 * - The two-consecutive-zero-output-week flag. A week is zero-output when the learner logged no
 *   speaking minutes in it. The count is the run of zero-output completed weeks ending at the most
 *   recent completed week before `asOf`. The flag is raised when the run reaches
 *   `ZERO_OUTPUT_WEEKS_TO_FLAG`. `speaking_zero_output_flagged` rows are counted separately as the
 *   emitter's own record of raised flags.
 *
 * Only the two Epic 37 event names are read (members of the `ActivityEvent` union; no new name).
 * Empty input returns 0 with `insufficient: true`, never an error (the 47 empty-input rule).
 *
 * Open question (Epic 37 owns the emitter, not this module): the zero-output flag is emitted from
 * the request path (`SpeakingGuardrailService.getStatus`) in the current code, not from a cron.
 * This module reads fixtures either way; the question affects only the test fixtures' timing.
 */

import { TAXONOMY_ONLY_EVENT_NAME } from "@mandarin/shared-types";
import {
  SPEAKING_TARGET_FLOOR_MINUTES,
  SPEAKING_TARGET_MAX_MINUTES,
} from "@mandarin/shared-constants";
import { MILLIS_PER_DAY } from "./week2Retention.js";

/** Event whose minutes are the numerator of the weekly speaking total. */
export const SPEAKING_SESSION_EVENT_TYPE = TAXONOMY_ONLY_EVENT_NAME.speakingSessionLogged;

/** Event the Epic 37 emitter writes when the zero-output flag is raised. */
export const ZERO_OUTPUT_FLAG_EVENT_TYPE = TAXONOMY_ONLY_EVENT_NAME.speakingZeroOutputFlagged;

/** Default weekly speaking target: the 120-minute (2 h) floor. */
export const GUARDRAIL_DEFAULT_TARGET_MINUTES = SPEAKING_TARGET_FLOOR_MINUTES;

/** Upper bound on a resolved weekly speaking target. */
export const GUARDRAIL_TARGET_MAX_MINUTES = SPEAKING_TARGET_MAX_MINUTES;

/** Minutes in one hour, used to convert `weeklyStudyHours` into a target. */
export const MINUTES_PER_HOUR = 60;

/** Consecutive zero-output completed weeks that raise the flag. */
export const ZERO_OUTPUT_WEEKS_TO_FLAG = 2;

/** Longest zero-output run the metric counts; bounds the walk over history (one year of weeks). */
export const ZERO_OUTPUT_LOOKBACK_WEEKS = 52;

/** Days in one ISO week. */
export const DAYS_PER_WEEK = 7;

/** Milliseconds in one ISO week. */
export const MILLIS_PER_WEEK = DAYS_PER_WEEK * MILLIS_PER_DAY;

/** 1970-01-05T00:00:00Z, the first Monday after the epoch; week indices count from it. */
export const EPOCH_MONDAY_UTC_MS = Date.UTC(1970, 0, 5);

/** The two Epic 37 guardrail event names this module reads. */
export type GuardrailEventType =
  typeof SPEAKING_SESSION_EVENT_TYPE | typeof ZERO_OUTPUT_FLAG_EVENT_TYPE;

/** One guardrail ActivityEvent as far as the compliance metrics read it. */
export interface GuardrailEventRecord {
  userId: string;
  type: GuardrailEventType;
  occurredAt: Date;
  /** `speaking_session_logged` payload minutes; ignored for the flag event. */
  minutes?: number | null;
}

/** The weekly minutes measure against the learner's target. */
export interface GuardrailWeeklyMinutesResult {
  /** Speaking minutes logged in the ISO week; 0 when there is no input. */
  value: number;
  targetMinutes: number;
  /** `value / targetMinutes`, or 0 when no target. */
  attainment: number;
  belowTarget: boolean;
  /** True when no `speaking_session_logged` row falls in the week. */
  insufficient: boolean;
}

/** The two-consecutive-zero-output-week flag. */
export interface GuardrailZeroOutputResult {
  /** Run of zero-output completed weeks ending at the most recent completed week. */
  consecutiveZeroWeeks: number;
  flagged: boolean;
  /** `speaking_zero_output_flagged` rows at or before `asOf` (the emitter's own record). */
  emittedFlags: number;
  /** True when no `speaking_session_logged` row is at or before `asOf`. */
  insufficient: boolean;
}

/** Integer ISO week index (UTC, Monday start) of an instant; consecutive weeks differ by 1. */
export function weekIndexOf(instant: Date): number {
  return Math.floor((instant.getTime() - EPOCH_MONDAY_UTC_MS) / MILLIS_PER_WEEK);
}

/**
 * The weekly speaking target from `weeklyStudyHours`. `null` or `undefined` gives the default
 * 120-minute floor. Otherwise the value must be a positive integer number of hours; the result
 * is hours times 60, clamped to [floor, cap].
 */
export function resolveSpeakingTargetMinutes(weeklyStudyHours: number | null | undefined): number {
  if (weeklyStudyHours === null || weeklyStudyHours === undefined) {
    return GUARDRAIL_DEFAULT_TARGET_MINUTES;
  }
  if (!Number.isInteger(weeklyStudyHours) || weeklyStudyHours <= 0) {
    throw new RangeError(
      "Failed to resolve speaking target: weeklyStudyHours must be a positive integer",
    );
  }
  const minutes = weeklyStudyHours * MINUTES_PER_HOUR;
  return Math.min(
    Math.max(minutes, GUARDRAIL_DEFAULT_TARGET_MINUTES),
    GUARDRAIL_TARGET_MAX_MINUTES,
  );
}

/**
 * Speaking minutes for one learner in the ISO week containing `weekOf`, against `targetMinutes`.
 * Only `speaking_session_logged` rows count; other event types are ignored.
 */
export function computeWeeklySpeakingMinutes(
  events: readonly GuardrailEventRecord[],
  options: { userId: string; weekOf: Date; targetMinutes: number },
): GuardrailWeeklyMinutesResult {
  const week = weekIndexOf(options.weekOf);
  let minutes = 0;
  let sessions = 0;
  for (const event of events) {
    if (event.userId !== options.userId || event.type !== SPEAKING_SESSION_EVENT_TYPE) continue;
    if (weekIndexOf(event.occurredAt) !== week) continue;
    sessions += 1;
    minutes += event.minutes ?? 0;
  }
  const attainment = options.targetMinutes > 0 ? minutes / options.targetMinutes : 0;
  return {
    value: minutes,
    targetMinutes: options.targetMinutes,
    attainment,
    belowTarget: minutes < options.targetMinutes,
    insufficient: sessions === 0,
  };
}

/**
 * The two-consecutive-zero-output-week flag for one learner, evaluated at `asOf`. Events after
 * `asOf` are ignored. The walk starts at the most recent completed week (the week before `asOf`'s
 * week) and runs back while weeks have no speaking minutes, up to `ZERO_OUTPUT_LOOKBACK_WEEKS`.
 * With no `speaking_session_logged` row at or before `asOf` the result is `insufficient` and not
 * flagged: a learner with no speaking history is not a zero-output learner.
 */
export function computeZeroOutputFlag(
  events: readonly GuardrailEventRecord[],
  options: { userId: string; asOf: Date },
): GuardrailZeroOutputResult {
  const asOfMs = options.asOf.getTime();
  const speakingWeeks = new Set<number>();
  let emittedFlags = 0;
  let hasSpeakingHistory = false;

  for (const event of events) {
    if (event.userId !== options.userId || event.occurredAt.getTime() > asOfMs) continue;
    if (event.type === SPEAKING_SESSION_EVENT_TYPE) {
      hasSpeakingHistory = true;
      if ((event.minutes ?? 0) > 0) speakingWeeks.add(weekIndexOf(event.occurredAt));
    } else if (event.type === ZERO_OUTPUT_FLAG_EVENT_TYPE) {
      emittedFlags += 1;
    }
  }

  if (!hasSpeakingHistory) {
    return { consecutiveZeroWeeks: 0, flagged: false, emittedFlags, insufficient: true };
  }

  let consecutiveZeroWeeks = 0;
  let week = weekIndexOf(options.asOf) - 1;
  while (consecutiveZeroWeeks < ZERO_OUTPUT_LOOKBACK_WEEKS && !speakingWeeks.has(week)) {
    consecutiveZeroWeeks += 1;
    week -= 1;
  }

  return {
    consecutiveZeroWeeks,
    flagged: consecutiveZeroWeeks >= ZERO_OUTPUT_WEEKS_TO_FLAG,
    emittedFlags,
    insufficient: false,
  };
}
