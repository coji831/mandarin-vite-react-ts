/**
 * @file apps/backend/src/modules/activity/services/ActivityRetentionService.ts
 * @description Retention for the `ActivityEvent` log (Epic 32 / Story 32-4).
 *
 *   - `ensureUpcomingPartitions(now)` idempotently creates the current and next
 *     UTC month partitions through `ActivityEventRepository`; runs at Nest
 *     module init and logs-and-continues on failure (never crashes boot).
 *   - `purgeExpired(now)` is explicit-invocation only (no timer, no bootstrap
 *     purge — scheduled trigger is deferred to epic 33). Drops fully expired
 *     month partitions and deletes `createdAt < cutoff` rows from the single
 *     straddling boundary partition.
 */

import type { OnModuleInit } from "@nestjs/common";
import { config } from "../../../shared/config/index.js";
import { createLogger } from "../../../shared/utils/logger.js";
import type { ActivityEventRepository } from "../repositories/ActivityEventRepository.js";

const logger = createLogger("activity");

/** UTC month start (day 1, 00:00:00.000) for the given instant. */
export function monthStartUtc(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

/**
 * Add calendar months in UTC, preserving time-of-day and clamping the day to
 * the target month's last day (e.g. Jan 31 + 1 month → Feb 28/29).
 */
export function addMonthsUtc(date: Date, months: number): Date {
  const targetMonthIndex = date.getUTCMonth() + months;
  const targetYear = date.getUTCFullYear() + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const day = Math.min(date.getUTCDate(), lastDayOfTargetMonth);
  return new Date(
    Date.UTC(
      targetYear,
      targetMonth,
      day,
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
      date.getUTCMilliseconds(),
    ),
  );
}

export interface PurgeExpiredResult {
  droppedPartitions: string[];
  deletedRows: number;
}

export class ActivityRetentionService implements OnModuleInit {
  constructor(
    private readonly repository: ActivityEventRepository,
    private readonly ttlMonths: number = config.activity.eventTtlMonths,
  ) {}

  /** Bootstrap hook: ensure the current + next UTC month partitions exist. */
  async onModuleInit(): Promise<void> {
    await this.ensureUpcomingPartitions();
  }

  /**
   * Idempotently ensure the current and next UTC month partitions. Failures
   * are logged as warnings and swallowed so module init never crashes boot.
   */
  async ensureUpcomingPartitions(now: Date = new Date()): Promise<void> {
    const currentMonth = monthStartUtc(now);
    const nextMonth = addMonthsUtc(currentMonth, 1);

    try {
      await this.repository.ensureMonthPartition(currentMonth);
      await this.repository.ensureMonthPartition(nextMonth);
    } catch (error) {
      logger.warn("Failed to ensure ActivityEvent month partitions", error);
    }
  }

  /**
   * Hard-delete ActivityEvents older than `now − ttlMonths` (calendar months,
   * UTC). Fully expired partitions (range end ≤ cutoff) are dropped; the one
   * straddling partition gets a bounded row delete. Explicit invocation only.
   */
  async purgeExpired(now: Date = new Date()): Promise<PurgeExpiredResult> {
    const cutoff = addMonthsUtc(now, -this.ttlMonths);
    const partitions = await this.repository.listMonthPartitions();

    const droppedPartitions: string[] = [];
    let boundaryPartitionName: string | undefined;

    for (const partition of partitions) {
      const rangeStart = monthStartUtc(partition.monthStart);
      const rangeEnd = addMonthsUtc(rangeStart, 1);

      if (rangeEnd.getTime() <= cutoff.getTime()) {
        await this.repository.dropPartition(partition.name);
        droppedPartitions.push(partition.name);
      } else if (rangeStart.getTime() < cutoff.getTime() && cutoff.getTime() < rangeEnd.getTime()) {
        boundaryPartitionName = partition.name;
      }
    }

    const deletedRows =
      boundaryPartitionName === undefined
        ? 0
        : await this.repository.deleteBefore(cutoff, boundaryPartitionName);

    return { droppedPartitions, deletedRows };
  }
}
