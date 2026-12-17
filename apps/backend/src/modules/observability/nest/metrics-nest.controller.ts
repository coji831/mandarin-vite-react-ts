/**
 * @file apps/backend/src/modules/observability/nest/metrics-nest.controller.ts
 * @description NestJS controller for the bearer-guarded metrics snapshot
 * (Epic 33 / Story 33-4, decision D12).
 *
 * Route: `GET /api/v1/metrics` (`ROUTE_PATTERNS.metrics`, mounted under the
 * `/api` global prefix).
 *   - `METRICS_TOKEN` unset/empty → **404** — the surface stays dark and
 *     there is no default secret (security.md §2).
 *   - Missing/malformed/wrong `Authorization: Bearer <token>` → **401**
 *     `{ code: "METRICS_UNAUTHORIZED", message: "Unauthorized", requestId }`
 *     (thrown `UnauthorizedException`; the global `AppExceptionFilter` adds
 *     `requestId`).
 *   - Valid token → **200** JSON snapshot: the in-process metrics registry
 *     (`timestamp`, `uptimeSeconds`, `requests`, `latencyMs`, `cache.redis`)
 *     plus the `alerts` block from `AlertService.getStatus()` (Story 33-5).
 *
 * The token comparison uses `crypto.timingSafeEqual` over SHA-256 digests so
 * unequal-length tokens are still compared in constant time (and never
 * short-circuit on length). The token is never logged.
 */

import {
  Controller,
  Get,
  Inject,
  NotFoundException,
  Req,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import {
  metricsRegistry,
  type MetricsSnapshot,
} from "../../../shared/observability/metrics-registry.js";
import { OBSERVABILITY_CONFIG, type ObservabilityConfig } from "../observability.config.js";
import { AlertService, type AlertStatusSnapshot } from "../services/alert.service.js";

/** `GET /api/v1/metrics` body: registry snapshot + alert-evaluator state. */
export type MetricsResponse = MetricsSnapshot & { alerts: AlertStatusSnapshot };

/**
 * Decorator paths must stay literal strings so the route-inventory scanner
 * (`nest/guards/__tests__/optional-auth-coverage.test.ts`) can read them.
 * This invariant pins the literal to `ROUTE_PATTERNS.metrics` and fails fast
 * on drift.
 */
const METRICS_ROUTE_PATH = "/v1/metrics";
if (ROUTE_PATTERNS.metrics !== METRICS_ROUTE_PATH) {
  throw new Error(
    `Failed to initialize metrics route: ROUTE_PATTERNS.metrics "${ROUTE_PATTERNS.metrics}" does not match "${METRICS_ROUTE_PATH}"`,
  );
}

const BEARER_HEADER_PATTERN = /^Bearer\s+(\S+)$/i;

/**
 * Extract the bearer token from an `Authorization` header value.
 * Returns null for anything that is not a well-formed `Bearer <token>`.
 */
function extractBearerToken(header: string | undefined): string | null {
  if (typeof header !== "string") return null;
  const match = BEARER_HEADER_PATTERN.exec(header.trim());
  return match ? match[1] : null;
}

/**
 * Constant-time string comparison. Both inputs are hashed to fixed-length
 * SHA-256 digests first so `timingSafeEqual` never throws on a length
 * mismatch and token length does not leak through timing.
 */
function tokensMatch(presented: string, expected: string): boolean {
  const presentedDigest = createHash("sha256").update(presented, "utf8").digest();
  const expectedDigest = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(presentedDigest, expectedDigest);
}

@Controller("v1")
export class MetricsNestController {
  constructor(
    @Inject(OBSERVABILITY_CONFIG) private readonly observabilityConfig: ObservabilityConfig,
    @Inject(AlertService) private readonly alertService: AlertService,
  ) {}

  /**
   * GET /api/v1/metrics
   * 404 when the surface is disabled (no token configured), 401 when the
   * bearer token is missing or wrong, 200 with the JSON snapshot otherwise.
   */
  @Get("metrics")
  getMetrics(@Req() req: Request): MetricsResponse {
    const expectedToken = this.observabilityConfig.metricsToken;
    if (!expectedToken) {
      throw new NotFoundException({
        code: "NOT_FOUND",
        message: "Failed to get metrics",
      });
    }

    const presentedToken = extractBearerToken(req.headers.authorization);
    if (presentedToken === null || !tokensMatch(presentedToken, expectedToken)) {
      throw new UnauthorizedException({
        code: "METRICS_UNAUTHORIZED",
        message: "Unauthorized",
      });
    }

    return {
      ...metricsRegistry.snapshot(),
      alerts: this.alertService.getStatus(),
    };
  }
}
