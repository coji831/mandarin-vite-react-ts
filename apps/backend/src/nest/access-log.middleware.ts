/**
 * @file apps/backend/src/nest/access-log.middleware.ts
 * @description Access-log + request-metrics middleware
 * (Epic 33 / Story 33-2, decision D6).
 *
 * Mounted in `configureNestShellApp` after `requestIdMiddleware` and before
 * the rate limiters, so every non-probe request — including 429s produced by a
 * limiter — emits one structured `http_request` line carrying its requestId
 * and feeds `metricsRegistry.recordRequest`.
 *
 * Rules (D5/D6):
 *   - `req.path` only — never query strings, headers, cookies or bodies.
 *   - Probe / docs paths are excluded from BOTH the log line and the request
 *     metrics: `/api/v1/live`, `/api/v1/ready`, `/api/v1/health`, `/api-docs*`,
 *     `/favicon.ico`.
 *   - No sampling.
 *   - `ACCESS_LOG_ENABLED` (default `true`) is the ops kill-switch: `"false"`
 *     suppresses the log line only — metrics still record.
 *   - Duration is measured with `process.hrtime.bigint()` from middleware
 *     entry to the response `finish` event, in whole milliseconds.
 */

import type { NextFunction, Request, Response } from "express";
import { config } from "../shared/config/index.js";
import { metricsRegistry } from "../shared/observability/metrics-registry.js";
import { createLogger } from "../shared/utils/logger.js";

const logger = createLogger("AccessLog");

const EXCLUDED_EXACT_PATHS = new Set([
  "/api/v1/live",
  "/api/v1/ready",
  "/api/v1/health",
  "/favicon.ico",
]);

const EXCLUDED_PATH_PREFIXES = ["/api-docs"];

/** True when a request path is excluded from access logging and request metrics. */
export function isExcludedPath(path: string): boolean {
  if (EXCLUDED_EXACT_PATHS.has(path)) return true;
  return EXCLUDED_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/**
 * Express middleware: measures request duration, logs one `http_request` line
 * on `res.on("finish")` and records the request in the in-process metrics
 * registry.
 */
export function accessLogMiddleware(req: Request, res: Response, next: NextFunction): void {
  const path = req.path;
  if (isExcludedPath(path)) {
    next();
    return;
  }

  const method = req.method;
  const requestId = req.requestId;
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Math.round(Number(process.hrtime.bigint() - start) / 1_000_000);
    const status = res.statusCode;

    metricsRegistry.recordRequest({ method, status, durationMs });

    if (config.observability.accessLogEnabled) {
      logger.requestCompleted(method, path, durationMs, { status, requestId });
    }
  });

  next();
}
