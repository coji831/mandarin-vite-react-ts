/**
 * Unit tests for `MetricsNestController` (Epic 33 / Stories 33-4, 33-5).
 *
 * Auth matrix: `METRICS_TOKEN` unset/empty -> 404; missing/malformed/wrong
 * bearer -> 401 `METRICS_UNAUTHORIZED`; valid bearer -> 200 JSON snapshot.
 * Covers the snapshot shape including the `alerts` block injected from
 * `AlertService.getStatus()` (Story 33-5), cache hit/miss counters fed from
 * the registry, `crypto.timingSafeEqual` exercised on every token comparison,
 * and the global `AppExceptionFilter` serializing the 401 with `requestId`.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

vi.mock("node:crypto", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:crypto")>();
  return {
    ...actual,
    timingSafeEqual: vi.fn(actual.timingSafeEqual),
  };
});

import { timingSafeEqual } from "node:crypto";
import { NotFoundException, UnauthorizedException, type ArgumentsHost } from "@nestjs/common";
import type { Request, Response } from "express";
import { MetricsNestController } from "../metrics-nest.controller.js";
import type { ObservabilityConfig } from "../../observability.config.js";
import type { AlertService, AlertStatusSnapshot } from "../../services/alert.service.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import {
  metricsRegistry,
  recordCacheHit,
  recordCacheMiss,
} from "../../../../shared/observability/metrics-registry.js";

const timingSafeEqualMock = vi.mocked(timingSafeEqual);

const DEFAULT_ALERTS: AlertStatusSnapshot = {
  error_rate: { state: "ok", value: 0, threshold: 0.05 },
  redis_connectivity: { state: "ok" },
  gemini_failure: { state: "ok" },
  tts_failure: { state: "ok" },
};

function makeController(
  observabilityConfig: ObservabilityConfig,
  alerts: AlertStatusSnapshot = DEFAULT_ALERTS,
): MetricsNestController {
  const alertService = { getStatus: vi.fn(() => alerts) } as unknown as AlertService;
  return new MetricsNestController(observabilityConfig, alertService);
}

function makeReq(authorization?: string): Request {
  const headers: Record<string, string> = {};
  if (authorization !== undefined) headers.authorization = authorization;
  return { headers, requestId: "req-metrics-test" } as unknown as Request;
}

function catchError(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("expected handler to throw");
}

function fakeExceptionHost(req: { requestId?: string }): {
  host: ArgumentsHost;
  status: ReturnType<typeof vi.fn>;
  json: ReturnType<typeof vi.fn>;
} {
  const status = vi.fn();
  const json = vi.fn();
  const res = { status, json } as unknown as Response;
  status.mockReturnValue(res);
  const host = {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => res,
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe("MetricsNestController (Story 33-4)", () => {
  const TOKEN = "test-metrics-token-value";

  beforeEach(() => {
    metricsRegistry.reset();
    vi.clearAllMocks();
  });

  afterEach(() => {
    metricsRegistry.reset();
    vi.restoreAllMocks();
  });

  describe("METRICS_TOKEN unset -> 404", () => {
    it("returns 404 even with a bearer header when the token is null", () => {
      const controller = makeController({ metricsToken: null });

      const error = catchError(() => controller.getMetrics(makeReq(`Bearer ${TOKEN}`)));

      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getStatus()).toBe(404);
      expect((error as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to get metrics",
      });
      expect(timingSafeEqualMock).not.toHaveBeenCalled();
    });

    it("treats an empty token as unset (no default secret)", () => {
      const controller = makeController({ metricsToken: "" });

      const error = catchError(() => controller.getMetrics(makeReq("Bearer anything")));

      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getStatus()).toBe(404);
      expect(timingSafeEqualMock).not.toHaveBeenCalled();
    });
  });

  describe("missing / malformed / wrong bearer -> 401 METRICS_UNAUTHORIZED", () => {
    it("rejects a missing Authorization header with 401 and the error envelope payload", () => {
      const controller = makeController({ metricsToken: TOKEN });

      const error = catchError(() => controller.getMetrics(makeReq()));

      expect(error).toBeInstanceOf(UnauthorizedException);
      expect((error as UnauthorizedException).getStatus()).toBe(401);
      expect((error as UnauthorizedException).getResponse()).toEqual({
        code: "METRICS_UNAUTHORIZED",
        message: "Unauthorized",
      });
      expect(timingSafeEqualMock).not.toHaveBeenCalled();
    });

    it.each(["", "Bearer", "Bearer   ", "Basic abc", "Token abc", "Bearer a b"])(
      "rejects malformed header %j with 401",
      (header) => {
        const controller = makeController({ metricsToken: TOKEN });

        const error = catchError(() => controller.getMetrics(makeReq(header)));

        expect(error).toBeInstanceOf(UnauthorizedException);
        expect((error as UnauthorizedException).getStatus()).toBe(401);
        expect(timingSafeEqualMock).not.toHaveBeenCalled();
      },
    );

    it.each([
      ["wrong token, same length", "test-metrics-token-valuX"],
      ["wrong token, different length", "short"],
    ])("rejects a wrong bearer (%s) with 401 via timingSafeEqual", (_label, presented) => {
      const controller = makeController({ metricsToken: TOKEN });

      const error = catchError(() => controller.getMetrics(makeReq(`Bearer ${presented}`)));

      expect(error).toBeInstanceOf(UnauthorizedException);
      expect((error as UnauthorizedException).getStatus()).toBe(401);
      expect((error as UnauthorizedException).getResponse()).toEqual({
        code: "METRICS_UNAUTHORIZED",
        message: "Unauthorized",
      });
      // SHA-256 digests are fixed-length, so timingSafeEqual always runs.
      expect(timingSafeEqualMock).toHaveBeenCalledTimes(1);
      const [a, b] = timingSafeEqualMock.mock.calls[0];
      expect(a).toHaveLength(32);
      expect(b).toHaveLength(32);
    });

    it("AppExceptionFilter serializes the 401 with code, message and requestId", () => {
      const stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
      const controller = makeController({ metricsToken: TOKEN });
      const error = catchError(() => controller.getMetrics(makeReq("Bearer wrong")));
      const { host, status, json } = fakeExceptionHost({ requestId: "req-metrics-401" });

      new AppExceptionFilter().catch(error, host);

      expect(status).toHaveBeenCalledWith(401);
      expect(json).toHaveBeenCalledWith({
        code: "METRICS_UNAUTHORIZED",
        message: "Unauthorized",
        requestId: "req-metrics-401",
      });
      stderrSpy.mockRestore();
    });
  });

  describe("valid bearer -> 200 snapshot", () => {
    it("returns the metrics registry snapshot for the correct token", () => {
      const controller = makeController({ metricsToken: TOKEN });

      const result = controller.getMetrics(makeReq(`Bearer ${TOKEN}`));
      const expected = metricsRegistry.snapshot();

      expect(result.timestamp).toEqual(expect.any(String));
      expect(result.uptimeSeconds).toEqual(expect.any(Number));
      expect(result.requests).toEqual(expected.requests);
      expect(result.latencyMs).toEqual(expected.latencyMs);
      expect(result.cache).toEqual(expected.cache);
      expect(Object.keys(result)).toEqual([
        "timestamp",
        "uptimeSeconds",
        "requests",
        "latencyMs",
        "cache",
        "alerts",
      ]);
      expect(Object.keys(result.requests)).toEqual([
        "total",
        "windowSeconds",
        "ratePerMinute",
        "errorRate",
        "errorWindowSeconds",
        "byStatusClass",
        "byMethod",
      ]);
      expect(Object.keys(result.requests.byStatusClass)).toEqual(["2xx", "3xx", "4xx", "5xx"]);
      expect(Object.keys(result.latencyMs)).toEqual(["count", "p50", "p95", "p99", "max"]);
      expect(result.cache).toEqual({
        redis: { hits: 0, misses: 0, total: 0, hitRate: null },
      });
      expect(result.alerts).toEqual(DEFAULT_ALERTS);
      expect(Object.keys(result.alerts)).toEqual([
        "error_rate",
        "redis_connectivity",
        "gemini_failure",
        "tts_failure",
      ]);
      expect(timingSafeEqualMock).toHaveBeenCalledTimes(1);
    });

    it("injects the AlertService status into the alerts block", () => {
      const alerts: AlertStatusSnapshot = {
        error_rate: { state: "firing", value: 0.12, threshold: 0.05 },
        redis_connectivity: { state: "firing" },
        gemini_failure: { state: "ok" },
        tts_failure: { state: "ok" },
      };
      const controller = makeController({ metricsToken: TOKEN }, alerts);

      const result = controller.getMetrics(makeReq(`Bearer ${TOKEN}`));

      expect(result.alerts).toEqual(alerts);
    });

    it("accepts a case-insensitive bearer scheme", () => {
      const controller = makeController({ metricsToken: TOKEN });

      const result = controller.getMetrics(makeReq(`bearer ${TOKEN}`));

      expect(result.cache.redis.hits).toBe(0);
      expect(timingSafeEqualMock).toHaveBeenCalledTimes(1);
    });

    it("reflects recorded Redis cache hits/misses in cache.redis.hitRate", () => {
      const controller = makeController({ metricsToken: TOKEN });
      recordCacheHit();
      recordCacheHit();
      recordCacheMiss();

      const result = controller.getMetrics(makeReq(`Bearer ${TOKEN}`));

      expect(result.cache.redis.hits).toBe(2);
      expect(result.cache.redis.misses).toBe(1);
      expect(result.cache.redis.total).toBe(3);
      expect(result.cache.redis.hitRate).toBeCloseTo(2 / 3);
    });
  });
});
