/**
 * Unit tests for `HealthNestController` (Epic 33 / Story 33-3, D7–D10).
 *
 * `HealthService` and `GeminiHealthMonitor` are mocked (no Redis/DB/GCS, no
 * Gemini/TTS): covers `/live` (200, no deps, no awaits), `/ready` (200 + the
 * 503 matrix when any of redis/database/ttsCache fails, Gemini informational
 * and never gating), the legacy `/health` exact 5-key shape (values re-sourced
 * from the cached monitor + live redis/ttsCache checks) and the 500
 * `HEALTH_CHECK_FAILED` branch. Verifies NO Gemini check / TTS call per probe.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    event: vi.fn(),
  })),
}));

import { HealthNestController } from "../health-nest.controller.js";
import type { ReadinessResult } from "../../services/health.service.js";
import type { GeminiHealthStatus } from "../../services/gemini-health.monitor.js";

/** Minimal Express `Response` stub for the `@Res()` mirror. */
function resStub(): any {
  const res: Record<string, unknown> = { statusCode: 0, body: undefined };
  res.status = vi.fn(function (this: Record<string, unknown>, code: number) {
    this.statusCode = code;
    return this;
  });
  res.json = vi.fn(function (this: Record<string, unknown>, body: unknown) {
    this.body = body;
    return this;
  });
  return res;
}

function readyResult(overrides: Partial<ReadinessResult["checks"]> = {}): ReadinessResult {
  const checks = {
    redis: { ok: true, latencyMs: 3 },
    database: { ok: true, latencyMs: 12 },
    ttsCache: { ok: true, latencyMs: 8 },
    ...overrides,
  };
  return {
    ok: checks.redis.ok && checks.database.ok && checks.ttsCache.ok,
    checks,
  };
}

