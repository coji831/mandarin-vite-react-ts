/**
 * @file apps/backend/src/modules/speech-scoring/services/__tests__/GuestAttemptBudgetService.test.ts
 * @description Unit tests for Epic 31's own ASR guest attempt budget
 * (Story 31-5): the 3-scored-attempt gate sub-cap, the 3+3 speaking quota,
 * `self_check` exclusion, the UTC day boundary and the quota text helper.
 */
import { describe, it, expect } from "vitest";
import { toneGateAttemptBudget } from "@mandarin/shared-types";
import type { ScoringAttemptRepository } from "../../repositories/ScoringAttemptRepository.js";
import type { ScoringMode } from "../../types/index.js";
import {
  GuestAttemptBudgetService,
  quotaStateText,
  startOfUtcDay,
} from "../GuestAttemptBudgetService.js";

interface BudgetRow {
  ownerKey: string;
  mode: ScoringMode;
  attemptNumber: number;
  status: string;
  createdAt: Date;
}

/** In-memory Prisma-semantics fake for the two budget queries. */
function makeRepository(rows: BudgetRow[]) {
  return {
    rows,
    findScoredGateAttemptNumbersSince: async (ownerKey: string, since: Date) => {
      const numbers = new Set<number>();
      for (const row of rows) {
        if (row.ownerKey !== ownerKey || row.mode !== "gate") continue;
        if (row.status === "self_check") continue;
        if (row.createdAt < since) continue;
        numbers.add(row.attemptNumber);
      }
      return [...numbers];
    },
    countScoredAttemptsSince: async (ownerKey: string, mode: ScoringMode, since: Date) =>
      rows.filter(
        (row) =>
          row.ownerKey === ownerKey &&
          row.mode === mode &&
          row.status !== "self_check" &&
          row.createdAt >= since,
      ).length,
  };
}

const GUEST = "guest:guest-1";
const NOW = new Date("2026-12-17T12:00:00.000Z");

function gateRows(count: number, createdAt = NOW): BudgetRow[] {
  return Array.from({ length: count }, (_, index) => ({
    ownerKey: GUEST,
    mode: "gate" as const,
    attemptNumber: index + 1,
    status: "passed",
    createdAt,
  }));
}

function speakingRows(
  mode: "shadowing" | "read-aloud",
  count: number,
  createdAt = NOW,
): BudgetRow[] {
  return Array.from({ length: count }, () => ({
    ownerKey: GUEST,
    mode,
    attemptNumber: 1,
    status: "in_progress",
    createdAt,
  }));
}

function makeService(rows: BudgetRow[], now = NOW) {
  const repository = makeRepository(rows);
  const service = new GuestAttemptBudgetService(
    repository as unknown as ScoringAttemptRepository,
    () => now,
  );
  return { service, repository };
}

describe("GuestAttemptBudgetService — gate sub-cap", () => {
  it("uses the shared toneGateAttemptBudget constant for the cap", async () => {
    expect(toneGateAttemptBudget.maxScoredGateAttempts).toBe(3);
    const { service } = makeService([]);
    const budget = await service.gateBudget(GUEST);
    expect(budget.max).toBe(toneGateAttemptBudget.maxScoredGateAttempts);
  });

  it("3 scored gate attempts in the UTC day → blocked", async () => {
    const { service } = makeService(gateRows(3));
    const budget = await service.gateBudget(GUEST);

    expect(budget.attemptsUsedToday).toBe(3);
    expect(budget.max).toBe(3);
    expect(budget.blocked).toBe(true);
    expect(budget.quotaState).toBe("Guest gate attempts left today: 0 of 3");
  });

  it("2 scored gate attempts → not blocked", async () => {
    const { service } = makeService(gateRows(2));
    const budget = await service.gateBudget(GUEST);

    expect(budget.attemptsUsedToday).toBe(2);
    expect(budget.blocked).toBe(false);
    expect(budget.quotaState).toBe("Guest gate attempts left today: 1 of 3");
  });

  it("counts distinct attempt numbers (many rows in one attempt = one attempt)", async () => {
    const rows: BudgetRow[] = [
      ...Array.from({ length: 20 }, () => ({
        ownerKey: GUEST,
        mode: "gate" as const,
        attemptNumber: 1,
        status: "in_progress",
        createdAt: NOW,
      })),
    ];
    const { service } = makeService(rows);
    const budget = await service.gateBudget(GUEST);

    expect(budget.attemptsUsedToday).toBe(1);
    expect(budget.blocked).toBe(false);
  });

  it("excludes self_check rows from the gate count", async () => {
    const rows: BudgetRow[] = [
      ...gateRows(2),
      {
        ownerKey: GUEST,
        mode: "gate",
        attemptNumber: 3,
        status: "self_check",
        createdAt: NOW,
      },
    ];
    const { service } = makeService(rows);
    const budget = await service.gateBudget(GUEST);

    expect(budget.attemptsUsedToday).toBe(2);
    expect(budget.blocked).toBe(false);
    expect(budget.quotaState).toBe("Guest gate attempts left today: 1 of 3");
  });

  it("counts only rows since the start of the UTC day (23:59 yesterday excluded after midnight)", async () => {
    const yesterdayLate = new Date("2026-12-16T23:59:59.999Z");
    const rows: BudgetRow[] = [
      ...gateRows(3, yesterdayLate),
      {
        ownerKey: GUEST,
        mode: "gate",
        attemptNumber: 4,
        status: "passed",
        createdAt: new Date("2026-12-17T00:00:00.000Z"),
      },
    ];
    const { service } = makeService(rows, new Date("2026-12-17T00:00:01.000Z"));
    const budget = await service.gateBudget(GUEST);

    expect(budget.attemptsUsedToday).toBe(1);
    expect(budget.blocked).toBe(false);
  });

  it("startOfUtcDay returns the UTC midnight for a timestamp", () => {
    expect(startOfUtcDay(new Date("2026-12-17T23:59:59.999Z")).toISOString()).toBe(
      "2026-12-17T00:00:00.000Z",
    );
  });
});

