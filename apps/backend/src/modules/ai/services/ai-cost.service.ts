/**
 * @file apps/backend/src/modules/ai/services/ai-cost.service.ts
 * @description Cost-per-feature snapshot for `GET /api/v1/ai/cost`
 *   (Epic 34 / Story 34-10, decision D12).
 *
 * Aggregates `AICallLog` by `surface` over a `createdAt`-bounded window
 * (calls, tokens, cost, fallback/schema rates, average latency), reads today's
 * guest spend + breaker state, delegates outcomes to `RagMetricsService` and
 * active alerts to `AICostAlertService`. Ledger or flag failures degrade
 * gracefully: the snapshot still returns (zeroed costs, empty alerts) and
 * never throws.
 */

import { AI_FEATURES, AI_QUOTA_DEFAULTS, type AIFeature } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import type {
  AICostAlert,
  AICostBySurface,
  AICostOutcomes,
  AICostSnapshot,
  AICostToday,
} from "../types/ai-cost.js";
import type { AICallLogSurfaceAggregate } from "../types/ai-call-log.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type { FeatureFlagStore } from "./feature-flag.store.js";
import type { QuotaCounterStore } from "./quota-counter.store.js";
import type { RagMetricsService } from "./rag-metrics.service.js";
import type { AICostAlertService } from "./ai-cost-alert.service.js";
import type { AiBreakerService } from "./ai-breaker.service.js";
import { resolveMetricsWindowDays } from "./rag-metrics.service.js";
import { utcDateKey } from "./quota-time.js";

const logger = createLogger("AICostService");

const DAY_MS = 86_400_000;

export interface AICostServiceDeps {
  repository: AICallLogRepository;
  flags: FeatureFlagStore;
  counterStore: QuotaCounterStore;
  ragMetrics: RagMetricsService;
  alerts: AICostAlertService;
  breaker: AiBreakerService;
  now?: () => Date;
}

export interface AICostBreakdown {
  bySurface: AICostBySurface[];
  totals: Omit<AICostBySurface, "surface">;
}

function ratio(numerator: number, denominator: number): number {
  return denominator <= 0 ? 0 : Math.max(0, numerator) / denominator;
}

/** Pure aggregation of `aggregateBySurface` rows into the snapshot breakdown. */
export function buildCostBreakdown(aggregates: AICallLogSurfaceAggregate[]): AICostBreakdown {
  const valid = aggregates.filter((row) =>
    (AI_FEATURES as readonly string[]).includes(row.surface),
  );

  const bySurface: AICostBySurface[] = valid
    .map((row) => ({
      surface: row.surface as AIFeature,
      calls: row.calls,
      inputTokens: row.inputTokens,
      outputTokens: row.outputTokens,
      costMicros: row.costMicros,
      costUsd: row.costMicros / 1_000_000,
      fallbackRate: ratio(row.fallbackCount, row.calls),
      schemaValidRate: ratio(row.schemaValidCount, row.calls),
      avgLatencyMs: row.calls <= 0 ? 0 : Math.round(row.latencyMsSum / row.calls),
    }))
    .sort((a, b) => a.surface.localeCompare(b.surface));

  let calls = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let costMicros = 0;
  let fallbackCount = 0;
  let schemaValidCount = 0;
  let latencyMsSum = 0;
  for (const row of valid) {
    calls += row.calls;
    inputTokens += row.inputTokens;
    outputTokens += row.outputTokens;
    costMicros += row.costMicros;
    fallbackCount += row.fallbackCount;
    schemaValidCount += row.schemaValidCount;
    latencyMsSum += row.latencyMsSum;
  }

  return {
    bySurface,
    totals: {
      calls,
      inputTokens,
      outputTokens,
      costMicros,
      costUsd: costMicros / 1_000_000,
      fallbackRate: ratio(fallbackCount, calls),
      schemaValidRate: ratio(schemaValidCount, calls),
      avgLatencyMs: calls <= 0 ? 0 : Math.round(latencyMsSum / calls),
    },
  };
}

function emptyBreakdown(): AICostBreakdown {
  return {
    bySurface: [],
    totals: {
      calls: 0,
      inputTokens: 0,
      outputTokens: 0,
      costMicros: 0,
      costUsd: 0,
      fallbackRate: 0,
      schemaValidRate: 0,
      avgLatencyMs: 0,
    },
  };
}

const EMPTY_OUTCOMES: AICostOutcomes = {
  sample: 0,
  schemaValidRate: 0,
  retrievalHitRate: null,
  redirectShare: null,
};

export class AICostService {
  private readonly now: () => Date;

  constructor(private readonly deps: AICostServiceDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  /** Build the `AICostSnapshot`; `days` is clamped 1–180 (default 30). */
  async snapshot(options: { days?: number } = {}): Promise<AICostSnapshot> {
    const days = resolveMetricsWindowDays(options.days);
    const now = this.now();
    const to = now;
    const from = new Date(now.getTime() - days * DAY_MS);

    let breakdown = emptyBreakdown();
    try {
      const aggregates = await this.deps.repository.aggregateBySurface(from, to);
      breakdown = buildCostBreakdown(aggregates);
    } catch (error) {
      logger.warn("Failed to aggregate AI cost by surface — returning zeroed totals", error);
    }

    const today = await this.readToday(now);

    let alerts: AICostAlert[] = [];
    try {
      alerts = await this.deps.alerts.getActiveAlerts(now);
    } catch (error) {
      logger.warn("Failed to read active AI cost alerts — returning an empty list", error);
      alerts = [];
    }

    let outcomes: AICostOutcomes = { ...EMPTY_OUTCOMES };
    try {
      const metrics = await this.deps.ragMetrics.compute(days);
      outcomes = {
        sample: metrics.sample,
        schemaValidRate: metrics.schemaValidRate,
        retrievalHitRate: metrics.retrievalHitRate,
        redirectShare: metrics.redirectShare,
      };
    } catch (error) {
      logger.warn("Failed to compute RAG outcome metrics — returning empty outcomes", error);
    }

    return {
      generatedAt: now.toISOString(),
      today,
      window: { days, from: from.toISOString(), to: to.toISOString() },
      bySurface: breakdown.bySurface,
      totals: breakdown.totals,
      alerts,
      outcomes,
    };
  }

  private async readToday(now: Date): Promise<AICostToday> {
    let guestSpendUsd = 0;
    let breakerCapUsd: number = AI_QUOTA_DEFAULTS.guestDailyBreakerUsd;
    let breakerTrip = false;
    let cacheOnlyUntil: string | null = null;

    try {
      const raw = await this.deps.counterStore.getString(`guestspend:${utcDateKey(now)}`);
      const micros = Number(raw ?? "0");
      guestSpendUsd = Number.isFinite(micros) && micros > 0 ? micros / 1_000_000 : 0;
    } catch (error) {
      logger.warn("Failed to read today's guest spend — defaulting to 0", error);
    }

    try {
      const cap = await this.deps.flags.get<number>("ai.cost.guestDailyBreakerUsd");
      if (typeof cap === "number" && Number.isFinite(cap) && cap >= 0) {
        breakerCapUsd = cap;
      }
    } catch (error) {
      logger.warn("Failed to read the guest breaker cap flag — using the built-in default", error);
    }

    try {
      const status = await this.deps.breaker.status(now);
      breakerTrip = status.active;
      cacheOnlyUntil = status.until;
    } catch (error) {
      logger.warn("Failed to read the guest breaker state", error);
    }

    return { guestSpendUsd, breakerCapUsd, breakerTrip, cacheOnlyUntil };
  }
}
