/**
 * @file apps/backend/src/modules/ai/services/ai-cost-alert.service.ts
 * @description AI-cost alerts (Epic 34 / Story 34-10, decision D12).
 *
 * Runs after recorded AI calls, never on a timer of its own, so an idle app
 * sends Postgres nothing and it can scale to zero. Checks are at least
 * `AI_COST_ALERT_INTERVAL_MS` apart (default 300000, clamp >= 60000); calls
 * inside that gap share one later check (`unref()`'d, cleared in
 * `onModuleDestroy`). A "resolved" line therefore waits for the next call.
 * Evaluates two signals:
 *   - `ai_guest_spend_alert` — today's `guestspend:<date>` USD is at or above
 *     `ai.alerts.guestSpendAlertPct` % (default 80) of
 *     `ai.cost.guestDailyBreakerUsd` (severity `critical` once the cap itself
 *     is reached, else `warning`).
 *   - `ai_feature_spend_spike` — a surface's last-24 h cost is at least
 *     `ai.alerts.featureSpendSpikeMultiplier`× (default 2) its trailing
 *     7-day daily mean (the 7 days immediately before the last 24 h; surfaces
 *     with no trailing history or a zero mean are skipped).
 *
 * Transition-only structured log lines use the same alert shape as Epic 33's
 * `AlertService` (`logger.event(level, "alert", "alert firing"|"alert
 * resolved", { alert, severity, state, valueUsd, thresholdUsd, surface? })`)
 * but this service is NOT wired into 33's `AlertService`. `ai.alerts.enabled`
 * is the kill switch. The 33 `/v1/metrics` surface is untouched.
 */

import type { OnModuleDestroy } from "@nestjs/common";
import { AI_FEATURES, type AIFeature } from "@mandarin/shared-types";
import { config } from "../../../shared/config/index.js";
import { createLogger } from "../../../shared/utils/logger.js";
import type { AICostAlert } from "../types/ai-cost.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type { FeatureFlagStore } from "./feature-flag.store.js";
import type { QuotaCounterStore } from "./quota-counter.store.js";
import { utcDateKey } from "./quota-time.js";

const logger = createLogger("AICostAlertService");

export const AI_COST_ALERT_MIN_INTERVAL_MS = 60_000;
const DAY_MS = 86_400_000;
const TRAILING_DAYS = 7;

export interface AICostAlertServiceDeps {
  repository: AICallLogRepository;
  flags: FeatureFlagStore;
  counterStore: QuotaCounterStore;
  now?: () => Date;
  intervalMs?: number;
}

function alertKey(alert: AICostAlert): string {
  return alert.id === "ai_feature_spend_spike" ? `${alert.id}:${alert.surface ?? ""}` : alert.id;
}

function parseMicrosToUsd(raw: string | null): number {
  const micros = Number(raw ?? "0");
  return Number.isFinite(micros) && micros > 0 ? micros / 1_000_000 : 0;
}

export class AICostAlertService implements OnModuleDestroy {
  private readonly intervalMs: number;
  private readonly now: () => Date;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastRunMs = Number.NEGATIVE_INFINITY;
  private evaluating = false;
  private readonly firing = new Map<string, AICostAlert>();

  constructor(private readonly deps: AICostAlertServiceDeps) {
    const configured = deps.intervalMs ?? config.ai.costAlertIntervalMs;
    const safe = Number.isFinite(configured)
      ? Math.floor(configured)
      : AI_COST_ALERT_MIN_INTERVAL_MS;
    this.intervalMs = Math.max(AI_COST_ALERT_MIN_INTERVAL_MS, safe);
    this.now = deps.now ?? (() => new Date());
  }

  /** An AI call was recorded: check now, or once the minimum gap has passed. */
  onCallRecorded(): void {
    if (this.timer) return;
    const waitMs = this.lastRunMs + this.intervalMs - this.now().getTime();
    if (waitMs <= 0) {
      this.run();
      return;
    }
    this.timer = setTimeout(() => {
      this.timer = null;
      this.run();
    }, waitMs);
    this.timer.unref?.();
  }

  private run(): void {
    this.lastRunMs = this.now().getTime();
    void this.evaluate();
  }

