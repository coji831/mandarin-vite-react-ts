/**
 * @file apps/backend/src/modules/health/services/gemini-health.monitor.ts
 * @description Low-frequency cached Gemini health monitor
 * (Epic 33 / Story 33-3, decision D11).
 *
 * Runs one non-blocking Gemini health check after application bootstrap, then
 * every `GEMINI_CHECK_INTERVAL_MS` (default 900000 = 15 min, clamped >= 60000).
 * The interval timer is `unref()`'d so it never keeps the process alive and is
 * cleared on module destroy. Each check emits a `gemini_health_check`
 * structured log line and stores the last `{ ok, checkedAt, error? }` in
 * memory. `getStatus()` exposes `{ ok, checkedAt, ageSeconds, stale }` to the
 * `/ready` probe (informational) and, in a later story, the alert evaluator.
 *
 * `stale` is true before the first check lands or when the last check is older
 * than two intervals (a missed cadence).
 *
 * The existing `HEALTH_PROBE_EXTERNAL_ENABLED === "false"` gate lives in
 * `GeminiService.healthCheck` — the monitor calls that method and therefore
 * never calls the vendor when the gate is closed (and reports `ok: false`).
 * There is no on-demand trigger route.
 */

import type { OnApplicationBootstrap, OnModuleDestroy } from "@nestjs/common";
import { config } from "../../../shared/config/index.js";
import { createLogger } from "../../../shared/utils/logger.js";

const logger = createLogger("GeminiHealthMonitor");

/** Minimum allowed interval (clamp floor). */
export const GEMINI_CHECK_INTERVAL_MIN_MS = 60_000;

/** Machine event tag for the emitted structured log line. */
export const GEMINI_HEALTH_CHECK_EVENT = "gemini_health_check";

export interface GeminiHealthServiceLike {
  healthCheck(): Promise<boolean>;
}

export interface GeminiHealthMonitorOptions {
  /** Override interval in ms (defaults to `config.observability.geminiCheckIntervalMs`). */
  intervalMs?: number;
}

export interface GeminiHealthStatus {
  ok: boolean;
  checkedAt: string | null;
  ageSeconds: number | null;
  stale: boolean;
}

interface StoredGeminiHealth {
  ok: boolean;
  checkedAt: string;
  error?: string;
}

export class GeminiHealthMonitor implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly intervalMs: number;
  private timer: ReturnType<typeof setInterval> | null = null;
  private last: StoredGeminiHealth | null = null;

  constructor(
    private readonly geminiService: GeminiHealthServiceLike,
    options: GeminiHealthMonitorOptions = {},
  ) {
    const configured = options.intervalMs ?? config.observability.geminiCheckIntervalMs;
    this.intervalMs = Math.max(GEMINI_CHECK_INTERVAL_MIN_MS, Math.floor(configured));
  }

  /** Run one non-blocking check, then schedule the interval. */
  onApplicationBootstrap(): void {
    void this.runCheck();
    this.timer = setInterval(() => {
      void this.runCheck();
    }, this.intervalMs);
    this.timer.unref?.();
  }

  /** Clear the interval timer. */
  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Perform one Gemini health check and update the cached state.
   * `GeminiService.healthCheck` never throws (it degrades to `false`), but a
   * thrown error is handled defensively and recorded on the stored state.
   */
  async runCheck(): Promise<void> {
    let ok = false;
    let error: string | undefined;
    try {
      ok = await this.geminiService.healthCheck();
    } catch (err) {
      ok = false;
      error = err instanceof Error ? err.message : String(err);
    }

    const checkedAt = new Date().toISOString();
    this.last = error === undefined ? { ok, checkedAt } : { ok, checkedAt, error };

    logger.event(ok ? "info" : "warn", GEMINI_HEALTH_CHECK_EVENT, "Gemini health check completed", {
      ok,
      checkedAt,
      ...(error === undefined ? {} : { error }),
    });
  }

  /** Cached status for `/ready` (informational) and future alert evaluation. */
  getStatus(): GeminiHealthStatus {
    if (!this.last) {
      return { ok: false, checkedAt: null, ageSeconds: null, stale: true };
    }
    const ageMs = Math.max(0, Date.now() - Date.parse(this.last.checkedAt));
    return {
      ok: this.last.ok,
      checkedAt: this.last.checkedAt,
      ageSeconds: Math.floor(ageMs / 1000),
      stale: ageMs > this.intervalMs * 2,
    };
  }
}
