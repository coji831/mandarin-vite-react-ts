/**
 * Unit tests for `AlertService` (Epic 33 / Story 33-5, decision D14).
 *
 * Fake timers + mocked health checks / cached Gemini status (no Redis/DB/GCS,
 * no Gemini/TTS calls). Covers the error-rate signal (silent below threshold,
 * min-sample guard, breach fires once, sustained breach no repeat, resolve
 * line, configurable window), the confirmation-counted signals (redis 2-strike
 * + resolve on one success, gemini cached status, tts live probe), severity /
 * level mapping, `getStatus()` shape, the interval lifecycle (configured
 * interval, `unref()`, cleanup on destroy) and probe-throw resilience.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { eventMock } = vi.hoisted(() => ({ eventMock: vi.fn() }));

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    event: eventMock,
  })),
}));

import { config } from "../../../../shared/config/index.js";
import {
  metricsRegistry,
  recordRequest,
} from "../../../../shared/observability/metrics-registry.js";
import {
  AlertService,
  ALERT_EVENT,
  type AlertGeminiStatusProvider,
  type AlertHealthChecks,
  type AlertServiceOptions,
} from "../alert.service.js";

const DEFAULT_OPTIONS: AlertServiceOptions = {
  evalIntervalMs: 60_000,
  errorRateThreshold: 0.05,
  errorRateWindowSeconds: 300,
  errorRateMinRequests: 20,
  confirmations: 2,
};

function createDeps() {
  const checkRedis = vi.fn(async () => ({ ok: true, latencyMs: 0 }));
  const checkTtsCache = vi.fn(async () => ({ ok: true, latencyMs: 0 }));
  const getStatus = vi.fn(() => ({
    ok: true,
    checkedAt: "2026-12-17T00:00:00.000Z",
    ageSeconds: 0,
    stale: false,
  }));
  const healthChecks: AlertHealthChecks = { checkRedis, checkTtsCache };
  const geminiStatus: AlertGeminiStatusProvider = { getStatus };
  return { checkRedis, checkTtsCache, getStatus, healthChecks, geminiStatus };
}

function createService(
  deps: ReturnType<typeof createDeps>,
  overrides: AlertServiceOptions = {},
): AlertService {
  return new AlertService(deps.healthChecks, deps.geminiStatus, {
    ...DEFAULT_OPTIONS,
    ...overrides,
  });
}

function recordStatuses(statuses: number[]): void {
  for (const status of statuses) {
    recordRequest({ method: "GET", status, durationMs: 5 });
  }
}

/** Transition lines for one signal: `[level, event, message, context]`. */
function alertCalls(alert: string): unknown[][] {
  return eventMock.mock.calls.filter((call) => {
    const context = call[3] as { alert?: string } | undefined;
    return context?.alert === alert;
  });
}

