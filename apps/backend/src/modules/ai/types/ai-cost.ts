/**
 * @file apps/backend/src/modules/ai/types/ai-cost.ts
 * @description Cost-surface response contract (`GET /api/v1/ai/cost`,
 *   Epic 34 / Story 34-10, decision D12). Mirrors the epic README's
 *   `AICostSnapshot` shape.
 */

import type { AIFeature } from "@mandarin/shared-types";

export interface AICostBySurface {
  surface: AIFeature;
  calls: number;
  inputTokens: number;
  outputTokens: number;
  costMicros: number;
  costUsd: number;
  fallbackRate: number;
  schemaValidRate: number;
  avgLatencyMs: number;
}

export type AICostAlertId = "ai_guest_spend_alert" | "ai_feature_spend_spike";

export interface AICostAlert {
  id: AICostAlertId;
  severity: "warning" | "critical";
  state: "firing" | "resolved";
  surface?: AIFeature;
  valueUsd: number;
  thresholdUsd: number;
  at: string;
}

export interface AICostToday {
  guestSpendUsd: number;
  breakerCapUsd: number;
  breakerTrip: boolean;
  cacheOnlyUntil: string | null;
}

export interface AICostWindow {
  days: number;
  from: string;
  to: string;
}

export interface AICostOutcomes {
  sample: number;
  schemaValidRate: number;
  retrievalHitRate: number | null;
  redirectShare: number | null;
}

export interface AICostSnapshot {
  generatedAt: string;
  today: AICostToday;
  window: AICostWindow;
  bySurface: AICostBySurface[];
  totals: Omit<AICostBySurface, "surface">;
  alerts: AICostAlert[];
  outcomes: AICostOutcomes;
}
