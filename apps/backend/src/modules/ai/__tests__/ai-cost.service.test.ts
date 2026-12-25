/**
 * @file apps/backend/src/modules/ai/__tests__/ai-cost.service.test.ts
 * @description Unit tests for `AICostService.snapshot` + `buildCostBreakdown`
 *   (Epic 34 / Story 34-10): exact per-surface cost/rates/avg latency and
 *   totals on the committed golden-set fixture rows, no-rows zeroed totals,
 *   days clamping, outcomes via `RagMetricsService`, alerts delegation and the
 *   ledger/flag-unavailable fallback (`alerts: []`, zeroed costs).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { warnMock } = vi.hoisted(() => ({ warnMock: vi.fn() }));

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: warnMock,
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

import {
  AICostService,
  buildCostBreakdown,
  type AICostServiceDeps,
} from "../services/ai-cost.service.js";
import { RagMetricsService, computeRagMetrics } from "../services/rag-metrics.service.js";
import { FeatureFlagStore } from "../services/feature-flag.store.js";
import { buildAIFlagDefaults } from "../services/ai-flag-defaults.js";
import { InMemoryQuotaCounterStore } from "../services/quota-counter.store.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type { AICallLogOutcomeAggregate, AICallLogSurfaceAggregate } from "../types/ai-call-log.js";
import type { AIFlagKey } from "../types/ai-flags.js";
import type { AICostAlert } from "../types/ai-cost.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_PATH = path.join(__dirname, "fixtures", "golden-set-outcomes.json");
const NOW = new Date("2026-12-18T12:00:00.000Z");
const NOW_MS = NOW.getTime();
const GUEST_DATE_KEY = "2026-12-18";

interface GoldenRow {
  createdAt: string;
  surface: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  schemaValid: boolean;
  fallback: boolean;
  costMicros: number;
  outcome: string | null;
  retrievalHit: boolean | null;
  redirect: boolean | null;
}

const goldenRows = JSON.parse(fs.readFileSync(FIXTURE_PATH, "utf-8")) as GoldenRow[];

function aggregateBySurfaceFixture(
  rows: GoldenRow[],
  from: Date,
  to: Date,
): AICallLogSurfaceAggregate[] {
  const inWindow = rows.filter((row) => {
    const at = Date.parse(row.createdAt);
    return at >= from.getTime() && at <= to.getTime();
  });
  const bySurface = new Map<string, AICallLogSurfaceAggregate>();
  for (const row of inWindow) {
    const current = bySurface.get(row.surface) ?? {
      surface: row.surface,
      calls: 0,
      inputTokens: 0,
      outputTokens: 0,
      costMicros: 0,
      fallbackCount: 0,
      schemaValidCount: 0,
      latencyMsSum: 0,
    };
    current.calls += 1;
    current.inputTokens += row.inputTokens;
    current.outputTokens += row.outputTokens;
    current.costMicros += row.costMicros;
    current.fallbackCount += row.fallback ? 1 : 0;
    current.schemaValidCount += row.schemaValid ? 1 : 0;
    current.latencyMsSum += row.latencyMs;
    bySurface.set(row.surface, current);
  }
  return [...bySurface.values()].sort((a, b) => a.surface.localeCompare(b.surface));
}

function aggregateOutcomesFixture(
  rows: GoldenRow[],
  from: Date,
  to: Date,
  surfaces: readonly string[],
): AICallLogOutcomeAggregate {
  const inWindow = rows.filter((row) => {
    const at = Date.parse(row.createdAt);
    return at >= from.getTime() && at <= to.getTime();
  });
  return {
    sample: inWindow.length,
    schemaValidCount: inWindow.filter((row) => row.schemaValid).length,
    retrievalDenominator: inWindow.filter(
      (row) => surfaces.includes(row.surface) && row.retrievalHit !== null,
    ).length,
    retrievalHitCount: inWindow.filter(
      (row) => surfaces.includes(row.surface) && row.retrievalHit === true,
    ).length,
    outcomeDenominator: inWindow.filter((row) => row.outcome !== null).length,
    redirectCount: inWindow.filter((row) => row.redirect === true).length,
  };
}

/** Sample numbers for these tests, independent of the shipped defaults. */
const PINNED: Partial<Record<AIFlagKey, unknown>> = {
  "ai.cost.guestDailyBreakerUsd": 10,
  "ai.cost.rates": {
    "gemini-3.1-flash-lite": { inputPer1MUsd: 0.1, outputPer1MUsd: 0.4 },
    "gemini-3.1-pro": { inputPer1MUsd: 1.25, outputPer1MUsd: 10.0 },
    tts: { per1kCharsUsd: 0.016 },
    asr: { perMinuteUsd: 0.0167 },
  },
};

