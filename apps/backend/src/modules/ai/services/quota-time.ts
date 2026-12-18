/**
 * @file apps/backend/src/modules/ai/services/quota-time.ts
 * @description UTC date-key helpers shared by the AI counter keys (Epic 34 /
 *   Stories 34-3, 34-5). Every key rolls at UTC midnight:
 *   `keyResetAtEpochSeconds` returns the `EXPIREAT` epoch (next UTC midnight
 *   + 1 h) for a `YYYY-MM-DD` key date.
 */

/** UTC `YYYY-MM-DD` for an ISO timestamp. */
export function utcDateFromIso(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

/** UTC `YYYY-MM-DD` for an instant. */
export function utcDateKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** Next UTC midnight strictly after `now`. */
export function nextUtcMidnight(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
}

/** `EXPIREAT` epoch seconds for a UTC date key: next UTC midnight + 1 h. */
export function keyResetAtEpochSeconds(utcDate: string): number {
  const [year, month, day] = utcDate.split("-").map((part) => Number.parseInt(part, 10));
  return Math.floor(Date.UTC(year, month - 1, day + 1, 1, 0, 0, 0) / 1000);
}

/** `EXPIREAT` epoch seconds for the key date of an instant. */
export function keyResetAtEpochSecondsFor(now: Date): number {
  return keyResetAtEpochSeconds(utcDateKey(now));
}

/** Whole seconds until `resetAt` (at least 1). */
export function retryAfterSecondsUntil(resetAt: Date, now: Date): number {
  return Math.max(1, Math.ceil((resetAt.getTime() - now.getTime()) / 1000));
}
