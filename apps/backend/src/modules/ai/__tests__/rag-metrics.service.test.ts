/**
 * @file apps/backend/src/modules/ai/__tests__/rag-metrics.service.test.ts
 * @description Fixture-driven tests for `RagMetricsService` / `computeRagMetrics`
 *   (Epic 34 / Story 34-9) over the committed golden-set fixtures
 *   (`fixtures/golden-set-outcomes.json`, rows tagged `goldenSetId`):
 *   exact retrieval-hit-rate / redirect-share / schemaValidRate numbers, the
 *   empty-fixture edge (null rates + sample 0), outcome-null redirected-share
 *   exclusion, non-retrieval-surface hit exclusion, window clamping and the
 *   createdAt-bounded repository call.
 */
import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  RAG_METRICS_DEFAULT_WINDOW_DAYS,
  RETRIEVAL_SURFACES,
  RagMetricsService,
  computeRagMetrics,
  resolveMetricsWindowDays,
} from "../services/rag-metrics.service.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type { AICallLogOutcomeAggregate } from "../types/ai-call-log.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_PATH = path.join(__dirname, "fixtures", "golden-set-outcomes.json");

interface GoldenRow {
  id: string;
  createdAt: string;
  surface: string;
  retrievalHit: boolean | null;
  outcome: string | null;
  redirect: boolean | null;
  schemaValid: boolean;
  goldenSetId: string | null;
}

const goldenRows = JSON.parse(fs.readFileSync(FIXTURE_PATH, "utf-8")) as GoldenRow[];
const NOW = new Date("2026-12-18T12:00:00.000Z");

/** Mirror of the repository's bounded SQL aggregate over an in-memory fixture. */
function aggregateFixture(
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
    schemaValidCount: inWindow.filter((row) => row.schemaValid === true).length,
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

function fakeRepository(rows: GoldenRow[]) {
  const aggregateOutcomes = vi.fn(
    async (from: Date, to: Date, surfaces: readonly string[]): Promise<AICallLogOutcomeAggregate> =>
      aggregateFixture(rows, from, to, surfaces),
  );
  return {
    repository: { aggregateOutcomes } as unknown as AICallLogRepository,
    aggregateOutcomes,
  };
}

describe("golden-set fixtures (Story 34-9)", () => {
  it("commits outcome rows tagged with goldenSetId", () => {
    expect(goldenRows.length).toBeGreaterThan(0);
    expect(goldenRows.every((row) => row.goldenSetId === "rag-1-v1")).toBe(true);
    expect(goldenRows.some((row) => row.outcome !== null)).toBe(true);
    expect(goldenRows.some((row) => row.outcome === null)).toBe(true);
    expect(
      goldenRows.some(
        (row) => !RETRIEVAL_SURFACES.includes(row.surface as never) && row.retrievalHit !== null,
      ),
    ).toBe(true);
  });
});

describe("RagMetricsService.compute on the golden set (Story 34-9)", () => {
  it("computes exact retrieval-hit-rate, redirect-share, sample and schemaValidRate", async () => {
    const { repository, aggregateOutcomes } = fakeRepository(goldenRows);
    const service = new RagMetricsService({ repository, now: () => NOW });

    const metrics = await service.compute(30);

    // 9 rows: schemaValid 8/9; retrieval surfaces with non-null retrievalHit =
    // 6 rows (4 hits → 4/6; the mnemonics hit is excluded); outcome non-null =
    // 7 rows (1 redirect → 1/7).
    expect(metrics.sample).toBe(9);
    expect(metrics.schemaValidRate).toBeCloseTo(8 / 9, 10);
    expect(metrics.retrievalHitRate).toBeCloseTo(4 / 6, 10);
    expect(metrics.redirectShare).toBeCloseTo(1 / 7, 10);

    expect(aggregateOutcomes).toHaveBeenCalledTimes(1);
    const [from, to, surfaces] = aggregateOutcomes.mock.calls[0];
    expect(to).toEqual(NOW);
    expect(from.toISOString()).toBe("2026-11-18T12:00:00.000Z");
    expect(surfaces).toEqual(["explain", "conversation"]);
    expect(from.getTime()).toBeLessThan(to.getTime());
  });

  it("excludes rows with no outcome from the redirect-share denominator", async () => {
    const rows = goldenRows.filter((row) => row.outcome === null || row.outcome === "accepted");
    const { repository } = fakeRepository(rows);
    const service = new RagMetricsService({ repository, now: () => NOW });

    const metrics = await service.compute(30);

    const acceptedRows = rows.filter((row) => row.outcome === "accepted").length;
    expect(metrics.redirectShare).toBe(0);
    expect(
      aggregateFixture(rows, new Date(NOW.getTime() - 30 * 86_400_000), NOW, [
        "explain",
        "conversation",
      ]).outcomeDenominator,
    ).toBe(acceptedRows);
  });

  it("excludes retrievalHit on non-retrieval surfaces from the hit-rate", async () => {
    const onlyNonRetrieval = goldenRows.filter((row) => row.surface === "mnemonics");
    const { repository } = fakeRepository(onlyNonRetrieval);
    const service = new RagMetricsService({ repository, now: () => NOW });

    const metrics = await service.compute(30);
    expect(metrics.retrievalHitRate).toBeNull();
  });

  it("empty fixture → null rates + sample 0", async () => {
    const { repository } = fakeRepository([]);
    const service = new RagMetricsService({ repository, now: () => NOW });

    const metrics = await service.compute(30);
    expect(metrics).toEqual({
      retrievalHitRate: null,
      redirectShare: null,
      sample: 0,
      schemaValidRate: 0,
    });
  });

  it("clamps the window (default 30, range 1–180)", async () => {
    expect(resolveMetricsWindowDays(undefined)).toBe(RAG_METRICS_DEFAULT_WINDOW_DAYS);
    expect(resolveMetricsWindowDays(0)).toBe(1);
    expect(resolveMetricsWindowDays(-5)).toBe(1);
    expect(resolveMetricsWindowDays(500)).toBe(180);
    expect(resolveMetricsWindowDays(Number.NaN)).toBe(30);

    const { repository, aggregateOutcomes } = fakeRepository(goldenRows);
    const service = new RagMetricsService({ repository, now: () => NOW });
    await service.compute(500);
    const [from, to] = aggregateOutcomes.mock.calls[0];
    expect(to.getTime() - from.getTime()).toBe(180 * 86_400_000);
  });
});

describe("computeRagMetrics edge cases (Story 34-9)", () => {
  it("returns null rates when the denominators are zero", () => {
    expect(
      computeRagMetrics({
        sample: 0,
        schemaValidCount: 0,
        retrievalDenominator: 0,
        retrievalHitCount: 0,
        outcomeDenominator: 0,
        redirectCount: 0,
      }),
    ).toEqual({
      retrievalHitRate: null,
      redirectShare: null,
      sample: 0,
      schemaValidRate: 0,
    });
  });

  it("computes exact ratios from supplied counts", () => {
    expect(
      computeRagMetrics({
        sample: 4,
        schemaValidCount: 3,
        retrievalDenominator: 2,
        retrievalHitCount: 1,
        outcomeDenominator: 4,
        redirectCount: 1,
      }),
    ).toEqual({
      retrievalHitRate: 0.5,
      redirectShare: 0.25,
      sample: 4,
      schemaValidRate: 0.75,
    });
  });
});
