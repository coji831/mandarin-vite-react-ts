/**
 * @file apps/backend/src/modules/observability/services/alert.service.ts
 * @description In-repo alert evaluator (Epic 33 / Story 33-5, decision D14).
 *
 * Runs on an interval (`ALERT_EVAL_INTERVAL_MS`, default 60000, `unref()`'d and
 * cleared in `onModuleDestroy`) and evaluates four signals per tick:
 *   - `error_rate`          — 5xx / total over `ALERT_ERROR_RATE_WINDOW_SECONDS`
 *                             (default 300), fires at or above
 *                             `ALERT_ERROR_RATE_THRESHOLD` (default 0.05) only
 *                             when the window holds at least
 *                             `ALERT_ERROR_RATE_MIN_REQUESTS` (default 20)
 *                             samples (min-sample guard).
 *   - `redis_connectivity`  — live Redis ping through the health service's
 *                             `checkRedis()` (a null client — cache disabled —
 *                             counts as ok and never fires).
 *   - `gemini_failure`      — cached `GeminiHealthMonitor.getStatus().ok === false`.
 *   - `tts_failure`         — live GCS TTS-cache probe through the health
 *                             service's `checkTtsCache()`.
 *
 * The three probe/status signals need `ALERT_CONFIRMATIONS` (default 2)
 * consecutive failing evaluations to fire (`ALERT_CONFIRMATIONS` in the epic
 * env table covers redis/gemini/tts) and a single success resolves them.
 *
 * Per-signal state machine `ok → firing → ok`. Exactly one structured
 * `event: "alert"` log line is emitted on each transition (no repeat while
 * firing): level `error` for `redis_connectivity` (severity `critical`),
 * `warn` for the others (severity `warning`); context
 * `{ alert, severity, state: "firing" | "resolved", value, threshold, windowSeconds? }`
 * where `value` is the 5xx fraction for `error_rate` and the consecutive
 * failure count (0 on resolve) for the confirmation signals.
 *
 * `getStatus()` returns the `/metrics` `alerts` block. No pager, no vendor
 * (non-goal): "wired" means the timer starts on Nest bootstrap, evaluates on
 * interval, emits transition log lines and exposes state in `/metrics`.
 */

import type { OnApplicationBootstrap, OnModuleDestroy } from "@nestjs/common";
import { config } from "../../../shared/config/index.js";
import { getRequestWindowStats } from "../../../shared/observability/metrics-registry.js";
import { createLogger } from "../../../shared/utils/logger.js";

const logger = createLogger("AlertService");

/** Machine event tag for every alert line (Epic 33 seam contract). */
export const ALERT_EVENT = "alert";

export type AlertSignalName =
  "error_rate" | "redis_connectivity" | "gemini_failure" | "tts_failure";

/** Signal state exposed in `/metrics` (`ok` or `firing`). */
export type AlertState = "ok" | "firing";

/** Severity attached to every transition line of a signal. */
export type AlertSeverity = "critical" | "warning";

/** Transition state written to the log line (`firing` or `resolved`). */
export type AlertTransitionState = "firing" | "resolved";

/** The `alerts` block of `GET /api/v1/metrics` (Epic 33 seam contract). */
export interface AlertStatusSnapshot {
  error_rate: { state: AlertState; value: number; threshold: number };
  redis_connectivity: { state: AlertState };
  gemini_failure: { state: AlertState };
  tts_failure: { state: AlertState };
}

/** Minimal structural result returned by a health check. */
export interface AlertHealthCheckResult {
  ok: boolean;
}

/** Health-service checks reused by the evaluator (Nest DI). */
export interface AlertHealthChecks {
  checkRedis(): Promise<AlertHealthCheckResult>;
  checkTtsCache(): Promise<AlertHealthCheckResult>;
}

/** Cached Gemini monitor surface (Nest DI). */
export interface AlertGeminiStatusProvider {
  getStatus(): { ok: boolean };
}

/** Optional overrides for the evaluator (tests); defaults come from config. */
export interface AlertServiceOptions {
  evalIntervalMs?: number;
  errorRateThreshold?: number;
  errorRateWindowSeconds?: number;
  errorRateMinRequests?: number;
  confirmations?: number;
}

const SIGNAL_SEVERITY: Record<AlertSignalName, AlertSeverity> = {
  error_rate: "warning",
  redis_connectivity: "critical",
  gemini_failure: "warning",
  tts_failure: "warning",
};

type ConfirmationSignalName = Exclude<AlertSignalName, "error_rate">;

interface SignalState {
  state: AlertState;
  /** Consecutive failing evaluations (confirmation signals only). */
  failures: number;
  /** Last evaluated value: 5xx fraction (`error_rate`) or failure streak. */
  value: number;
}

function createSignalState(): SignalState {
  return { state: "ok", failures: 0, value: 0 };
}

