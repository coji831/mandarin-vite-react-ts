/**
 * @file apps/backend/src/modules/ai/nest/ai-cost-nest.controller.ts
 * @description `GET /api/v1/ai/cost` (Epic 34 / Story 34-10, decision D12).
 *
 * Route literal is pinned to `ROUTE_PATTERNS.aiCost` (`"/v1/ai/cost"`, mounted
 * under the `/api` global prefix). Guarded by `MetricsTokenGuard` with
 * `/v1/metrics` semantics: `METRICS_TOKEN` unset → 404, wrong/missing bearer →
 * 401 `{ code: "METRICS_UNAUTHORIZED" }`. `days` defaults to 30 and is clamped
 * to 1–180. Epic 33's `/v1/metrics` controller is not touched.
 */

import { Controller, Get, Inject, Query, UseGuards } from "@nestjs/common";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { AICostService } from "../services/ai-cost.service.js";
import { resolveMetricsWindowDays } from "../services/rag-metrics.service.js";
import { MetricsTokenGuard } from "../../../nest/guards/metrics-token.guard.js";
import type { AICostSnapshot } from "../types/ai-cost.js";

/**
 * Decorator paths must stay literal strings so the route-inventory scanners
 * can read them; this pins the literal to `ROUTE_PATTERNS.aiCost`.
 */
const AI_COST_ROUTE_PATH = "/v1/ai/cost";
if (ROUTE_PATTERNS.aiCost !== AI_COST_ROUTE_PATH) {
  throw new Error(
    `Failed to initialize AI cost route: ROUTE_PATTERNS.aiCost "${ROUTE_PATTERNS.aiCost}" does not match "${AI_COST_ROUTE_PATH}"`,
  );
}

const DEFAULT_DAYS = 30;

function parseDaysQuery(raw: unknown): number {
  if (typeof raw !== "string" || raw.trim() === "") return DEFAULT_DAYS;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return DEFAULT_DAYS;
  return resolveMetricsWindowDays(parsed);
}

@Controller("v1/ai")
export class AICostNestController {
  constructor(@Inject(AICostService) private readonly costService: AICostService) {}

  /**
   * GET /api/v1/ai/cost?days=30
   * 404 when `METRICS_TOKEN` is unset, 401 when the bearer is missing/wrong,
   * 200 `AICostSnapshot` otherwise.
   */
  @Get("cost")
  @UseGuards(MetricsTokenGuard)
  async getCost(@Query("days") days?: string): Promise<AICostSnapshot> {
    return this.costService.snapshot({ days: parseDaysQuery(days) });
  }
}
