/**
 * @file apps/backend/src/modules/ai/__tests__/ai-cost-alert.service.test.ts
 * @description Unit tests for `AICostAlertService` (Epic 34 / Story 34-10):
 *   guest-spend alert at 80 % of the breaker (warning) / at the cap
 *   (critical), feature spend spike vs the trailing 7-day daily mean,
 *   zero-history surfaces skipped, transition-only structured log lines,
 *   kill switch, fake-timer interval lifecycle (clamp 60000, unref, destroy
 *   clears the interval) and error resilience.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { eventMock, warnMock } = vi.hoisted(() => ({
  eventMock: vi.fn(),
  warnMock: vi.fn(),
}));

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: warnMock,
    error: vi.fn(),
    debug: vi.fn(),
    event: eventMock,
  })),
}));

import {
  AI_COST_ALERT_MIN_INTERVAL_MS,
  AICostAlertService,
  type AICostAlertServiceDeps,
} from "../services/ai-cost-alert.service.js";
import { FeatureFlagStore } from "../services/feature-flag.store.js";
import { buildAIFlagDefaults } from "../services/ai-flag-defaults.js";
import { InMemoryQuotaCounterStore } from "../services/quota-counter.store.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type { AICallLogSurfaceAggregate } from "../types/ai-call-log.js";
import type { AIFlagKey } from "../types/ai-flags.js";

const NOW_MS = Date.parse("2026-12-18T10:00:00.000Z");
const NOW = new Date(NOW_MS);
const DAY_MS = 86_400_000;
const GUEST_DATE_KEY = "2026-12-18";

class FakeFlags extends FeatureFlagStore {
  constructor(public readonly overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
    super();
  }
  async get<T>(key: AIFlagKey): Promise<T> {
    if (key in this.overrides) return this.overrides[key] as T;
    return buildAIFlagDefaults()[key] as T;
  }
  async set(): Promise<void> {
    /* unused */
  }
  async snapshot(): Promise<Record<AIFlagKey, unknown>> {
    return buildAIFlagDefaults();
  }
}

function surfaceRow(
  surface: string,
  overrides: Partial<AICallLogSurfaceAggregate> = {},
): AICallLogSurfaceAggregate {
  return {
    surface,
    calls: 10,
    inputTokens: 1000,
    outputTokens: 500,
    costMicros: 0,
    fallbackCount: 0,
    schemaValidCount: 10,
    latencyMsSum: 100,
    ...overrides,
  };
}

async function seedGuestSpend(store: InMemoryQuotaCounterStore, micros: number): Promise<void> {
  const resetEpoch = Math.floor(Date.UTC(2026, 11, 19, 1, 0, 0, 0) / 1000);
  await store.incrementString(`guestspend:${GUEST_DATE_KEY}`, micros, resetEpoch);
}

function setup(
  options: {
    overrides?: Partial<Record<AIFlagKey, unknown>>;
    last24?: AICallLogSurfaceAggregate[];
    trailing?: AICallLogSurfaceAggregate[];
    guestSpendMicros?: number;
    intervalMs?: number;
  } = {},
) {
  const flags = new FakeFlags(options.overrides);
  const counterStore = new InMemoryQuotaCounterStore({ now: () => NOW_MS });
  const aggregateBySurface = vi.fn(async (from: Date, to: Date) => {
    const span = to.getTime() - from.getTime();
    if (span === DAY_MS) return options.last24 ?? [];
    return options.trailing ?? [];
  });
  const repository = { aggregateBySurface } as unknown as AICallLogRepository;
  const service = new AICostAlertService({
    repository,
    flags,
    counterStore,
    now: () => NOW,
    intervalMs: options.intervalMs,
  });
  return { service, flags, counterStore, repository, aggregateBySurface };
}