describe("HealthNestController (Story 33-3)", () => {
  let controller: HealthNestController;
  let mockHealthService: {
    checkReadiness: ReturnType<typeof vi.fn>;
    checkRedis: ReturnType<typeof vi.fn>;
    checkTtsCache: ReturnType<typeof vi.fn>;
    checkDatabase: ReturnType<typeof vi.fn>;
  };
  let mockMonitor: {
    getStatus: ReturnType<typeof vi.fn>;
    runCheck: ReturnType<typeof vi.fn>;
  };
  let geminiStatus: GeminiHealthStatus;

  beforeEach(() => {
    geminiStatus = {
      ok: true,
      checkedAt: "2026-12-17T11:45:00.000Z",
      ageSeconds: 900,
      stale: false,
    };
    mockHealthService = {
      checkReadiness: vi.fn(async () => readyResult()),
      checkRedis: vi.fn(async () => ({ ok: true, latencyMs: 3 })),
      checkTtsCache: vi.fn(async () => ({ ok: true, latencyMs: 8 })),
      checkDatabase: vi.fn(async () => ({ ok: true, latencyMs: 12 })),
    };
    mockMonitor = {
      getStatus: vi.fn(() => geminiStatus),
      runCheck: vi.fn(async () => undefined),
    };
    controller = new HealthNestController(mockHealthService as never, mockMonitor as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("GET /v1/live", () => {
    it("returns 200 always with { status, timestamp, uptime } and no dependencies", () => {
      const res = resStub();

      const result = controller.getLive(res);

      expect(result).toBeUndefined();
      expect(res.statusCode).toBe(200);
      expect(Object.keys(res.body).sort()).toEqual(["status", "timestamp", "uptime"]);
      expect(res.body).toMatchObject({ status: "ok" });
      expect(new Date(res.body.timestamp).toISOString()).toBe(res.body.timestamp);
      expect(typeof res.body.uptime).toBe("number");
      // No dependency checks, no Gemini monitor access, no awaits.
      expect(mockHealthService.checkReadiness).not.toHaveBeenCalled();
      expect(mockHealthService.checkRedis).not.toHaveBeenCalled();
      expect(mockHealthService.checkTtsCache).not.toHaveBeenCalled();
      expect(mockHealthService.checkDatabase).not.toHaveBeenCalled();
      expect(mockMonitor.getStatus).not.toHaveBeenCalled();
      expect(mockMonitor.runCheck).not.toHaveBeenCalled();
    });
  });

  describe("GET /v1/ready", () => {
    it("returns 200 status ready with all three live checks and informational gemini", async () => {
      const res = resStub();

      await controller.getReady(res);

      expect(res.statusCode).toBe(200);
      expect(Object.keys(res.body).sort()).toEqual([
        "checks",
        "gemini",
        "status",
        "timestamp",
        "uptime",
      ]);
      expect(res.body).toMatchObject({
        status: "ready",
        checks: {
          redis: { ok: true, latencyMs: 3 },
          database: { ok: true, latencyMs: 12 },
          ttsCache: { ok: true, latencyMs: 8 },
        },
        gemini: {
          ok: true,
          checkedAt: "2026-12-17T11:45:00.000Z",
          ageSeconds: 900,
          stale: false,
        },
      });
      expect(new Date(res.body.timestamp).toISOString()).toBe(res.body.timestamp);
      expect(typeof res.body.uptime).toBe("number");
      expect(mockHealthService.checkReadiness).toHaveBeenCalledTimes(1);
      // Gemini is read from the cached monitor — never triggered by a probe.
      expect(mockMonitor.getStatus).toHaveBeenCalledTimes(1);
      expect(mockMonitor.runCheck).not.toHaveBeenCalled();
    });

    it.each(["redis", "database", "ttsCache"] as const)(
      "returns 503 status not_ready when %s fails",
      async (failing) => {
        mockHealthService.checkReadiness.mockResolvedValue(
          readyResult({ [failing]: { ok: false, latencyMs: 5 } }),
        );
        const res = resStub();

        await controller.getReady(res);

        expect(res.statusCode).toBe(503);
        expect(res.body.status).toBe("not_ready");
        expect(res.body.checks[failing]).toEqual({ ok: false, latencyMs: 5 });
        expect(Object.keys(res.body.checks).sort()).toEqual(["database", "redis", "ttsCache"]);
        expect(res.body).toHaveProperty("gemini");
      },
    );

    it("gemini status never gates readiness (degraded/stale gemini still 200)", async () => {
      geminiStatus = {
        ok: false,
        checkedAt: "2026-12-17T10:00:00.000Z",
        ageSeconds: 7200,
        stale: true,
      };
      const res = resStub();

      await controller.getReady(res);

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe("ready");
      expect(res.body.gemini).toEqual(geminiStatus);
    });

    it("returns 503 not_ready in the same shape if readiness assembly throws", async () => {
      mockHealthService.checkReadiness.mockRejectedValue(new Error("boom"));
      const res = resStub();

      await controller.getReady(res);

      expect(res.statusCode).toBe(503);
      expect(res.body).toMatchObject({
        status: "not_ready",
        checks: {
          redis: { ok: false, latencyMs: 0 },
          database: { ok: false, latencyMs: 0 },
          ttsCache: { ok: false, latencyMs: 0 },
        },
      });
    });
  });

  describe("GET /v1/health (legacy alias)", () => {
    it("returns 200 with the exact 5-key shape and values from the live checks + cached gemini", async () => {
      const res = resStub();

      await controller.checkHealth(res);

      expect(res.statusCode).toBe(200);
      expect(Object.keys(res.body).sort()).toEqual([
        "cache",
        "services",
        "status",
        "timestamp",
        "uptime",
      ]);
      expect(res.body).toMatchObject({
        status: "ok",
        services: { gemini: true, tts: true },
        cache: { redis: { connected: true } },
      });
      expect(new Date(res.body.timestamp).toISOString()).toBe(res.body.timestamp);
      expect(typeof res.body.uptime).toBe("number");
      expect(mockHealthService.checkRedis).toHaveBeenCalledTimes(1);
      expect(mockHealthService.checkTtsCache).toHaveBeenCalledTimes(1);
      expect(mockHealthService.checkDatabase).not.toHaveBeenCalled();
      expect(mockMonitor.getStatus).toHaveBeenCalledTimes(1);
      expect(mockMonitor.runCheck).not.toHaveBeenCalled();
    });

    it("reports services.gemini false until the first cached monitor check lands", async () => {
      geminiStatus = { ok: false, checkedAt: null, ageSeconds: null, stale: true };
      const res = resStub();

      await controller.checkHealth(res);

      expect(res.statusCode).toBe(200);
      expect(res.body.services.gemini).toBe(false);
      expect(res.body.services.tts).toBe(true);
      expect(res.body.cache.redis.connected).toBe(true);
    });

    it("reports degraded tts/redis booleans while staying 200", async () => {
      mockHealthService.checkRedis.mockResolvedValue({ ok: false, latencyMs: 2000 });
      mockHealthService.checkTtsCache.mockResolvedValue({ ok: false, latencyMs: 2000 });
      const res = resStub();

      await controller.checkHealth(res);

      expect(res.statusCode).toBe(200);
      expect(res.body.services).toEqual({ gemini: true, tts: false });
      expect(res.body.cache).toEqual({ redis: { connected: false } });
    });

    it("returns 500 HEALTH_CHECK_FAILED { error, code, message } when assembly throws", async () => {
      const realDate = Date;
      const dateSpy = vi.spyOn(globalThis, "Date").mockImplementationOnce(
        class extends realDate {
          toISOString(): string {
            throw new Error("boom");
          }
        } as unknown as DateConstructor,
      );
      const res = resStub();

      await controller.checkHealth(res);

      dateSpy.mockRestore();
      expect(res.statusCode).toBe(500);
      expect(res.body).toEqual({
        error: "Internal Server Error",
        code: "HEALTH_CHECK_FAILED",
        message: "Failed to perform health check",
      });
    });
  });

  describe("no Gemini/TTS call on any probe path", () => {
    it("injects only HealthService and GeminiHealthMonitor (no GeminiService/AudioService)", () => {
      expect(HealthNestController.length).toBe(2);
    });

    it("never invokes the Gemini monitor check across live/ready/health probes", async () => {
      await controller.getLive(resStub());
      await controller.getReady(resStub());
      await controller.checkHealth(resStub());

      expect(mockMonitor.runCheck).not.toHaveBeenCalled();
    });
  });
});