describe("GuestAttemptBudgetService — speaking 3+3 quota", () => {
  it("counts shadowing and read-aloud separately, capped at 3 each", async () => {
    const rows = [...speakingRows("shadowing", 3), ...speakingRows("read-aloud", 1)];
    const { service } = makeService(rows);

    const shadowing = await service.speakingBudget(GUEST, "shadowing");
    const readAloud = await service.speakingBudget(GUEST, "read-aloud");

    expect(shadowing).toEqual({
      attemptsUsedToday: 3,
      max: toneGateAttemptBudget.dailyShadowingTries,
      blocked: true,
      quotaState: "Guest shadowing tries left today: 0 of 3",
    });
    expect(readAloud).toEqual({
      attemptsUsedToday: 1,
      max: toneGateAttemptBudget.dailyReadAloudTries,
      blocked: false,
      quotaState: "Guest read-aloud tries left today: 2 of 3",
    });
  });

  it("blocks each format at its own cap", async () => {
    const { service } = makeService([
      ...speakingRows("shadowing", 2),
      ...speakingRows("read-aloud", 3),
    ]);

    expect((await service.speakingBudget(GUEST, "shadowing")).blocked).toBe(false);
    expect((await service.speakingBudget(GUEST, "read-aloud")).blocked).toBe(true);
  });

  it("excludes self_check rows from the speaking count", async () => {
    const rows: BudgetRow[] = [
      ...speakingRows("shadowing", 2),
      {
        ownerKey: GUEST,
        mode: "shadowing",
        attemptNumber: 1,
        status: "self_check",
        createdAt: NOW,
      },
    ];
    const { service } = makeService(rows);

    const budget = await service.speakingBudget(GUEST, "shadowing");

    expect(budget.attemptsUsedToday).toBe(2);
    expect(budget.blocked).toBe(false);
  });

  it("resets after the UTC day boundary", async () => {
    const rows = speakingRows("read-aloud", 3, new Date("2026-12-16T23:59:59.000Z"));
    const { service } = makeService(rows, new Date("2026-12-17T00:00:00.000Z"));

    const budget = await service.speakingBudget(GUEST, "read-aloud");

    expect(budget.attemptsUsedToday).toBe(0);
    expect(budget.blocked).toBe(false);
    expect(budget.quotaState).toBe("Guest read-aloud tries left today: 3 of 3");
  });
});

describe("quotaStateText", () => {
  it("formats remaining tries and clamps at 0", () => {
    expect(quotaStateText("gate", 1, 3)).toBe("Guest gate attempts left today: 2 of 3");
    expect(quotaStateText("shadowing", 2, 3)).toBe("Guest shadowing tries left today: 1 of 3");
    expect(quotaStateText("read-aloud", 0, 3)).toBe("Guest read-aloud tries left today: 3 of 3");
    expect(quotaStateText("gate", 3, 3)).toBe("Guest gate attempts left today: 0 of 3");
    expect(quotaStateText("gate", 5, 3)).toBe("Guest gate attempts left today: 0 of 3");
  });
});