describe("AICostAlertService guest-spend alert (Story 34-10)", () => {
  beforeEach(() => {
    eventMock.mockReset();
    warnMock.mockReset();
  });

  it("fires warning at 80 % of the breaker and critical at the cap", async () => {
    const below = setup({ guestSpendMicros: 7_999_999 });
    await seedGuestSpend(below.counterStore, 7_999_999);
    expect(await below.service.getActiveAlerts(NOW)).toEqual([]);

    const atThreshold = setup({ guestSpendMicros: 8_000_000 });
    await seedGuestSpend(atThreshold.counterStore, 8_000_000);
    expect(await atThreshold.service.getActiveAlerts(NOW)).toEqual([
      {
        id: "ai_guest_spend_alert",
        severity: "warning",
        state: "firing",
        valueUsd: 8,
        thresholdUsd: 8,
        at: NOW.toISOString(),
      },
    ]);

    const atCap = setup({ guestSpendMicros: 10_000_000 });
    await seedGuestSpend(atCap.counterStore, 10_000_000);
    expect(await atCap.service.getActiveAlerts(NOW)).toEqual([
      expect.objectContaining({
        id: "ai_guest_spend_alert",
        severity: "critical",
        valueUsd: 10,
        thresholdUsd: 8,
      }),
    ]);
  });

  it("honours the guestSpendAlertPct flag override", async () => {
    const { service, counterStore } = setup({
      overrides: { "ai.alerts.guestSpendAlertPct": 50 },
    });
    await seedGuestSpend(counterStore, 5_000_000);

    expect(await service.getActiveAlerts(NOW)).toEqual([
      expect.objectContaining({
        id: "ai_guest_spend_alert",
        valueUsd: 5,
        thresholdUsd: 5,
      }),
    ]);
  });
});

describe("AICostAlertService feature-spend spike (Story 34-10)", () => {
  it("fires when last-24h cost is >= 2x the trailing 7-day daily mean", async () => {
    // Last 24h: $16; trailing 7 days: $56 → daily mean $8 → threshold $16.
    const { service } = setup({
      last24: [surfaceRow("explain", { costMicros: 16_000_000 })],
      trailing: [surfaceRow("explain", { calls: 70, costMicros: 56_000_000 })],
    });

    expect(await service.getActiveAlerts(NOW)).toEqual([
      {
        id: "ai_feature_spend_spike",
        severity: "warning",
        state: "firing",
        surface: "explain",
        valueUsd: 16,
        thresholdUsd: 16,
        at: NOW.toISOString(),
      },
    ]);
  });

  it("does not fire below the multiplier threshold", async () => {
    const { service } = setup({
      last24: [surfaceRow("explain", { costMicros: 15_999_999 })],
      trailing: [surfaceRow("explain", { calls: 70, costMicros: 56_000_000 })],
    });
    expect(await service.getActiveAlerts(NOW)).toEqual([]);
  });

  it("skips zero-history surfaces and zero trailing means", async () => {
    const { service } = setup({
      last24: [
        surfaceRow("conversation", { costMicros: 100_000_000 }),
        surfaceRow("explain", { costMicros: 50_000_000 }),
      ],
      trailing: [surfaceRow("explain", { calls: 5, costMicros: 0 })],
    });
    expect(await service.getActiveAlerts(NOW)).toEqual([]);
  });

  it("returns [] when ai.alerts.enabled is false", async () => {
    const { service, counterStore } = setup({
      overrides: { "ai.alerts.enabled": false },
      last24: [surfaceRow("explain", { costMicros: 16_000_000 })],
      trailing: [surfaceRow("explain", { calls: 70, costMicros: 56_000_000 })],
    });
    await seedGuestSpend(counterStore, 10_000_000);

    expect(await service.getActiveAlerts(NOW)).toEqual([]);
  });
});

