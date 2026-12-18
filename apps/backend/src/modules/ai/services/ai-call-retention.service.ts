/**
 * @file apps/backend/src/modules/ai/services/ai-call-retention.service.ts
 * @description `AICallLog` retention (Epic 34 / Story 34-11, decision D10,
 *   OI-4 two-tier retention — the first timer in the tree that deletes data).
 *
 *   - `onModuleInit` ensures the current + next UTC month partitions exist
 *     (failures logged + swallowed so boot never crashes) and starts the daily
 *     in-process timer (`AI_CALL_RETENTION_INTERVAL_MS`, default 86400000,
 *     clamp >= 60000, `unref()`'d, cleared in `onModuleDestroy`).
 *   - `runRetention(now)` walks the `AICallLog_YYYY_MM` partitions from
 *     `listMonthPartitions`; the current and next month are NEVER touched:
 *       1. partition END <= now − `ai.retention.fullPayloadMonths` (6) →
 *          idempotent payload scrub (`promptText`/`responseText` → NULL,
 *          `payloadScrubbed = true`) over the partition's whole range;
 *       2. partition END <= now − `ai.retention.aggregateMonths` (24) →
 *          `DROP TABLE IF EXISTS "AICallLog_YYYY_MM"` (regex-validated name).
 *     Whole partitions only — a partially aged partition is untouched; there
 *     is no boundary row delete.
 *   - `ai.retention.enabled` (default true) is the kill switch: when off, no
 *     DDL/DML is issued and a dry-run line lists the candidate partitions.
 *   - DB errors are logged and the timer keeps running; empty/invalid month
 *     config falls back to the 6 / 24 defaults.
 */