export class AlertService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly evalIntervalMs: number;
  private readonly errorRateThreshold: number;
  private readonly errorRateWindowSeconds: number;
  private readonly errorRateMinRequests: number;
  private readonly confirmations: number;

  private timer: ReturnType<typeof setInterval> | null = null;
  private evaluating = false;

  private readonly signals: Record<AlertSignalName, SignalState> = {
    error_rate: createSignalState(),
    redis_connectivity: createSignalState(),
    gemini_failure: createSignalState(),
    tts_failure: createSignalState(),
  };

  constructor(
    private readonly healthChecks: AlertHealthChecks,
    private readonly geminiStatus: AlertGeminiStatusProvider,
    options: AlertServiceOptions = {},
  ) {
    const observability = config.observability;
    this.evalIntervalMs = Math.max(
      1,
      Math.floor(options.evalIntervalMs ?? observability.alertEvalIntervalMs),
    );
    this.errorRateThreshold = options.errorRateThreshold ?? observability.alertErrorRateThreshold;
    this.errorRateWindowSeconds = Math.max(
      1,
      Math.floor(options.errorRateWindowSeconds ?? observability.alertErrorRateWindowSeconds),
    );
    this.errorRateMinRequests = Math.max(
      0,
      Math.floor(options.errorRateMinRequests ?? observability.alertErrorRateMinRequests),
    );
    this.confirmations = Math.max(
      1,
      Math.floor(options.confirmations ?? observability.alertConfirmations),
    );
  }

  /** Start the evaluation interval (timer `unref()`'d so it never blocks exit). */
  onApplicationBootstrap(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      void this.evaluate();
    }, this.evalIntervalMs);
    this.timer.unref?.();
  }

  /** Clear the evaluation interval. */
  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Evaluate all four signals once. Re-entrant ticks are skipped while a
   * previous evaluation is still awaiting its live probes. Never throws.
   */
  async evaluate(): Promise<void> {
    if (this.evaluating) return;
    this.evaluating = true;
    try {
      this.evaluateErrorRate();
      this.evaluateGemini();
      const [redisOk, ttsOk] = await Promise.all([
        this.probeOk(() => this.healthChecks.checkRedis()),
        this.probeOk(() => this.healthChecks.checkTtsCache()),
      ]);
      this.applyConfirmationSignal("redis_connectivity", redisOk);
      this.applyConfirmationSignal("tts_failure", ttsOk);
    } finally {
      this.evaluating = false;
    }
  }

  /** Per-signal state for the `/metrics` `alerts` block. */
  getStatus(): AlertStatusSnapshot {
    return {
      error_rate: {
        state: this.signals.error_rate.state,
        value: this.signals.error_rate.value,
        threshold: this.errorRateThreshold,
      },
      redis_connectivity: { state: this.signals.redis_connectivity.state },
      gemini_failure: { state: this.signals.gemini_failure.state },
      tts_failure: { state: this.signals.tts_failure.state },
    };
  }

  /** `error_rate`: windowed 5xx fraction with a minimum-sample guard. */
  private evaluateErrorRate(): void {
    const stats = getRequestWindowStats(this.errorRateWindowSeconds);
    const value = stats.total === 0 ? 0 : stats.errors5xx / stats.total;
    const signal = this.signals.error_rate;
    signal.value = value;

    const breach = stats.total >= this.errorRateMinRequests && value >= this.errorRateThreshold;
    if (breach && signal.state === "ok") {
      signal.state = "firing";
      this.emitTransition(
        "error_rate",
        "firing",
        value,
        this.errorRateThreshold,
        this.errorRateWindowSeconds,
      );
    } else if (!breach && signal.state === "firing") {
      signal.state = "ok";
      this.emitTransition(
        "error_rate",
        "resolved",
        value,
        this.errorRateThreshold,
        this.errorRateWindowSeconds,
      );
    }
  }

  /** `gemini_failure`: cached monitor status (no Gemini call at eval time). */
  private evaluateGemini(): void {
    let ok = false;
    try {
      ok = this.geminiStatus.getStatus().ok === true;
    } catch {
      ok = false;
    }
    this.applyConfirmationSignal("gemini_failure", ok);
  }

  /** Run a live health probe, treating a throw as a failure. */
  private async probeOk(probe: () => Promise<AlertHealthCheckResult>): Promise<boolean> {
    try {
      const result = await probe();
      return result.ok === true;
    } catch {
      return false;
    }
  }

  /** Confirmation-counted signal: N consecutive failures fire, 1 success resolves. */
  private applyConfirmationSignal(signalName: ConfirmationSignalName, ok: boolean): void {
    const signal = this.signals[signalName];
    if (ok) {
      signal.failures = 0;
      signal.value = 0;
      if (signal.state === "firing") {
        signal.state = "ok";
        this.emitTransition(signalName, "resolved", 0, this.confirmations);
      }
      return;
    }

    signal.failures += 1;
    signal.value = signal.failures;
    if (signal.state === "ok" && signal.failures >= this.confirmations) {
      signal.state = "firing";
      this.emitTransition(signalName, "firing", signal.failures, this.confirmations);
    }
  }

  /** Emit the single structured transition line for a signal. */
  private emitTransition(
    alert: AlertSignalName,
    state: AlertTransitionState,
    value: number,
    threshold: number,
    windowSeconds?: number,
  ): void {
    const severity = SIGNAL_SEVERITY[alert];
    const level = severity === "critical" ? "error" : "warn";
    logger.event(level, ALERT_EVENT, state === "firing" ? "alert firing" : "alert resolved", {
      alert,
      severity,
      state,
      value,
      threshold,
      ...(windowSeconds === undefined ? {} : { windowSeconds }),
    });
  }
}