describe("AICostAlertService transition-only logging (Story 34-10)", () => {
  beforeEach(() => {
    eventMock.mockReset();
    warnMock.mockReset();
  });

  it("emits exactly one firing line then one resolved line on transition", async () => {
    const { service, counterStore, flags } = setup();
    await seedGuestSpend(counterStore, 8_000_000);

    await service.evaluate(NOW);
    expect(eventMock).toHaveBeenCalledTimes(1);
    expect(eventMock).toHaveBeenCalledWith("warn", "alert", "alert firing", {
      alert: "ai_guest_spend_alert",
      severity: "warning",
      state: "firing",
      valueUsd: 8,
      thresholdUsd: 8,
    });

    // Sustained breach → no repeat.
    await service.evaluate(NOW);
    expect(eventMock).toHaveBeenCalledTimes(1);

    // Resolve via the kill switch → one resolved line, then silence.
    flags.overrides["ai.alerts.enabled"] = false;
    await service.evaluate(NOW);
    expect(eventMock).toHaveBeenCalledTimes(2);
    expect(eventMock).toHaveBeenLastCalledWith("warn", "alert", "alert resolved", {
      alert: "ai_guest_spend_alert",
      severity: "warning",
      state: "resolved",
      valueUsd: 8,
      thresholdUsd: 8,
    });

    await service.evaluate(NOW);
    expect(eventMock).toHaveBeenCalledTimes(2);
  });

  it("emits a spike firing line with the surface and error level for a critical guest alert", async () => {
    const { service, counterStore } = setup({
      last24: [surfaceRow("explain", { costMicros: 16_000_000 })],
      trailing: [surfaceRow("explain", { calls: 70, costMicros: 56_000_000 })],
    });
    await seedGuestSpend(counterStore, 10_000_000);

    await service.evaluate(NOW);

    expect(eventMock).toHaveBeenCalledTimes(2);
    expect(eventMock).toHaveBeenCalledWith("error", "alert", "alert firing", {
      alert: "ai_guest_spend_alert",
      severity: "critical",
      state: "firing",
      valueUsd: 10,
      thresholdUsd: 8,
    });
    expect(eventMock).toHaveBeenCalledWith("warn", "alert", "alert firing", {
      alert: "ai_feature_spend_spike",
      severity: "warning",
      state: "firing",
      valueUsd: 16,
      thresholdUsd: 16,
      surface: "explain",
    });
  });

  it("never throws when the ledger fails", async () => {
    const { service, counterStore, aggregateBySurface } = setup();
    await seedGuestSpend(counterStore, 8_000_000);
    aggregateBySurface.mockRejectedValue(new Error("db down"));

    await expect(service.evaluate(NOW)).resolves.toBeUndefined();
    // Guest alert still evaluates independently of the failing ledger aggregate.
    expect(eventMock).toHaveBeenCalledTimes(1);
  });
});

describe("AICostAlertService interval lifecycle (Story 34-10)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    eventMock.mockReset();
    warnMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("runs on the configured interval and stops after onModuleDestroy", async () => {
    const { service, aggregateBySurface } = setup({ intervalMs: 60_000 });
    const evaluateSpy = vi.spyOn(service, "evaluate");

    service.onApplicationBootstrap();
    await vi.advanceTimersByTimeAsync(59_999);
    expect(evaluateSpy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(evaluateSpy).toHaveBeenCalledTimes(1);
    expect(aggregateBySurface).toHaveBeenCalled();

    service.onModuleDestroy();
    await vi.advanceTimersByTimeAsync(60_000 * 3);
    expect(evaluateSpy).toHaveBeenCalledTimes(1);
  });

  it("clamps the interval to >= 60000 and unrefs the timer", () => {
    const fakeSetInterval = globalThis.setInterval;
    let capturedTimeout: number | undefined;
    const unrefSpy = vi.fn();
    const setIntervalSpy = vi.spyOn(globalThis, "setInterval").mockImplementation(((
      handler: () => void,
      timeout?: number,
    ) => {
      capturedTimeout = timeout;
      const timer = fakeSetInterval(handler, timeout);
      (timer as unknown as { unref: () => void }).unref = unrefSpy;
      return timer;
    }) as typeof setInterval);

    const { service } = setup({ intervalMs: 1_000 });
    service.onApplicationBootstrap();

    expect(capturedTimeout).toBe(AI_COST_ALERT_MIN_INTERVAL_MS);
    expect(unrefSpy).toHaveBeenCalledTimes(1);
    service.onModuleDestroy();
    setIntervalSpy.mockRestore();
  });
});
