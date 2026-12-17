/**
 * @file apps/backend/src/modules/health/nest/health-nest.controller.ts
 * @description NestJS controller for the health split (Epic 33 / Story 33-3,
 * decisions D7–D10; routes from `ROUTE_PATTERNS`).
 *
 * Routes (all public, no auth):
 *   - `GET /api/v1/live`   — liveness. Always 200, no dependencies, no awaits:
 *                            `{ status: "ok", timestamp, uptime }`.
 *   - `GET /api/v1/ready`  — readiness. Live parallel dependency checks
 *                            (`redis`, `database`, `ttsCache`; 2 s timeout
 *                            each). 200 `status: "ready"` when all three are
 *                            ok, 503 `status: "not_ready"` otherwise. `gemini`
 *                            is informational (cached low-frequency monitor)
 *                            and never gates readiness.
 *   - `GET /api/v1/health` — legacy alias. Exact 5-key shape `{ status,
 *                            timestamp, uptime, services: { gemini, tts },
 *                            cache: { redis: { connected } } }`, 200, with the
 *                            unchanged 500 `HEALTH_CHECK_FAILED` branch when
 *                            response assembly throws. Values are re-sourced
 *                            with NO external/billed calls per probe:
 *                            `cache.redis.connected` from the live redis ping,
 *                            `services.tts` from the GCS TTS-cache probe,
 *                            `services.gemini` from the cached monitor
 *                            (`false` until the first interval check lands).
 *
 * Full `@Res()` mirror (as before): the success/error bodies are written with
 * `res.status(...).json(...)` directly — the Nest exception filter would
 * otherwise wrap errors into the `{ code, message, requestId }` envelope,
 * which the health endpoints deliberately do not emit.
 */

import { Controller, Get, Inject, Res } from "@nestjs/common";
import type { Response } from "express";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { createLogger } from "../../../shared/utils/logger.js";
import { HealthService, type HealthCheckResult } from "../services/health.service.js";
import { GeminiHealthMonitor, type GeminiHealthStatus } from "../services/gemini-health.monitor.js";

const logger = createLogger("HealthNestController");

/**
 * Decorator paths must stay literal strings so the route-inventory scanner
 * (`nest/guards/__tests__/optional-auth-coverage.test.ts`) can read them.
 * This invariant keeps the literals pinned to `ROUTE_PATTERNS` (the shared
 * route contract) and fails fast on drift.
 */
const ROUTE_SEGMENTS = { live: "live", ready: "ready", health: "health" } as const;

function assertRoutesMatchPatterns(): void {
  for (const key of Object.keys(ROUTE_SEGMENTS) as Array<keyof typeof ROUTE_SEGMENTS>) {
    const expected = `/v1/${ROUTE_SEGMENTS[key]}`;
    if (ROUTE_PATTERNS[key] !== expected) {
      throw new Error(
        `Failed to initialize health routes: ROUTE_PATTERNS.${key} "${ROUTE_PATTERNS[key]}" does not match "${expected}"`,
      );
    }
  }
}

assertRoutesMatchPatterns();

/** Unchecked Gemini status (mirrors the monitor's pre-first-check state). */
const UNCHECKED_GEMINI: GeminiHealthStatus = {
  ok: false,
  checkedAt: null,
  ageSeconds: null,
  stale: true,
};

function createBaseResponse(): { status: string; timestamp: string; uptime: number } {
  return {
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  };
}

function failedCheck(): HealthCheckResult {
  return { ok: false, latencyMs: 0 };
}

/**
 * NestJS controller for `/api/v1/live`, `/api/v1/ready` and the legacy
 * `/api/v1/health` alias (Epic 33 / Story 33-3).
 */
@Controller("v1")
export class HealthNestController {
  constructor(
    @Inject(HealthService) private readonly healthService: HealthService,
    @Inject(GeminiHealthMonitor) private readonly geminiMonitor: GeminiHealthMonitor,
  ) {}

  /**
   * GET /api/v1/live
   * Liveness probe — no dependencies, no awaits, always 200.
   */
  @Get("live")
  getLive(@Res() res: Response): void {
    res.status(200).json(createBaseResponse());
  }

  /**
   * GET /api/v1/ready
   * Readiness probe — live dependency checks in parallel; Gemini is
   * informational and never gates the status code.
   */
  @Get("ready")
  async getReady(@Res() res: Response): Promise<void> {
    try {
      const readiness = await this.healthService.checkReadiness();
      const gemini = this.geminiMonitor.getStatus();
      res.status(readiness.ok ? 200 : 503).json({
        status: readiness.ok ? "ready" : "not_ready",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        checks: readiness.checks,
        gemini,
      });
    } catch (error) {
      logger.error("Readiness check failed", error);
      res.status(503).json({
        status: "not_ready",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        checks: {
          redis: failedCheck(),
          database: failedCheck(),
          ttsCache: failedCheck(),
        },
        gemini: UNCHECKED_GEMINI,
      });
    }
  }

  /**
   * GET /api/v1/health
   * Legacy alias — exact 5-key shape, no external/billed calls per probe.
   */
  @Get("health")
  async checkHealth(@Res() res: Response): Promise<void> {
    try {
      const base = createBaseResponse();
      const [redis, ttsCache] = await Promise.all([
        this.healthService.checkRedis(),
        this.healthService.checkTtsCache(),
      ]);
      const gemini = this.geminiMonitor.getStatus();

      res.status(200).json({
        ...base,
        services: {
          gemini: gemini.ok,
          tts: ttsCache.ok,
        },
        cache: {
          redis: { connected: redis.ok },
        },
      });
    } catch (error) {
      logger.error("Health check failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      res.status(500).json({
        error: "Internal Server Error",
        code: "HEALTH_CHECK_FAILED",
        message: "Failed to perform health check",
      });
    }
  }
}