class FakeFlags extends FeatureFlagStore {
  constructor(private readonly overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
    super();
  }
  fail = false;
  async get<T>(key: AIFlagKey): Promise<T> {
    if (this.fail) throw new Error("flag store down");
    if (key in this.overrides) return this.overrides[key] as T;
    if (key in PINNED) return PINNED[key] as T;
    return buildAIFlagDefaults()[key] as T;
  }
  async set(): Promise<void> {
    /* unused */
  }
  async snapshot(): Promise<Record<AIFlagKey, unknown>> {
    return buildAIFlagDefaults();
  }
}

const firingAlert: AICostAlert = {
  id: "ai_guest_spend_alert",
  severity: "warning",
  state: "firing",
  valueUsd: 8,
  thresholdUsd: 8,
  at: NOW.toISOString(),
};

function setup(
  options: {
    rows?: GoldenRow[];
    aggregates?: AICallLogSurfaceAggregate[];
    guestSpendMicros?: number;
    overrides?: Partial<Record<AIFlagKey, unknown>>;
  } = {},
) {
  const rows = options.rows ?? goldenRows;
  const repository = {
    aggregateBySurface: vi.fn(
      async (from: Date, to: Date) =>
        options.aggregates ?? aggregateBySurfaceFixture(rows, from, to),
    ),
    aggregateOutcomes: vi.fn(async (from: Date, to: Date, surfaces: readonly string[]) =>
      aggregateOutcomesFixture(rows, from, to, surfaces),
    ),
  } as unknown as AICallLogRepository;
  const flags = new FakeFlags(options.overrides);
  const counterStore = new InMemoryQuotaCounterStore({ now: () => NOW_MS });
  const ragMetrics = new RagMetricsService({
    repository,
    now: () => NOW,
  });
  const alerts = {
    getActiveAlerts: vi.fn(async () => [firingAlert]),
  };
  const breaker = {
    status: vi.fn(async () => ({ active: true, until: "2026-12-19T00:00:00.000Z" })),
  };
  const deps: AICostServiceDeps = {
    repository,
    flags,
    counterStore,
    ragMetrics,
    alerts: alerts as unknown as AICostServiceDeps["alerts"],
    breaker: breaker as unknown as AICostServiceDeps["breaker"],
    now: () => NOW,
  };
  const service = new AICostService(deps);
  return { service, repository, flags, counterStore, ragMetrics, alerts, breaker };
}

async function seedGuestSpend(store: InMemoryQuotaCounterStore, micros: number): Promise<void> {
  const resetEpoch = Math.floor(Date.UTC(2026, 11, 19, 1, 0, 0, 0) / 1000);
  await store.incrementString(`guestspend:${GUEST_DATE_KEY}`, micros, resetEpoch);
}

