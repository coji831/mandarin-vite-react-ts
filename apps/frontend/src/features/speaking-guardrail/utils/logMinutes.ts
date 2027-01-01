/**
 * @file utils/logMinutes.ts
 * @description Validates the minutes of a logged session (Epic 56 Story 56-4): a whole number from 1 to 240, the
 *   server's own range, so an invalid value never leaves the browser.
 */
export const LOG_MIN_MINUTES = 1;
export const LOG_MAX_MINUTES = 240;

export const LOG_MINUTES_RANGE_ERROR = `Enter a whole number from ${LOG_MIN_MINUTES} to ${LOG_MAX_MINUTES} minutes.`;

/** The whole number of minutes, or null when the field does not hold one in range. */
export function parseLogMinutes(raw: string): number | null {
  const value = Number(raw.trim());
  return Number.isInteger(value) && value >= LOG_MIN_MINUTES && value <= LOG_MAX_MINUTES
    ? value
    : null;
}