  /** Drop a pending check. */
  onModuleDestroy(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  /**
   * Evaluate both alerts once and emit transition-only structured log lines.
   * Re-entrant ticks are skipped while a previous evaluation is running.
   * Never throws.
   */
  async evaluate(now: Date = this.now()): Promise<void> {
    if (this.evaluating) return;
    this.evaluating = true;
    try {
      const alerts = await this.computeFiringAlerts(now);
      const nextKeys = new Set(alerts.map(alertKey));

      for (const alert of alerts) {
        const key = alertKey(alert);
        if (this.firing.has(key)) continue;
        this.firing.set(key, alert);
        this.emit(alert, "firing");
      }

      for (const [key, alert] of Array.from(this.firing.entries())) {
        if (!nextKeys.has(key)) {
          this.firing.delete(key);
          this.emit(alert, "resolved");
        }
      }
    } catch (error) {
      logger.warn("Failed to evaluate AI cost alerts", error);
    } finally {
      this.evaluating = false;
    }
  }

  /** Current firing alerts for the cost snapshot (`alerts: []` on failure). */
  async getActiveAlerts(now: Date = this.now()): Promise<AICostAlert[]> {
    try {
      return await this.computeFiringAlerts(now);
    } catch (error) {
      logger.warn("Failed to compute active AI cost alerts", error);
      return [];
    }
  }

  private async computeFiringAlerts(now: Date): Promise<AICostAlert[]> {
    const enabled = await this.deps.flags.get<boolean>("ai.alerts.enabled");
    if (enabled === false) return [];

    const at = now.toISOString();
    const alerts: AICostAlert[] = [];

    try {
      const guestAlert = await this.evaluateGuestSpend(now, at);
      if (guestAlert) alerts.push(guestAlert);
    } catch (error) {
      logger.warn("Failed to evaluate ai_guest_spend_alert", error);
    }

    try {
      const spikes = await this.evaluateFeatureSpikes(now, at);
      alerts.push(...spikes);
    } catch (error) {
      logger.warn("Failed to evaluate ai_feature_spend_spike", error);
    }

    return alerts;
  }

  private async evaluateGuestSpend(now: Date, at: string): Promise<AICostAlert | null> {
    const capUsd = await this.deps.flags.get<number>("ai.cost.guestDailyBreakerUsd");
    const pct = await this.deps.flags.get<number>("ai.alerts.guestSpendAlertPct");
    if (!Number.isFinite(capUsd) || capUsd <= 0 || !Number.isFinite(pct) || pct <= 0) {
      return null;
    }

    const raw = await this.deps.counterStore.getString(`guestspend:${utcDateKey(now)}`);
    const valueUsd = parseMicrosToUsd(raw);
    const thresholdUsd = (capUsd * pct) / 100;
    if (valueUsd < thresholdUsd) return null;

    return {
      id: "ai_guest_spend_alert",
      severity: valueUsd >= capUsd ? "critical" : "warning",
      state: "firing",
      valueUsd,
      thresholdUsd,
      at,
    };
  }

  private async evaluateFeatureSpikes(now: Date, at: string): Promise<AICostAlert[]> {
    const multiplier = await this.deps.flags.get<number>("ai.alerts.featureSpendSpikeMultiplier");
    if (!Number.isFinite(multiplier) || multiplier <= 0) return [];

    const last24From = new Date(now.getTime() - DAY_MS);
    const trailingFrom = new Date(now.getTime() - (TRAILING_DAYS + 1) * DAY_MS);
    const trailingTo = last24From;

    const [last24, trailing] = await Promise.all([
      this.deps.repository.aggregateBySurface(last24From, now),
      this.deps.repository.aggregateBySurface(trailingFrom, trailingTo),
    ]);

    const trailingBySurface = new Map(trailing.map((row) => [row.surface, row]));
    const alerts: AICostAlert[] = [];

    for (const row of last24) {
      if (!(AI_FEATURES as readonly string[]).includes(row.surface)) continue;
      const surface = row.surface as AIFeature;
      const prior = trailingBySurface.get(surface);
      if (!prior || prior.calls === 0) continue; // zero-history surfaces skipped

      const trailingCostUsd = prior.costMicros / 1_000_000;
      if (trailingCostUsd <= 0) continue; // trailing mean 0 → no spike alert

      const dailyMeanUsd = trailingCostUsd / TRAILING_DAYS;
      const thresholdUsd = multiplier * dailyMeanUsd;
      const valueUsd = row.costMicros / 1_000_000;
      if (valueUsd <= 0 || valueUsd < thresholdUsd) continue;

      alerts.push({
        id: "ai_feature_spend_spike",
        severity: "warning",
        state: "firing",
        surface,
        valueUsd,
        thresholdUsd,
        at,
      });
    }

    return alerts;
  }

  private emit(alert: AICostAlert, state: "firing" | "resolved"): void {
    const level = alert.severity === "critical" ? "error" : "warn";
    logger.event(level, "alert", state === "firing" ? "alert firing" : "alert resolved", {
      alert: alert.id,
      severity: alert.severity,
      state,
      valueUsd: alert.valueUsd,
      thresholdUsd: alert.thresholdUsd,
      ...(alert.surface === undefined ? {} : { surface: alert.surface }),
    });
  }
}