describe("buildCostBreakdown (Story 34-10)", () => {
  it("computes exact per-surface rates and totals from aggregate rows", () => {
    const breakdown = buildCostBreakdown([
      {
        surface: "explain",
        calls: 4,
        inputTokens: 3800,
        outputTokens: 1850,
        costMicros: 1120,
        fallbackCount: 1,
        schemaValidCount: 4,
        latencyMsSum: 1300,
      },
      {
        surface: "conversation",
        calls: 3,
        inputTokens: 5600,
        outputTokens: 2800,
        costMicros: 1680,
        fallbackCount: 1,
        schemaValidCount: 2,
        latencyMsSum: 1700,
      },
    ]);

    expect(breakdown.bySurface).toEqual([
      {
        surface: "conversation",
        calls: 3,
        inputTokens: 5600,
        outputTokens: 2800,
        costMicros: 1680,
        costUsd: 1680 / 1_000_000,
        fallbackRate: 1 / 3,
        schemaValidRate: 2 / 3,
        avgLatencyMs: 567,
      },
      {
        surface: "explain",
        calls: 4,
        inputTokens: 3800,
        outputTokens: 1850,
        costMicros: 1120,
        costUsd: 1120 / 1_000_000,
        fallbackRate: 1 / 4,
        schemaValidRate: 1,
        avgLatencyMs: 325,
      },
    ]);
    expect(breakdown.totals).toEqual({
      calls: 7,
      inputTokens: 9400,
      outputTokens: 4650,
      costMicros: 2800,
      costUsd: 2800 / 1_000_000,
      fallbackRate: 2 / 7,
      schemaValidRate: 6 / 7,
      avgLatencyMs: 429,
    });
  });
});

