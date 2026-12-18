/**
 * @file apps/backend/src/modules/ai/services/ai-breaker.service.ts
 * @description Guest-spend circuit breaker (Epic 34 / Story 34-8, decision D9).
 *
 * The `AICallLogWriter` guest path calls `onGuestSpend(totalMicros, date)`
 * after `INCRBY guestspend:<date>`. When the new total reaches the
 * `ai.cost.guestDailyBreakerUsd` flag (× 1e6 micro-USD; read on every
 * evaluation) the breaker trips:
 *   - flag `ai.breaker.guestCacheOnlyUntil` = end of that UTC day (ISO)
 *   - Redis mirror `guestbreaker:<date>` with TTL to the day end
 *
 * `trip(now)` is idempotent: when the flag timestamp is still in the future or
 * the mirror key exists, it performs no second write. Registered calls never
 * reach this service (the writer only invokes the hook for guests). The reset
 * is passive at UTC midnight (the flag timestamp falls into the past and the
 * mirror key expires); a manual kill switch is the flag set to a far-future
 * ISO timestamp. If either write fails the other still keeps the breaker
 * active (DB flag only OR Redis mirror only is sufficient for
 * `QuotaService.consume` to answer `breaker_cache_only`).
 */

import { createLogger } from "../../../shared/utils/logger.js";
import type { FeatureFlagStore } from "./feature-flag.store.js";
import type { QuotaCounterStore } from "./quota-counter.store.js";
import { nextUtcMidnight, utcDateKey } from "./quota-time.js";

const logger = createLogger("AiBreakerService");

export interface AiBreakerServiceDeps {
  flags: FeatureFlagStore;
  counterStore: QuotaCounterStore;
  now?: () => Date;
}

export interface AiBreakerStatus {
  active: boolean;
  until: string | null;
}

/**
 * End of the UTC day identified by a `YYYY-MM-DD` key (exclusive next
 * midnight, ISO-8601). Returns null when the key is malformed.
 */
export function endOfUtcDayForDateKey(dateKey: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const end = new Date(Date.UTC(year, month - 1, day + 1, 0, 0, 0, 0));
  return Number.isNaN(end.getTime()) ? null : end.toISOString();
}

function parseIsoDate(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export class AiBreakerService {
  private readonly now: () => Date;

  constructor(private readonly deps: AiBreakerServiceDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  /**
   * Writer hook: evaluate the guest-spend total against the current flag
   * threshold and trip when the cap is reached (exactly at the cap counts).
   */
  async onGuestSpend(totalMicros: number, date: string): Promise<void> {
    const thresholdUsd = await this.deps.flags.get<number>("ai.cost.guestDailyBreakerUsd");
    if (!Number.isFinite(thresholdUsd) || thresholdUsd < 0) return;
    const thresholdMicros = Math.round(thresholdUsd * 1_000_000);
    if (!Number.isFinite(totalMicros) || totalMicros < thresholdMicros) return;
    await this.tripForDate(date);
  }

  /** Trip the breaker for `now`'s UTC day; idempotent when already active. */
  async trip(now: Date = this.now()): Promise<void> {
    await this.tripForDate(utcDateKey(now), now);
  }

  /** Active state: DB flag timestamp in the future OR the Redis mirror present. */
  async status(now: Date = this.now()): Promise<AiBreakerStatus> {
    const flagUntil = await this.readFlagUntil();
    if (flagUntil !== null && flagUntil.getTime() > now.getTime()) {
      return { active: true, until: flagUntil.toISOString() };
    }

    const mirror = await this.readMirror(utcDateKey(now));
    if (mirror !== null) {
      return { active: true, until: nextUtcMidnight(now).toISOString() };
    }

    return { active: false, until: null };
  }

  private async tripForDate(date: string, now: Date = this.now()): Promise<void> {
    // Idempotent: already active via the DB flag or the day's mirror → no-op.
    const flagUntil = await this.readFlagUntil();
    if (flagUntil !== null && flagUntil.getTime() > now.getTime()) return;
    if ((await this.readMirror(date)) !== null) return;

    const untilIso = endOfUtcDayForDateKey(date) ?? nextUtcMidnight(now).toISOString();

    try {
      await this.deps.flags.set("ai.breaker.guestCacheOnlyUntil", untilIso);
    } catch (error) {
      logger.warn("Failed to set guest breaker flag — relying on the Redis mirror", error);
    }

    try {
      const ttlSeconds = Math.max(1, Math.ceil((Date.parse(untilIso) - now.getTime()) / 1000));
      await this.deps.counterStore.setEx(`guestbreaker:${date}`, untilIso, ttlSeconds);
    } catch (error) {
      logger.warn("Failed to set guest breaker mirror — relying on the DB flag", error);
    }
  }

  private async readFlagUntil(): Promise<Date | null> {
    try {
      const raw = await this.deps.flags.get<string | null>("ai.breaker.guestCacheOnlyUntil");
      return parseIsoDate(raw);
    } catch (error) {
      logger.warn("Failed to read guest breaker flag", error);
      return null;
    }
  }

  private async readMirror(date: string): Promise<string | null> {
    try {
      return await this.deps.counterStore.get(`guestbreaker:${date}`);
    } catch (error) {
      logger.warn("Failed to read guest breaker mirror", error);
      return null;
    }
  }
}