import type { OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { config } from "../../../shared/config/index.js";
import { createLogger } from "../../../shared/utils/logger.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type { FeatureFlagStore } from "./feature-flag.store.js";

const logger = createLogger("AICallRetentionService");

export const AI_CALL_RETENTION_MIN_INTERVAL_MS = 60_000;
export const AI_RETENTION_DEFAULT_FULL_PAYLOAD_MONTHS = 6;
export const AI_RETENTION_DEFAULT_AGGREGATE_MONTHS = 24;

export interface AICallRetentionServiceDeps {
  repository: AICallLogRepository;
  flags: FeatureFlagStore;
  now?: () => Date;
  intervalMs?: number;
}

export interface AIRetentionResult {
  enabled: boolean;
  dryRun: boolean;
  scrubbed: string[];
  dropped: string[];
  skippedCurrentOrNext: string[];
}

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

function sanitizeMonths(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  const integer = Math.floor(value);
  if (integer < 1 || integer > 240) return fallback;
  return integer;
}

export class AICallRetentionService implements OnModuleInit, OnModuleDestroy {
  private readonly intervalMs: number;
  private readonly now: () => Date;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly deps: AICallRetentionServiceDeps) {
    const configured = deps.intervalMs ?? config.ai.callRetentionIntervalMs;
    const safe = Number.isFinite(configured)
      ? Math.floor(configured)
      : AI_CALL_RETENTION_MIN_INTERVAL_MS;
    this.intervalMs = Math.max(AI_CALL_RETENTION_MIN_INTERVAL_MS, safe);
    this.now = deps.now ?? (() => new Date());
  }

  /** Bootstrap: ensure current + next month partitions, then start the timer. */
  async onModuleInit(): Promise<void> {
    await this.ensureUpcomingPartitions();
    if (this.timer) return;
    this.timer = setInterval(() => {
      void this.runRetention().catch((error) => {
        logger.warn("AICallLog retention run failed", error);
      });
    }, this.intervalMs);
    this.timer.unref?.();
  }

  /** Clear the retention interval. */
  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Idempotently ensure the current and next UTC month partitions. Failures
   * are logged as warnings and swallowed so module init never crashes boot.
   */
  async ensureUpcomingPartitions(now: Date = this.now()): Promise<void> {
    const currentMonth = monthStartUtc(now);
    const nextMonth = addMonthsUtc(currentMonth, 1);
    try {
      await this.deps.repository.ensureMonthPartition(currentMonth);
      await this.deps.repository.ensureMonthPartition(nextMonth);
    } catch (error) {
      logger.warn("Failed to ensure AICallLog month partitions", error);
    }
  }

  /**
   * Run one retention pass at `now` (UTC). Whole partitions only; never the
   * current or next month. When `ai.retention.enabled` is false, computes the
   * candidates and logs a dry-run line without any DDL/DML. Never throws.
   */
  async runRetention(now: Date = this.now()): Promise<AIRetentionResult> {
    let enabled = true;
    let fullPayloadMonths = AI_RETENTION_DEFAULT_FULL_PAYLOAD_MONTHS;
    let aggregateMonths = AI_RETENTION_DEFAULT_AGGREGATE_MONTHS;
    try {
      const flagEnabled = await this.deps.flags.get<boolean>("ai.retention.enabled");
      if (flagEnabled === false) enabled = false;
      const fullPayload = await this.deps.flags.get<number>("ai.retention.fullPayloadMonths");
      const aggregate = await this.deps.flags.get<number>("ai.retention.aggregateMonths");
      fullPayloadMonths = sanitizeMonths(fullPayload, AI_RETENTION_DEFAULT_FULL_PAYLOAD_MONTHS);
      aggregateMonths = sanitizeMonths(aggregate, AI_RETENTION_DEFAULT_AGGREGATE_MONTHS);
    } catch (error) {
      logger.warn("Failed to read AICallLog retention flags — using defaults", error);
    }

    const result: AIRetentionResult = {
      enabled,
      dryRun: !enabled,
      scrubbed: [],
      dropped: [],
      skippedCurrentOrNext: [],
    };

    let partitions: Array<{ name: string; monthStart: Date }>;
    try {
      partitions = await this.deps.repository.listMonthPartitions();
    } catch (error) {
      logger.warn("Failed to list AICallLog month partitions", error);
      return result;
    }

    const currentMonthStart = monthStartUtc(now);
    const dropCutoff = addMonthsUtc(now, -aggregateMonths);
    const scrubCutoff = addMonthsUtc(now, -fullPayloadMonths);

    const plannedScrub: Array<{ name: string; from: Date; to: Date }> = [];
    const plannedDrop: string[] = [];

    for (const partition of partitions) {
      const rangeStart = monthStartUtc(partition.monthStart);
      const rangeEnd = addMonthsUtc(rangeStart, 1);

      // The current and next month (and any future month) are never touched.
      if (rangeStart.getTime() >= currentMonthStart.getTime()) {
        result.skippedCurrentOrNext.push(partition.name);
        continue;
      }

      if (rangeEnd.getTime() <= dropCutoff.getTime()) {
        plannedDrop.push(partition.name);
      } else if (rangeEnd.getTime() <= scrubCutoff.getTime()) {
        plannedScrub.push({ name: partition.name, from: rangeStart, to: rangeEnd });
      }
      // Partially aged partitions are left untouched (whole partitions only).
    }

    if (!enabled) {
      logger.info("AICallLog retention disabled — dry run (no DDL/DML issued)", {
        scrubPartitions: plannedScrub.map((entry) => entry.name),
        dropPartitions: plannedDrop,
        skippedCurrentOrNext: result.skippedCurrentOrNext,
      });
      return result;
    }

    for (const name of plannedDrop) {
      try {
        await this.deps.repository.dropPartition(name);
        result.dropped.push(name);
      } catch (error) {
        logger.warn(`Failed to drop expired AICallLog partition ${name}`, error);
      }
    }

    for (const entry of plannedScrub) {
      try {
        const affected = await this.deps.repository.scrubPayload(entry.from, entry.to);
        if (affected > 0) {
          result.scrubbed.push(entry.name);
        }
      } catch (error) {
        logger.warn(`Failed to scrub AICallLog payload for partition ${entry.name}`, error);
      }
    }

    return result;
  }
}
