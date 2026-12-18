/**
 * @file apps/backend/src/modules/ai/services/rag-metrics.service.ts
 * @description RAG-1 outcome metrics (Epic 34 / Story 34-9, decision D11).
 *
 *   - `retrievalHitRate = count(retrievalHit=true) / count(calls on retrieval
 *     surfaces with retrievalHit non-null)` — null when the denominator is 0.
 *   - `redirectShare = count(redirect=true) / count(rows with outcome
 *     non-null)` — null when the denominator is 0.
 *   - `sample` = calls inside the `createdAt`-bounded window; `schemaValidRate`
 *     = schema-valid calls / sample (0 when sample is 0).
 *
 * Retrieval surfaces are the two RAG call sites (`explain`, `conversation`);
 * `retrievalHit` on any other surface is ignored by the hit-rate formula.
 * Live outcome producers arrive with epics 42/43 — this story is built and
 * tested on the committed golden-set fixtures.
 */

import type { AIFeature } from "@mandarin/shared-types";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type { AICallLogOutcomeAggregate } from "../types/ai-call-log.js";

/** Surfaces that can carry retrieval outcomes (Explain + Conversation). */
export const RETRIEVAL_SURFACES: readonly AIFeature[] = ["explain", "conversation"];

export const RAG_METRICS_DEFAULT_WINDOW_DAYS = 30;
export const RAG_METRICS_MIN_WINDOW_DAYS = 1;
export const RAG_METRICS_MAX_WINDOW_DAYS = 180;

const DAY_MS = 86_400_000;

export interface RagMetrics {
  retrievalHitRate: number | null;
  redirectShare: number | null;
  sample: number;
  schemaValidRate: number;
}

export interface RagMetricsServiceDeps {
  repository: AICallLogRepository;
  now?: () => Date;
}

/** Clamp a requested window to [1, 180] days; invalid → default 30. */
export function resolveMetricsWindowDays(days: unknown): number {
  if (typeof days !== "number" || !Number.isFinite(days)) {
    return RAG_METRICS_DEFAULT_WINDOW_DAYS;
  }
  const rounded = Math.floor(days);
  if (rounded < RAG_METRICS_MIN_WINDOW_DAYS) return RAG_METRICS_MIN_WINDOW_DAYS;
  if (rounded > RAG_METRICS_MAX_WINDOW_DAYS) return RAG_METRICS_MAX_WINDOW_DAYS;
  return rounded;
}

/** Pure rate computation from bounded aggregate counts. */
export function computeRagMetrics(aggregate: AICallLogOutcomeAggregate): RagMetrics {
  const sample = Math.max(0, aggregate.sample);
  const retrievalDenominator = Math.max(0, aggregate.retrievalDenominator);
  const outcomeDenominator = Math.max(0, aggregate.outcomeDenominator);

  return {
    retrievalHitRate:
      retrievalDenominator === 0
        ? null
        : Math.max(0, aggregate.retrievalHitCount) / retrievalDenominator,
    redirectShare:
      outcomeDenominator === 0 ? null : Math.max(0, aggregate.redirectCount) / outcomeDenominator,
    sample,
    schemaValidRate: sample === 0 ? 0 : Math.max(0, aggregate.schemaValidCount) / sample,
  };
}

export class RagMetricsService {
  private readonly now: () => Date;

  constructor(private readonly deps: RagMetricsServiceDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  /**
   * Compute RAG-1 metrics over the last `windowDays` (clamped 1–180; default
   * 30) with `createdAt`-bounded aggregate queries (partition pruning).
   */
  async compute(windowDays: number = RAG_METRICS_DEFAULT_WINDOW_DAYS): Promise<RagMetrics> {
    const days = resolveMetricsWindowDays(windowDays);
    const to = this.now();
    const from = new Date(to.getTime() - days * DAY_MS);
    const aggregate = await this.deps.repository.aggregateOutcomes(from, to, RETRIEVAL_SURFACES);
    return computeRagMetrics(aggregate);
  }
}
