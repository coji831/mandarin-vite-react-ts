/**
 * @file apps/backend/src/modules/activity/partition-naming.ts
 * @description Single source of truth for `ActivityEvent` monthly partition
 *   identifiers (Epic 32 / Story 32-4). Names derive only from validated
 *   integer year/month values — no user input ever reaches a partition
 *   identifier.
 */

/** Matches a monthly partition name and captures its year/month. */
export const ACTIVITY_EVENT_PARTITION_NAME_PATTERN = /^ActivityEvent_(\d{4})_(\d{2})$/;

/**
 * Build the `ActivityEvent_YYYY_MM` partition name for a validated year/month
 * pair (month is 1-based). Throws on an out-of-range or non-integer value.
 */
export function partitionNameFor(year: number, month: number): string {
  if (!Number.isInteger(year) || year < 1 || year > 9999) {
    throw new Error(`Failed to build ActivityEvent partition name: invalid year ${String(year)}`);
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error(`Failed to build ActivityEvent partition name: invalid month ${String(month)}`);
  }
  return `ActivityEvent_${year}_${String(month).padStart(2, "0")}`;
}
