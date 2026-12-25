/**
 * Unit tests for `GeminiHealthMonitor` (Epic 33 / Story 33-3, D11).
 *
 * Fake timers cover the bootstrap check + interval cadence, the `unref()` on
 * the timer, cleanup on destroy, `getStatus()` age/stale, the emitted
 * `gemini_health_check` event line and the `HEALTH_PROBE_EXTERNAL_ENABLED=false`
 * short-circuit through the real `GeminiService.healthCheck` gate.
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
import { GeminiService } from "../../../../shared/infrastructure/external/GeminiService.js";
import {
  GeminiHealthMonitor,
  GEMINI_HEALTH_CHECK_EVENT,
  GEMINI_CHECK_INTERVAL_MIN_MS,
} from "../gemini-health.monitor.js";

const ORIGINAL_HEALTH_PROBE_EXTERNAL = process.env.HEALTH_PROBE_EXTERNAL_ENABLED;

describe("GeminiHealthMonitor (Story 33-3)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-17T00:00:00.000Z"));
    eventMock.mockClear();
    process.env.HEALTH_PROBE_EXTERNAL_ENABLED = "true";
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    if (ORIGINAL_HEALTH_PROBE_EXTERNAL === undefined) {
      delete process.env.HEALTH_PROBE_EXTERNAL_ENABLED;
    } else {
      process.env.HEALTH_PROBE_EXTERNAL_ENABLED = ORIGINAL_HEALTH_PROBE_EXTERNAL;
    }
  });

  it("reports unchecked/stale status before the first check lands", () => {
    const monitor = new GeminiHealthMonitor(
      { healthCheck: async () => true },
      { intervalMs: 60_000 },
    );

    expect(monitor.getStatus()).toEqual({
      ok: false,
      checkedAt: null,
      ageSeconds: null,
      stale: true,
    });
  });

  it("runs one non-blocking check on bootstrap and then every configured interval", async () => {
    const healthCheck = vi.fn(async () => true);
    const monitor = new GeminiHealthMonitor({ healthCheck }, { intervalMs: 900_000 });

    const result = monitor.onApplicationBootstrap();
    expect(result).toBeUndefined();
    expect(healthCheck).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(899_999);
    expect(healthCheck).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(healthCheck).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(900_000);
    expect(healthCheck).toHaveBeenCalledTimes(3);

    monitor.onModuleDestroy();
  });

  it("uses the configured GEMINI_CHECK_INTERVAL_MS default from config", () => {
    const setIntervalSpy = vi.spyOn(globalThis, "setInterval");
    const monitor = new GeminiHealthMonitor({ healthCheck: async () => true });

    monitor.onApplicationBootstrap();

    expect(setIntervalSpy).toHaveBeenCalledWith(
      expect.any(Function),
      config.observability.geminiCheckIntervalMs,
    );
    monitor.onModuleDestroy();
  });

  it("clamps an interval below 60000 up to the minimum", async () => {
    const healthCheck = vi.fn(async () => true);
    const monitor = new GeminiHealthMonitor({ healthCheck }, { intervalMs: 1_000 });

    monitor.onApplicationBootstrap();
    expect(healthCheck).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(GEMINI_CHECK_INTERVAL_MIN_MS - 1);
    expect(healthCheck).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(healthCheck).toHaveBeenCalledTimes(2);

    monitor.onModuleDestroy();
  });

  it("unrefs the interval timer", () => {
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

    const monitor = new GeminiHealthMonitor(
      { healthCheck: async () => true },
      { intervalMs: 60_000 },
    );
    monitor.onApplicationBootstrap();

    expect(capturedTimer).toBeDefined();
    expect(unrefSpy).toHaveBeenCalledTimes(1);
    monitor.onModuleDestroy();
    setIntervalSpy.mockRestore();
  });

  it("clears the interval on module destroy", async () => {
    const healthCheck = vi.fn(async () => true);
    const monitor = new GeminiHealthMonitor({ healthCheck }, { intervalMs: 60_000 });

    monitor.onApplicationBootstrap();
    await vi.advanceTimersByTimeAsync(0);
    expect(healthCheck).toHaveBeenCalledTimes(1);

    monitor.onModuleDestroy();

    await vi.advanceTimersByTimeAsync(60_000 * 5);
    expect(healthCheck).toHaveBeenCalledTimes(1);
  });

  it("getStatus reports ageSeconds and stale after two missed intervals", async () => {
    const monitor = new GeminiHealthMonitor(
      { healthCheck: async () => true },
      { intervalMs: 900_000 },
    );

    await monitor.runCheck();
    expect(monitor.getStatus()).toEqual({
      ok: true,
      checkedAt: "2026-12-17T00:00:00.000Z",
      ageSeconds: 0,
      stale: false,
    });

    vi.setSystemTime(new Date("2026-12-17T00:15:00.000Z"));
    expect(monitor.getStatus()).toMatchObject({ ageSeconds: 900, stale: false });

    vi.setSystemTime(new Date("2026-12-17T00:30:00.001Z"));
    expect(monitor.getStatus()).toMatchObject({ ageSeconds: 1800, stale: true });
  });

  it("emits a gemini_health_check event line (info when ok, warn when not)", async () => {
    const okMonitor = new GeminiHealthMonitor(
      { healthCheck: async () => true },
      { intervalMs: 60_000 },
    );
    await okMonitor.runCheck();

    expect(eventMock).toHaveBeenCalledWith(
      "info",
      GEMINI_HEALTH_CHECK_EVENT,
      "Gemini health check completed",
      { ok: true, checkedAt: "2026-12-17T00:00:00.000Z" },
    );

    eventMock.mockClear();
    const failMonitor = new GeminiHealthMonitor(
      { healthCheck: async () => false },
      { intervalMs: 60_000 },
    );
    await failMonitor.runCheck();

    expect(eventMock).toHaveBeenCalledWith(
      "warn",
      GEMINI_HEALTH_CHECK_EVENT,
      "Gemini health check completed",
      { ok: false, checkedAt: "2026-12-17T00:00:00.000Z" },
    );
    expect(failMonitor.getStatus().ok).toBe(false);
  });

  it("records an error when healthCheck throws and still emits the event line", async () => {
    const monitor = new GeminiHealthMonitor(
      {
        healthCheck: async () => {
          throw new Error("vendor exploded");
        },
      },
      { intervalMs: 60_000 },
    );

    await monitor.runCheck();

    expect(monitor.getStatus().ok).toBe(false);
    expect(eventMock).toHaveBeenCalledWith(
      "warn",
      GEMINI_HEALTH_CHECK_EVENT,
      "Gemini health check completed",
      {
        ok: false,
        checkedAt: "2026-12-17T00:00:00.000Z",
        error: "vendor exploded",
      },
    );
  });

  it("HEALTH_PROBE_EXTERNAL_ENABLED=false short-circuits to false without calling the Gemini client", async () => {
    process.env.HEALTH_PROBE_EXTERNAL_ENABLED = "false";
    const clientHealthCheck = vi.fn(async () => true);
    const geminiService = new GeminiService({ healthCheck: clientHealthCheck } as never);
    const monitor = new GeminiHealthMonitor(geminiService, { intervalMs: 60_000 });

    await monitor.runCheck();

    expect(clientHealthCheck).not.toHaveBeenCalled();
    expect(monitor.getStatus().ok).toBe(false);
  });
});
