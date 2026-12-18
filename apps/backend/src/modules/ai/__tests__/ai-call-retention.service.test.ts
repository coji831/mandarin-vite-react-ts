/**
 * @file apps/backend/src/modules/ai/__tests__/ai-call-retention.service.test.ts
 * @description Unit tests for `AICallRetentionService` (Epic 34 / Story
 *   34-11) with a fake repository, fake flags and fake timers: partition
 *   ensure on init, scrub/drop selection with whole-partition boundary rules,
 *   never touching current/next month, kill-switch dry run, default 6/24
 *   months on empty/invalid config, scrub idempotency on the second run, DB
 *   errors logged while the timer keeps running, timer clamp/unref/destroy
 *   and no-op on no partitions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { infoMock, warnMock } = vi.hoisted(() => ({
  infoMock: vi.fn(),
  warnMock: vi.fn(),
}));

// shared/config warns once at import time when REDIS_URL is unset (as in CI);
// ignore that known startup line when asserting on retention warnings.
const REDIS_UNAVAILABLE_WARN = "REDIS_URL not set — Redis cache unavailable";

function retentionWarns() {
  return warnMock.mock.calls.filter(
    ([message]) => !String(message).includes(REDIS_UNAVAILABLE_WARN),
  );
}

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: infoMock,
    warn: warnMock,
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

import {
  AI_CALL_RETENTION_MIN_INTERVAL_MS,
  AICallRetentionService,
  addMonthsUtc,
  monthStartUtc,
} from "../services/ai-call-retention.service.js";
import { FeatureFlagStore } from "../services/feature-flag.store.js";
import { buildAIFlagDefaults } from "../services/ai-flag-defaults.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type { AIFlagKey } from "../types/ai-flags.js";

const NOW = new Date("2026-12-18T10:00:00.000Z");

class FakeFlags extends FeatureFlagStore {
  fail = false;
  constructor(private readonly overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
    super();
  }
  async get<T>(key: AIFlagKey): Promise<T> {
    if (this.fail) throw new Error("flag store down");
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

function partition(name: string) {
  const match = /^AICallLog_(\d{4})_(\d{2})$/.exec(name);
  if (!match) throw new Error(`bad test partition ${name}`);
  return {
    name,
    monthStart: new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)),
  };
}

function makeRepository(partitions: string[] = []) {
  return {
    ensureMonthPartition: vi.fn(async (_monthStart: Date) => {}),
    listMonthPartitions: vi.fn(async () => partitions.map(partition)),
    scrubPayload: vi.fn(async (_from: Date, _to: Date) => 5),
    dropPartition: vi.fn(async (_name: string) => {}),
  };
}

function setup(
  options: {
    partitions?: string[];
    overrides?: Partial<Record<AIFlagKey, unknown>>;
    intervalMs?: number;
  } = {},
) {
  const repository = makeRepository(options.partitions ?? []);
  const flags = new FakeFlags(options.overrides);
  const service = new AICallRetentionService({
    repository: repository as unknown as AICallLogRepository,
    flags,
    now: () => NOW,
    intervalMs: options.intervalMs,
  });
  return { service, repository, flags };
}

describe("AICallRetentionService month math (Story 34-11)", () => {
  it("monthStartUtc and addMonthsUtc clamp day overflow in UTC", () => {
    expect(monthStartUtc(new Date("2026-12-18T10:00:00.000Z")).toISOString()).toBe(
      "2026-12-01T00:00:00.000Z",
    );
    expect(addMonthsUtc(new Date("2026-12-01T00:00:00.000Z"), 1).toISOString()).toBe(
      "2027-01-01T00:00:00.000Z",
    );
    expect(addMonthsUtc(new Date("2026-01-31T12:00:00.000Z"), 1).toISOString()).toBe(
      "2026-02-28T12:00:00.000Z",
    );
    expect(addMonthsUtc(new Date("2026-12-18T10:00:00.000Z"), -6).toISOString()).toBe(
      "2026-06-18T10:00:00.000Z",
    );
  });
});

describe("AICallRetentionService.onModuleInit partition ensure (Story 34-11)", () => {
  it("ensures the current and next UTC month partitions", async () => {
    const { service, repository } = setup();
    repository.listMonthPartitions.mockResolvedValue([]);

    await service.onModuleInit();

    expect(repository.ensureMonthPartition).toHaveBeenCalledTimes(2);
    expect(repository.ensureMonthPartition.mock.calls.map((call) => call[0])).toEqual([
      new Date("2026-12-01T00:00:00.000Z"),
      new Date("2027-01-01T00:00:00.000Z"),
    ]);
    service.onModuleDestroy();
  });

  it("logs and swallows a partition-ensure failure (never crashes boot)", async () => {
    const { service, repository } = setup();
    repository.ensureMonthPartition.mockRejectedValue(new Error("db down"));

    await expect(service.onModuleInit()).resolves.toBeUndefined();

    const warnings = retentionWarns();
    expect(warnings).toHaveLength(1);
    expect(String(warnings[0][0])).toContain("Failed to ensure AICallLog month partitions");
    service.onModuleDestroy();
  });
});

describe("AICallRetentionService.runRetention selection (Story 34-11)", () => {
  beforeEach(() => {
    infoMock.mockReset();
    warnMock.mockReset();
  });

  it("scrubs partitions with end <= now-6mo, drops end <= now-24mo, skips current/next and partials", async () => {
    const { service, repository } = setup({
      partitions: [
        "AICallLog_2024_11",
        "AICallLog_2024_12",
        "AICallLog_2026_05",
        "AICallLog_2026_06",
        "AICallLog_2026_12",
        "AICallLog_2027_01",
      ],
    });

    const result = await service.runRetention(NOW);

    expect(repository.dropPartition.mock.calls.map((call) => call[0])).toEqual([
      "AICallLog_2024_11",
    ]);
    expect(repository.scrubPayload.mock.calls).toEqual([
      [new Date("2024-12-01T00:00:00.000Z"), new Date("2025-01-01T00:00:00.000Z")],
      [new Date("2026-05-01T00:00:00.000Z"), new Date("2026-06-01T00:00:00.000Z")],
    ]);
    expect(result).toEqual({
      enabled: true,
      dryRun: false,
      scrubbed: ["AICallLog_2024_12", "AICallLog_2026_05"],
      dropped: ["AICallLog_2024_11"],
      skippedCurrentOrNext: ["AICallLog_2026_12", "AICallLog_2027_01"],
    });
  });

  it("touches a partition whose range end EQUALS the cutoff (boundary rule), never a partial", async () => {
    // now = 2027-01-01T00:00Z → 6-month cutoff = 2026-07-01T00:00Z,
    // 24-month cutoff = 2025-01-01T00:00Z.
    const { service, repository } = setup({
      partitions: [
        "AICallLog_2024_12",
        "AICallLog_2026_06",
        "AICallLog_2026_07",
        "AICallLog_2027_01",
      ],
    });

    const result = await service.runRetention(new Date("2027-01-01T00:00:00.000Z"));

    expect(repository.dropPartition.mock.calls.map((call) => call[0])).toEqual([
      "AICallLog_2024_12",
    ]);
    expect(repository.scrubPayload.mock.calls).toEqual([
      [new Date("2026-06-01T00:00:00.000Z"), new Date("2026-07-01T00:00:00.000Z")],
    ]);
    expect(result.skippedCurrentOrNext).toEqual(["AICallLog_2027_01"]);
  });

  it("kill switch off → dry-run log line only, no DDL/DML", async () => {
    const { service, repository } = setup({
      partitions: ["AICallLog_2024_11", "AICallLog_2026_05"],
      overrides: { "ai.retention.enabled": false },
    });

    const result = await service.runRetention(NOW);

    expect(repository.scrubPayload).not.toHaveBeenCalled();
    expect(repository.dropPartition).not.toHaveBeenCalled();
    expect(result).toMatchObject({ enabled: false, dryRun: true, scrubbed: [], dropped: [] });
    expect(infoMock).toHaveBeenCalledTimes(1);
    const [message, context] = infoMock.mock.calls[0];
    expect(String(message)).toContain("dry run");
    expect(context).toMatchObject({
      scrubPartitions: ["AICallLog_2026_05"],
      dropPartitions: ["AICallLog_2024_11"],
    });
  });

  it("disabled / invalid month config falls back to the 6 / 24 defaults", async () => {
    const { service, repository } = setup({
      partitions: ["AICallLog_2024_11", "AICallLog_2026_05"],
      overrides: {
        "ai.retention.fullPayloadMonths": 0,
        "ai.retention.aggregateMonths": undefined,
      },
    });

    const result = await service.runRetention(NOW);

    expect(repository.dropPartition.mock.calls.map((call) => call[0])).toEqual([
      "AICallLog_2024_11",
    ]);
    expect(repository.scrubPayload).toHaveBeenCalledTimes(1);
    expect(result.dropped).toEqual(["AICallLog_2024_11"]);
    expect(result.scrubbed).toEqual(["AICallLog_2026_05"]);
  });

  it("is idempotent on a second run (0 affected rows → not listed as scrubbed)", async () => {
    const { service, repository } = setup({ partitions: ["AICallLog_2026_05"] });
    repository.scrubPayload.mockResolvedValueOnce(5).mockResolvedValueOnce(0);

    const first = await service.runRetention(NOW);
    const second = await service.runRetention(NOW);

    expect(first.scrubbed).toEqual(["AICallLog_2026_05"]);
    expect(second.scrubbed).toEqual([]);
    expect(repository.scrubPayload).toHaveBeenCalledTimes(2);
  });

  it("logs DB errors and continues with the remaining partitions", async () => {
    const { service, repository } = setup({
      partitions: ["AICallLog_2024_11", "AICallLog_2026_05"],
    });
    repository.dropPartition.mockRejectedValue(new Error("drop failed"));

    const result = await service.runRetention(NOW);

    expect(result.dropped).toEqual([]);
    expect(result.scrubbed).toEqual(["AICallLog_2026_05"]);
    const warnings = retentionWarns();
    expect(warnings).toHaveLength(1);
    expect(String(warnings[0][0])).toContain("Failed to drop expired AICallLog partition");
  });

  it("listMonthPartitions failure is logged and swallowed", async () => {
    const { service, repository } = setup({ partitions: ["AICallLog_2026_05"] });
    repository.listMonthPartitions.mockRejectedValue(new Error("db down"));

    await expect(service.runRetention(NOW)).resolves.toEqual({
      enabled: true,
      dryRun: false,
      scrubbed: [],
      dropped: [],
      skippedCurrentOrNext: [],
    });
    const warnings = retentionWarns();
    expect(warnings).toHaveLength(1);
    expect(String(warnings[0][0])).toContain("Failed to list AICallLog month partitions");
  });

  it("no partitions → no-op", async () => {
    const { service, repository } = setup({ partitions: [] });

    const result = await service.runRetention(NOW);

    expect(result).toEqual({
      enabled: true,
      dryRun: false,
      scrubbed: [],
      dropped: [],
      skippedCurrentOrNext: [],
    });
    expect(repository.scrubPayload).not.toHaveBeenCalled();
    expect(repository.dropPartition).not.toHaveBeenCalled();
  });
});

describe("AICallRetentionService timer lifecycle (Story 34-11)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    infoMock.mockReset();
    warnMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("runs daily on the configured interval and stops after onModuleDestroy", async () => {
    const { service } = setup({ intervalMs: 60_000 });
    const runSpy = vi.spyOn(service, "runRetention").mockResolvedValue({
      enabled: true,
      dryRun: false,
      scrubbed: [],
      dropped: [],
      skippedCurrentOrNext: [],
    });

    await service.onModuleInit();
    await vi.advanceTimersByTimeAsync(59_999);
    expect(runSpy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(runSpy).toHaveBeenCalledTimes(1);

    service.onModuleDestroy();
    await vi.advanceTimersByTimeAsync(60_000 * 3);
    expect(runSpy).toHaveBeenCalledTimes(1);
  });

  it("clamps the interval to >= 60000 and unrefs the timer", async () => {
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
    await service.onModuleInit();

    expect(capturedTimeout).toBe(AI_CALL_RETENTION_MIN_INTERVAL_MS);
    expect(unrefSpy).toHaveBeenCalledTimes(1);
    service.onModuleDestroy();
    setIntervalSpy.mockRestore();
  });
});
