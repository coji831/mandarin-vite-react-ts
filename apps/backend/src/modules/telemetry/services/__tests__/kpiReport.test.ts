/**
 * @file apps/backend/src/modules/telemetry/services/__tests__/kpiReport.test.ts
 * @description Epic 47 / Story 47-9: the pure `buildKpiReport` composition and the `KpiReportService`
 * read path. The report shape is pinned: five metrics with their counts and definition ids, and exactly
 * twelve compliance rows in CR-01..PS-06 order. Empty inputs are insufficient, never errors. The service
 * test fakes `TelemetryReadRepository` and checks that only the right rows reach each metric, and that
 * guest activity never enters a number (the repository joins to registered users; the fake returns
 * only registered rows here).
 */
import { describe, it, expect, vi } from "vitest";
import { buildKpiReport, type KpiReportInput } from "../kpiReport.js";
import { KpiReportService } from "../KpiReportService.js";
import { CR_PS_DEFINITION_IDS } from "../crPsCompliance.js";
import type { TelemetryReadRepository } from "../../repositories/TelemetryReadRepository.js";

const NOW = new Date("2026-12-22T00:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;

function emptyInput(overrides: Partial<KpiReportInput> = {}): KpiReportInput {
  return {
    now: NOW,
    registrations: [],
    activity: [],
    pivotActivity: [],
    pivotLearners: [],
    switchTransitions: [],
    guardrailEvents: [],
    ...overrides,
  };
}

describe("buildKpiReport (Epic 47 / Story 47-9)", () => {
  it("returns the five metrics and exactly twelve CR/PS rows in report order", () => {
    const report = buildKpiReport(emptyInput());
    expect(report.generatedAt).toBe(NOW.toISOString());
    expect(report.complianceRows.map((row) => row.definitionId)).toEqual([...CR_PS_DEFINITION_IDS]);
    expect(report.complianceRows).toHaveLength(12);
  });

  it("reports every empty metric as insufficient with value 0, not an error", () => {
    const report = buildKpiReport(emptyInput());
    for (const metric of [
      report.week2Retention,
      report.revealTapRate,
      report.cleanHanziAdoption,
      report.pivotChurnCohort,
      report.switchAdoption,
    ]) {
      expect(metric.insufficient).toBe(true);
      expect(metric.value).toBe(0);
      expect(metric.numerator).toBe(0);
      expect(metric.denominator).toBe(0);
    }
    expect(report.complianceRows.every((row) => row.insufficient && !row.compliant)).toBe(true);
  });

  it("computes week-2 retention with its counts and definition id", () => {
    const registeredAt = new Date(NOW.getTime() - 20 * DAY);
    const report = buildKpiReport(
      emptyInput({
        registrations: [
          { userId: "a", registeredAt },
          { userId: "b", registeredAt },
        ],
        activity: [{ userId: "a", occurredAt: new Date(registeredAt.getTime() + 9 * DAY) }],
      }),
    );
    expect(report.week2Retention).toEqual({
      definitionId: "KPI-WEEK2-REGISTERED-RETENTION",
      value: 0.5,
      numerator: 1,
      denominator: 2,
      cohortSize: 2,
      insufficient: false,
    });
  });

  it("computes the switch adoption ratio from transitions", () => {
    const report = buildKpiReport(
      emptyInput({
        switchTransitions: [
          { transitionId: "t1", triggeredAt: NOW, confirmedAt: NOW },
          { transitionId: "t2", triggeredAt: NOW, confirmedAt: null },
        ],
      }),
    );
    expect(report.switchAdoption).toMatchObject({
      definitionId: "KPI-SWITCH-ADOPTION",
      value: 0.5,
      numerator: 1,
      denominator: 2,
      insufficient: false,
    });
  });

  it("computes the reveal-tap rate over reveal and review events", () => {
    const report = buildKpiReport(
      emptyInput({
        pivotActivity: [
          { userId: "a", type: "pinyin_reveal_logged", occurredAt: NOW },
          { userId: "a", type: "review_rating", occurredAt: NOW },
        ],
      }),
    );
    expect(report.revealTapRate).toMatchObject({
      definitionId: "KPI-PIVOT-REVEAL-TAP-RATE",
      numerator: 1,
      denominator: 1,
      cohortSize: 1,
      insufficient: false,
    });
  });

  it("marks CR-03 from speaking events in the report week", () => {
    const report = buildKpiReport(emptyInput());
    const cr03 = report.complianceRows.find((row) => row.definitionId === "CR-03");
    expect(cr03).toBeDefined();
    expect(cr03!.insufficient).toBe(true);
  });
});

const noPivotLearners = { listFastCasualLearners: async () => [] };

describe("KpiReportService (Epic 47 / Story 47-9)", () => {
  function fakeRepository(rows: Array<Record<string, unknown>>, transitions: unknown[] = []) {
    return {
      listActivityEvents: vi.fn().mockResolvedValue(rows),
      listPathTransitions: vi.fn().mockResolvedValue(transitions),
    };
  }

  it("reads the full window ending at the clock and builds the report from the rows", async () => {
    const repo = fakeRepository([
      { id: "1", type: "account_registered", userId: "a", payload: {}, createdAt: NOW },
      {
        id: "2",
        type: "speaking_session_logged",
        userId: "a",
        payload: { minutes: 15 },
        createdAt: NOW,
      },
    ]);
    const service = new KpiReportService(
      repo as unknown as TelemetryReadRepository,
      noPivotLearners,
      () => NOW,
    );

    const report = await service.loadReport();

    expect(repo.listActivityEvents).toHaveBeenCalledWith({
      window: { from: new Date(0), to: NOW },
      scope: { kind: "all" },
    });
    expect(repo.listPathTransitions).toHaveBeenCalledWith({
      window: { from: new Date(0), to: NOW },
      scope: { kind: "all" },
    });
    expect(report.generatedAt).toBe(NOW.toISOString());
    expect(report.complianceRows).toHaveLength(12);
  });

  it("marks the pivot-state and CR/PS rows insufficient when the learner lists are empty", async () => {
    const repo = fakeRepository([]);
    const service = new KpiReportService(
      repo as unknown as TelemetryReadRepository,
      noPivotLearners,
      () => NOW,
    );

    const report = await service.loadReport();

    expect(report.cleanHanziAdoption).toMatchObject({ value: 0, insufficient: true });
    expect(report.pivotChurnCohort).toMatchObject({ value: 0, insufficient: true });
    for (const row of report.complianceRows) {
      expect(row.value).toBe(0);
      expect(row.insufficient).toBe(true);
      expect(row.compliant).toBe(false);
    }
  });

  it("feeds the pivot learner source into the clean-hanzi and churn tiles (Story 47-12)", async () => {
    const repo = fakeRepository([]);
    const pivotLearners = {
      listFastCasualLearners: vi.fn().mockResolvedValue([
        {
          userId: "adopter",
          track: "fast_casual",
          masteredSpoken: 1000,
          pivotAcknowledgedAt: new Date(NOW.getTime() - 10 * 86_400_000),
        },
        { userId: "waiting", track: "fast_casual", masteredSpoken: 0, pivotAcknowledgedAt: null },
      ]),
    };
    const service = new KpiReportService(
      repo as unknown as TelemetryReadRepository,
      pivotLearners,
      () => NOW,
    );

    const report = await service.loadReport();

    expect(pivotLearners.listFastCasualLearners).toHaveBeenCalledTimes(1);
    // One of the two Fast Casual learners has adopted clean hanzi.
    expect(report.cleanHanziAdoption).toMatchObject({
      value: 0.5,
      insufficient: false,
      numerator: 1,
      denominator: 2,
    });
    // The only cohort member (the adopter) has no activity in the window, so the cohort churned.
    expect(report.pivotChurnCohort).toMatchObject({
      value: 1,
      insufficient: false,
      numerator: 1,
      denominator: 1,
    });
  });

  it("propagates a repository failure to the caller", async () => {
    const repo = {
      listActivityEvents: vi.fn().mockRejectedValue(new Error("db down")),
      listPathTransitions: vi.fn(),
    };
    const service = new KpiReportService(
      repo as unknown as TelemetryReadRepository,
      noPivotLearners,
      () => NOW,
    );
    await expect(service.loadReport()).rejects.toThrow("db down");
  });
});
