/**
 * @file apps/backend/src/modules/telemetry/services/week2Retention.ts
 * @description Epic 47 / Story 47-1: week-2 registered retention (pure, no I/O, no clock).
 *
 * Definition: a registered learner is active in week 2 when at least one ActivityEvent
 * lands on day 8 to day 14 after their `account_registered` event. A day index is the
 * whole number of 24-hour periods elapsed since registration (floor of the elapsed time
 * divided by one day), so day 8 covers [8 days, 9 days) and day 14 covers [14 days, 15 days).
 * Any ActivityEvent type counts. Events at or before registration, and events of users
 * outside the registered cohort, are ignored. Each learner counts once.
 *
 * The function receives plain records; the repository read that supplies them is story 47-3.
 * Guest activity is never passed in, so it is never counted.
 */

/** Milliseconds in one day. */
export const MILLIS_PER_DAY = 24 * 60 * 60 * 1000;

/** First day after registration that counts as week 2 (inclusive). */
export const WEEK2_FIRST_DAY = 8;

/** Last day after registration that counts as week 2 (inclusive). */
export const WEEK2_LAST_DAY = 14;

/** One registered learner: the id and the `account_registered` timestamp. */
export interface RegisteredLearnerRecord {
  userId: string;
  registeredAt: Date;
}

/** One ActivityEvent as far as the retention rule reads it. */
export interface ActivityOccurrenceRecord {
  userId: string;
  occurredAt: Date;
}

/** Result of the week-2 registered retention computation. */
export interface Week2RetentionResult {
  /** Share of the registered cohort active in week 2, in [0, 1]. 0 when the cohort is empty. */
  value: number;
  /** True when the cohort is empty, so the value is not a measurement. */
  insufficient: boolean;
  /** Registered learners with at least one week-2 ActivityEvent. */
  activeCount: number;
  /** Registered learners in the cohort (the denominator). */
  cohortSize: number;
}

/**
 * Computes week-2 registered retention over a registered cohort and its activity.
 *
 * @param registrations - One record per registered learner.
 * @param activity - ActivityEvent occurrences for any user; non-cohort users are ignored.
 * @returns The share of the cohort active on days 8 to 14, with `insufficient: true` and
 *   `value: 0` when the cohort is empty.
 */
export function computeWeek2RegisteredRetention(
  registrations: readonly RegisteredLearnerRecord[],
  activity: readonly ActivityOccurrenceRecord[],
): Week2RetentionResult {
  const registeredAtByUser = new Map<string, number>();
  for (const registration of registrations) {
    if (!registeredAtByUser.has(registration.userId)) {
      registeredAtByUser.set(registration.userId, registration.registeredAt.getTime());
    }
  }

  const cohortSize = registeredAtByUser.size;
  if (cohortSize === 0) {
    return { value: 0, insufficient: true, activeCount: 0, cohortSize: 0 };
  }

  const activeUsers = new Set<string>();
  for (const occurrence of activity) {
    const registeredAt = registeredAtByUser.get(occurrence.userId);
    if (registeredAt === undefined) {
      continue;
    }
    const elapsed = occurrence.occurredAt.getTime() - registeredAt;
    if (elapsed <= 0) {
      continue;
    }
    const dayIndex = Math.floor(elapsed / MILLIS_PER_DAY);
    if (dayIndex >= WEEK2_FIRST_DAY && dayIndex <= WEEK2_LAST_DAY) {
      activeUsers.add(occurrence.userId);
    }
  }

  const activeCount = activeUsers.size;
  return {
    value: activeCount / cohortSize,
    insufficient: false,
    activeCount,
    cohortSize,
  };
}