describe("AICostService.snapshot on the golden set (Story 34-10)", () => {
  beforeEach(() => {
    warnMock.mockReset();
  });

  it("returns exact per-surface cost, rates, totals, today, alerts and outcomes", async () => {
    const { service, counterStore, alerts } = setup();
    await seedGuestSpend(counterStore, 3_500_000);

    const snapshot = await service.snapshot({ days: 30 });

    expect(snapshot.generatedAt).toBe(NOW.toISOString());
    expect(snapshot.window).toEqual({
      days: 30,
      from: "2026-11-18T12:00:00.000Z",
      to: "2026-12-18T12:00:00.000Z",
    });
    expect(snapshot.today).toEqual({
      guestSpendUsd: 3.5,
      breakerCapUsd: 10,
      breakerTrip: true,
      cacheOnlyUntil: "2026-12-19T00:00:00.000Z",
    });
    expect(snapshot.alerts).toEqual([firingAlert]);
    expect(alerts.getActiveAlerts).toHaveBeenCalledTimes(1);

    // Golden-set outcomes (RagMetricsService): sample 9, schemaValid 8/9,
    // retrieval hit 4/6, redirect share 1/7.
    expect(snapshot.outcomes.sample).toBe(9);
    expect(snapshot.outcomes.schemaValidRate).toBeCloseTo(8 / 9, 10);
    expect(snapshot.outcomes.retrievalHitRate).toBeCloseTo(4 / 6, 10);
    expect(snapshot.outcomes.redirectShare).toBeCloseTo(1 / 7, 10);

    expect(snapshot.bySurface.map((row) => row.surface)).toEqual([
      "conversation",
      "explain",
      "mnemonics",
      "quiz_feedback",
    ]);
    expect(snapshot.bySurface.find((row) => row.surface === "explain")).toEqual({
      surface: "explain",
      calls: 4,
      inputTokens: 3800,
      outputTokens: 1850,
      costMicros: 1120,
      costUsd: 1120 / 1_000_000,
      fallbackRate: 1 / 4,
      schemaValidRate: 1,
      avgLatencyMs: 325,
    });
    expect(snapshot.bySurface.find((row) => row.surface === "conversation")).toEqual({
      surface: "conversation",
      calls: 3,
      inputTokens: 5600,
      outputTokens: 2800,
      costMicros: 1680,
      costUsd: 1680 / 1_000_000,
      fallbackRate: 1 / 3,
      schemaValidRate: 2 / 3,
      avgLatencyMs: 567,
    });
    expect(snapshot.bySurface.find((row) => row.surface === "mnemonics")).toMatchObject({
      calls: 1,
      inputTokens: 800,
      outputTokens: 400,
      costMicros: 240,
      fallbackRate: 0,
      schemaValidRate: 1,
      avgLatencyMs: 600,
    });
    expect(snapshot.bySurface.find((row) => row.surface === "quiz_feedback")).toMatchObject({
      calls: 1,
      inputTokens: 700,
      outputTokens: 200,
      costMicros: 150,
      avgLatencyMs: 900,
    });
    expect(snapshot.totals).toEqual({
      calls: 9,
      inputTokens: 10900,
      outputTokens: 5250,
      costMicros: 3190,
      costUsd: 3190 / 1_000_000,
      fallbackRate: 2 / 9,
      schemaValidRate: 8 / 9,
      avgLatencyMs: 500,
    });
  });

  it("no rows → zeroed totals, empty bySurface, avgLatencyMs 0", async () => {
    const { service, counterStore } = setup({ rows: [] });
    await seedGuestSpend(counterStore, 0);

    const snapshot = await service.snapshot({ days: 30 });

    expect(snapshot.bySurface).toEqual([]);
    expect(snapshot.totals).toEqual({
      calls: 0,
      inputTokens: 0,
      outputTokens: 0,
      costMicros: 0,
      costUsd: 0,
      fallbackRate: 0,
      schemaValidRate: 0,
      avgLatencyMs: 0,
    });
    expect(snapshot.outcomes).toEqual({
      sample: 0,
      schemaValidRate: 0,
      retrievalHitRate: null,
      redirectShare: null,
    });
    expect(snapshot.today.guestSpendUsd).toBe(0);
  });

  it("clamps days out of range (default 30, 1–180)", async () => {
    const { service } = setup();

    expect((await service.snapshot()).window).toMatchObject({ days: 30 });
    expect((await service.snapshot({ days: 0 })).window).toMatchObject({
      days: 1,
      from: "2026-12-17T12:00:00.000Z",
    });
    expect((await service.snapshot({ days: 500 })).window).toMatchObject({
      days: 180,
      from: "2026-06-21T12:00:00.000Z",
    });
  });

  it("ledger/flag/alert/outcome failures still return a snapshot with alerts []", async () => {
    const { service, repository, flags, alerts, counterStore, breaker } = setup();
    (repository.aggregateBySurface as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("db down"),
    );
    (repository.aggregateOutcomes as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("db down"),
    );
    flags.fail = true;
    (alerts.getActiveAlerts as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("alerts down"),
    );
    vi.spyOn(counterStore, "getString").mockRejectedValue(new Error("redis down"));
    breaker.status.mockRejectedValue(new Error("breaker down"));

    const snapshot = await service.snapshot({ days: 30 });

    expect(snapshot.bySurface).toEqual([]);
    expect(snapshot.totals.calls).toBe(0);
    expect(snapshot.alerts).toEqual([]);
    expect(snapshot.outcomes).toEqual({
      sample: 0,
      schemaValidRate: 0,
      retrievalHitRate: null,
      redirectShare: null,
    });
    expect(snapshot.today).toEqual({
      guestSpendUsd: 0,
      breakerCapUsd: 0.5,
      breakerTrip: false,
      cacheOnlyUntil: null,
    });
  });
});

describe("computeRagMetrics reuse (Story 34-10 outcomes)", () => {
  it("computes the golden-set outcome block through the shared helper", () => {
    expect(
      computeRagMetrics(
        aggregateOutcomesFixture(goldenRows, new Date(NOW_MS - 30 * 86_400_000), NOW, [
          "explain",
          "conversation",
        ]),
      ),
    ).toEqual({
      sample: 9,
      schemaValidRate: 8 / 9,
      retrievalHitRate: 4 / 6,
      redirectShare: 1 / 7,
    });
  });
});
