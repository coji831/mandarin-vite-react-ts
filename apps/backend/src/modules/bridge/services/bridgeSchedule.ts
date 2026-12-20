/**
 * @file apps/backend/src/modules/bridge/services/bridgeSchedule.ts
 * @description Epic 41 / Story 41-6: multi-day scheduling of the gap queue (pure, no I/O, no Prisma).
 *
 * The gap queue builder (Story 41-3) returns the ordered queue; this module assigns each entry a
 * `scheduled_day_offset` so the queue is metered across days rather than dumped on day one.
 * Entry `i` (0-based, in builder order) is due on offset `floor(i / dailyCap)`, so no day carries
 * more than `dailyCap` new bridge items (the daily bridge cap, 10 by default).
 */
import { BRIDGE_DAILY_CAP, type GapQueueEntry } from "./gapQueueBuilder.js";

/** A queue entry with its day offset assigned by {@link scheduleGapQueue}. */
export interface ScheduledGapQueueEntry extends Omit<GapQueueEntry, "scheduledDayOffset"> {
  /** Days after the switch on which this item is due: 0 for day one, then 1, 2, ... */
  readonly scheduledDayOffset: number;
}

/**
 * Assign `scheduled_day_offset` to an ordered gap queue, `dailyCap` items per day.
 *
 * @throws {RangeError} `Failed to schedule gap queue: daily cap must be a positive integer` when
 *   `dailyCap` is not a positive integer.
 */
export function scheduleGapQueue(
  entries: readonly GapQueueEntry[],
  dailyCap: number = BRIDGE_DAILY_CAP,
): readonly ScheduledGapQueueEntry[] {
  if (!Number.isInteger(dailyCap) || dailyCap < 1) {
    throw new RangeError("Failed to schedule gap queue: daily cap must be a positive integer");
  }
  return entries.map((entry, index) => ({
    ...entry,
    scheduledDayOffset: Math.floor(index / dailyCap),
  }));
}