describe("AlertService (Story 33-5)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-17T00:00:00.000Z"));
    metricsRegistry.reset();
    eventMock.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    metricsRegistry.reset();
  });

  describe("getStatus()", () => {
    it("returns the /metrics alerts block shape before any evaluation", () => {
      const deps = createDeps();
      const service = createService(deps);

      expect(service.getStatus()).toEqual({
        error_rate: { state: "ok", value: 0, threshold: 0.05 },
        redis_connectivity: { state: "ok" },
        gemini_failure: { state: "ok" },
        tts_failure: { state: "ok" },
      });
    });
  });

  describe("error_rate signal", () => {
    it("stays silent below the threshold and records the evaluated value", async () => {
      const deps = createDeps();
      const service = createService(deps);
      recordStatuses([...Array(20).fill(200), 500]); // 1/21 ≈ 0.0476 < 0.05

      await service.evaluate();

      expect(alertCalls("error_rate")).toHaveLength(0);
      const status = service.getStatus().error_rate;
      expect(status.state).toBe("ok");
      expect(status.value).toBeCloseTo(1 / 21);
    });

    it("applies the min-sample guard: a high ratio below 20 requests never fires", async () => {
      const deps = createDeps();
      const service = createService(deps);
      recordStatuses([500, 500, 500]); // 100% errors but only 3 samples

      await service.evaluate();

      expect(alertCalls("error_rate")).toHaveLength(0);
      expect(service.getStatus().error_rate).toEqual({ state: "ok", value: 1, threshold: 0.05 });
    });

    it("fires once on breach with warning severity + windowSeconds context", async () => {
      const deps = createDeps();
      const service = createService(deps);
      recordStatuses([...Array(18).fill(200), 500, 500]); // 2/20 = 0.1 >= 0.05

      await service.evaluate();

      expect(alertCalls("error_rate")).toEqual([
        [
          "warn",
          ALERT_EVENT,
          "alert firing",
          {
            alert: "error_rate",
            severity: "warning",
            state: "firing",
            value: 0.1,
            threshold: 0.05,
            windowSeconds: 300,
          },
        ],
      ]);
      expect(service.getStatus().error_rate).toEqual({
        state: "firing",
        value: 0.1,
        threshold: 0.05,
      });
    });

    it("does not repeat the log line while the breach is sustained", async () => {
      const deps = createDeps();
      const service = createService(deps);
      recordStatuses([...Array(18).fill(200), 500, 500]);

      await service.evaluate();
      await service.evaluate();
      await service.evaluate();

      expect(alertCalls("error_rate")).toHaveLength(1);
      expect(service.getStatus().error_rate.state).toBe("firing");
    });

    it("emits exactly one resolved line when the error rate recovers", async () => {
      const deps = createDeps();
      const service = createService(deps);
      recordStatuses([...Array(18).fill(200), 500, 500]);
      await service.evaluate();

      recordStatuses(Array(30).fill(200)); // 2/50 = 0.04 < 0.05
      await service.evaluate();
      await service.evaluate();

      const calls = alertCalls("error_rate");
      expect(calls).toHaveLength(2);
      expect(calls[1]).toEqual([
        "warn",
        ALERT_EVENT,
        "alert resolved",
        {
          alert: "error_rate",
          severity: "warning",
          state: "resolved",
          value: 0.04,
          threshold: 0.05,
          windowSeconds: 300,
        },
      ]);
      expect(service.getStatus().error_rate.state).toBe("ok");
    });

    it("resolves when the configured window ages out the breaching bucket", async () => {
      const deps = createDeps();
      const service = createService(deps, { errorRateWindowSeconds: 60 });
      recordStatuses([...Array(18).fill(200), 500, 500]);
      await service.evaluate();
      expect(service.getStatus().error_rate.state).toBe("firing");

      vi.setSystemTime(new Date("2026-12-17T00:02:00.000Z"));
      await service.evaluate();

      const calls = alertCalls("error_rate");
      expect(calls).toHaveLength(2);
      expect(calls[1]?.[3]).toMatchObject({
        state: "resolved",
        value: 0,
        windowSeconds: 60,
      });
      expect(service.getStatus().error_rate.state).toBe("ok");
    });
  });

  describe("redis_connectivity signal", () => {
    it("needs two consecutive failures to fire and one success to resolve", async () => {
      const deps = createDeps();
      deps.checkRedis.mockResolvedValue({ ok: false, latencyMs: 5 });
      const service = createService(deps);

      await service.evaluate();
      expect(alertCalls("redis_connectivity")).toHaveLength(0);
      expect(service.getStatus().redis_connectivity.state).toBe("ok");

      await service.evaluate();
      expect(alertCalls("redis_connectivity")).toEqual([
        [
          "error",
          ALERT_EVENT,
          "alert firing",
          {
            alert: "redis_connectivity",
            severity: "critical",
            state: "firing",
            value: 2,
            threshold: 2,
          },
        ],
      ]);
      expect(service.getStatus().redis_connectivity.state).toBe("firing");

      // Sustained failure — no repeat.
      await service.evaluate();
      expect(alertCalls("redis_connectivity")).toHaveLength(1);

      deps.checkRedis.mockResolvedValue({ ok: true, latencyMs: 1 });
      await service.evaluate();

      const calls = alertCalls("redis_connectivity");
      expect(calls).toHaveLength(2);
      expect(calls[1]).toEqual([
        "error",
        ALERT_EVENT,
        "alert resolved",
        {
          alert: "redis_connectivity",
          severity: "critical",
          state: "resolved",
          value: 0,
          threshold: 2,
        },
      ]);
      expect(service.getStatus().redis_connectivity.state).toBe("ok");
    });

    it("resets the failure streak when a probe succeeds in between", async () => {
      const deps = createDeps();
      const service = createService(deps);

      deps.checkRedis.mockResolvedValue({ ok: false, latencyMs: 5 });
      await service.evaluate();
      deps.checkRedis.mockResolvedValue({ ok: true, latencyMs: 1 });
      await service.evaluate();
      deps.checkRedis.mockResolvedValue({ ok: false, latencyMs: 5 });
      await service.evaluate();

      expect(alertCalls("redis_connectivity")).toHaveLength(0);
      expect(service.getStatus().redis_connectivity.state).toBe("ok");
    });

    it("never fires when the Redis client is absent (health check returns ok)", async () => {
      const deps = createDeps();
      const service = createService(deps);

      await service.evaluate();
      await service.evaluate();

      expect(deps.checkRedis).toHaveBeenCalledTimes(2);
      expect(alertCalls("redis_connectivity")).toHaveLength(0);
      expect(service.getStatus().redis_connectivity.state).toBe("ok");
    });

    it("treats a throwing probe as a failure", async () => {
      const deps = createDeps();
      deps.checkRedis.mockRejectedValue(new Error("probe exploded"));
      const service = createService(deps);

      await service.evaluate();
      await service.evaluate();

      expect(alertCalls("redis_connectivity")).toHaveLength(1);
      expect(service.getStatus().redis_connectivity.state).toBe("firing");
    });
  });

  describe("gemini_failure signal", () => {
    it("fires after two consecutive failing cached statuses and resolves on one ok", async () => {
      const deps = createDeps();
      deps.getStatus.mockReturnValue({
        ok: false,
        checkedAt: "2026-12-17T00:00:00.000Z",
        ageSeconds: 0,
        stale: false,
      });
      const service = createService(deps);

      await service.evaluate();
      expect(alertCalls("gemini_failure")).toHaveLength(0);

      await service.evaluate();
      expect(alertCalls("gemini_failure")).toEqual([
        [
          "warn",
          ALERT_EVENT,
          "alert firing",
          {
            alert: "gemini_failure",
            severity: "warning",
            state: "firing",
            value: 2,
            threshold: 2,
          },
        ],
      ]);
      expect(service.getStatus().gemini_failure.state).toBe("firing");

      await service.evaluate();
      expect(alertCalls("gemini_failure")).toHaveLength(1);

      deps.getStatus.mockReturnValue({
        ok: true,
        checkedAt: "2026-12-17T00:01:00.000Z",
        ageSeconds: 0,
        stale: false,
      });
      await service.evaluate();

      const calls = alertCalls("gemini_failure");
      expect(calls).toHaveLength(2);
      expect(calls[1]).toEqual([
        "warn",
        ALERT_EVENT,
        "alert resolved",
        {
          alert: "gemini_failure",
          severity: "warning",
          state: "resolved",
          value: 0,
          threshold: 2,
        },
      ]);
      expect(service.getStatus().gemini_failure.state).toBe("ok");
    });
  });

  describe("tts_failure signal", () => {
    it("fires after two consecutive failed live probes and resolves on success", async () => {
      const deps = createDeps();
      deps.checkTtsCache.mockResolvedValue({ ok: false, latencyMs: 8 });
      const service = createService(deps);

      await service.evaluate();
      expect(alertCalls("tts_failure")).toHaveLength(0);

      await service.evaluate();
      expect(alertCalls("tts_failure")).toEqual([
        [
          "warn",
          ALERT_EVENT,
          "alert firing",
          {
            alert: "tts_failure",
            severity: "warning",
            state: "firing",
            value: 2,
            threshold: 2,
          },
        ],
      ]);
      expect(service.getStatus().tts_failure.state).toBe("firing");

      deps.checkTtsCache.mockResolvedValue({ ok: true, latencyMs: 3 });
      await service.evaluate();

      const calls = alertCalls("tts_failure");
      expect(calls).toHaveLength(2);
      expect(calls[1]?.[2]).toBe("alert resolved");
      expect(calls[1]?.[3]).toMatchObject({ state: "resolved", value: 0, threshold: 2 });
      expect(service.getStatus().tts_failure.state).toBe("ok");
    });

    it("treats a throwing probe as a failure", async () => {
      const deps = createDeps();
      deps.checkTtsCache.mockRejectedValue(new Error("gcs down"));
      const service = createService(deps);

      await service.evaluate();
      await service.evaluate();

      expect(service.getStatus().tts_failure.state).toBe("firing");
    });
  });

  describe("interval lifecycle", () => {
    it("starts the configured interval on bootstrap and clears it on destroy", async () => {
      const deps = createDeps();
      const service = createService(deps, { evalIntervalMs: 60_000 });

      service.onApplicationBootstrap();
      expect(deps.checkRedis).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(59_999);
      expect(deps.checkRedis).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(deps.checkRedis).toHaveBeenCalledTimes(1);

      service.onModuleDestroy();

      await vi.advanceTimersByTimeAsync(60_000 * 3);
      expect(deps.checkRedis).toHaveBeenCalledTimes(1);
    });

    it("uses config.observability.alertEvalIntervalMs by default", () => {
      const deps = createDeps();
      const setIntervalSpy = vi.spyOn(globalThis, "setInterval");
      const service = new AlertService(deps.healthChecks, deps.geminiStatus);

      service.onApplicationBootstrap();

      expect(setIntervalSpy).toHaveBeenCalledWith(
        expect.any(Function),
        config.observability.alertEvalIntervalMs,
      );
      service.onModuleDestroy();
    });

    it("unrefs the interval timer", () => {
      const deps = createDeps();
      const fakeSetInterval = globalThis.setInterval;
      let capturedTimer: ReturnType<typeof setInterval> | undefined;
      const unrefSpy = vi.fn();
      const setIntervalSpy = vi.spyOn(globalThis, "setInterval").mockImplementation(((
        handler: () => void,
        timeout?: number,
      ) => {
        const timer = fakeSetInterval(handler, timeout);
        capturedTimer = timer;
        (timer as unknown as { unref: () => void }).unref = unrefSpy;
        return timer;
      }) as typeof setInterval);

      const service = createService(deps);
      service.onApplicationBootstrap();

      expect(capturedTimer).toBeDefined();
      expect(unrefSpy).toHaveBeenCalledTimes(1);
      service.onModuleDestroy();
      setIntervalSpy.mockRestore();
    });
  });
});
