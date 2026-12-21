/**
 * @file apps/backend/src/modules/review/__tests__/mastery-seam.test.ts
 * @description Mastery seam contract test (Epic 35 / Story 35-2, D12).
 *
 * Proves the `ReviewService.recordRating` write path feeds the LOCKED shared
 * predicate (`isMastered` imported from `@mandarin/shared-constants` — never a
 * local copy):
 *  - simulated multi-day `audio_spoken` successes flip `isMastered` true;
 *  - repeated successes on the same UTC day count as one production session
 *    (still false), and crossing a UTC day adds a session;
 *  - `again` resets `stabilityDays` while the counters stay cumulative;
 *  - other dimensions and the legacy `null` row stay untouched and are never
 *    mastered.
 *
 * The repository is an in-memory fake that mirrors the Prisma upsert's
 * ignore-`undefined` semantics, so the real service + real predicate are what
 * is under test.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

vi.mock("../../../shared/infrastructure/database/client.js", () => ({
  prisma: {},
}));

import { isMastered } from "@mandarin/shared-constants";
import { ReviewService } from "../services/ReviewService.js";

interface StoredRow {
  id: string;
  userId: string;
  itemType: string;
  itemId: string;
  skillDimension: string | null;
  studyCount: number;
  correctCount: number;
  lastReviewed: Date | null;
  nextReview: Date;
  intervalDays: number;
  stabilityDays: number;
  productionSuccessCount: number;
  productionSessionCount: number;
  lastProductionAt: Date | null;
  source: string;
}

class InMemoryReviewRepository {
  rows: StoredRow[] = [];
  private seq = 0;

  async findByUserAndItem(
    userId: string,
    itemType: string,
    itemId: string,
    skillDimension: string | null = null,
  ): Promise<StoredRow | null> {
    const row = this.find(userId, itemType, itemId, skillDimension);
    return row ? { ...row } : null;
  }

  async upsert(
    userId: string,
    itemType: string,
    itemId: string,
    data: Record<string, unknown>,
    skillDimension: string | null = null,
  ): Promise<StoredRow> {
    let row = this.find(userId, itemType, itemId, skillDimension);
    const isNew = row === undefined;
    if (!row) {
      row = {
        id: `srs-${++this.seq}`,
        userId,
        itemType,
        itemId,
        skillDimension,
        studyCount: 0,
        correctCount: 0,
        lastReviewed: null,
        nextReview: new Date(),
        intervalDays: 1,
        stabilityDays: 0,
        productionSuccessCount: 0,
        productionSessionCount: 0,
        lastProductionAt: null,
        source: "viewed",
      };
      this.rows.push(row);
    }

    // Prisma ignores `undefined` keys; only defined values are written.
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      if (!isNew && key === "source") continue;
      (row as unknown as Record<string, unknown>)[key] = value;
    }
    return { ...row };
  }

  private find(
    userId: string,
    itemType: string,
    itemId: string,
    skillDimension: string | null,
  ): StoredRow | undefined {
    return this.rows.find(
      (row) =>
        row.userId === userId &&
        row.itemType === itemType &&
        row.itemId === itemId &&
        row.skillDimension === skillDimension,
    );
  }
}

describe("mastery seam — audio_spoken write path (Epic 35 / Story 35-2, D12)", () => {
  let repository: InMemoryReviewRepository;
  let service: ReviewService;
  const activityService = { record: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    repository = new InMemoryReviewRepository();
    service = new ReviewService(repository as any, activityService as any);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function rate(
    iso: string,
    rating: "again" | "good" | "easy",
    skillDimension: string | null = "audio_spoken",
  ): Promise<StoredRow> {
    vi.setSystemTime(new Date(iso));
    await service.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating,
      skillDimension,
    });
    const row = repository.rows.find(
      (candidate) =>
        candidate.userId === "user123" &&
        candidate.itemType === "word" &&
        candidate.itemId === "w_00001" &&
        candidate.skillDimension === skillDimension,
    );
    expect(row, "SRS row written").toBeDefined();
    return row!;
  }

  it("flips isMastered true after simulated multi-day audio_spoken successes", async () => {
    // FSRS (default parameters): one easy per UTC day; stability 8.30 → 18.01 → 26.82 days.
    // The 21-day threshold is crossed on day 3.
    const day1 = await rate("2026-12-01T10:00:00.000Z", "easy");
    expect(day1.stabilityDays).toBeCloseTo(8.2956, 3);
    expect(day1.productionSuccessCount).toBe(1);
    expect(day1.productionSessionCount).toBe(1);
    expect(isMastered(day1)).toBe(false);

    const day2 = await rate("2026-12-02T10:00:00.000Z", "easy");
    expect(day2.stabilityDays).toBeCloseTo(18.015, 2);
    expect(day2.productionSuccessCount).toBe(2);
    expect(day2.productionSessionCount).toBe(2);
    expect(isMastered(day2)).toBe(false);

    const day3 = await rate("2026-12-03T10:00:00.000Z", "easy");
    expect(day3.stabilityDays).toBeCloseTo(26.823, 2);
    expect(day3.productionSuccessCount).toBe(3);
    expect(day3.productionSessionCount).toBe(3);
    expect(isMastered(day3)).toBe(true);
  });

  it("treats two successes on the same UTC day as one session (still unmastered)", async () => {
    await rate("2026-12-01T00:10:00.000Z", "easy");
    await rate("2026-12-01T12:00:00.000Z", "easy");
    const third = await rate("2026-12-01T23:50:00.000Z", "easy");

    // Production successes are met, but it is still ONE UTC day, so unmastered.
    expect(third.stabilityDays).toBeCloseTo(19.91465949, 4);
    expect(third.productionSuccessCount).toBe(3);
    expect(third.productionSessionCount).toBe(1);
    expect(isMastered(third)).toBe(false);

    // 15 minutes later, but on a new UTC day → a second session; now mastered.
    const nextDay = await rate("2026-12-02T00:05:00.000Z", "easy");
    expect(nextDay.productionSessionCount).toBe(2);
    expect(nextDay.productionSuccessCount).toBe(4);
    expect(nextDay.stabilityDays).toBeGreaterThanOrEqual(21);
    expect(isMastered(nextDay)).toBe(true);
  });

  it("resets stabilityDays on again while the counters stay cumulative", async () => {
    await rate("2026-12-01T10:00:00.000Z", "easy");
    await rate("2026-12-02T10:00:00.000Z", "easy");
    const mastered = await rate("2026-12-03T10:00:00.000Z", "easy");
    expect(isMastered(mastered)).toBe(true);

    const afterAgain = await rate("2026-12-04T10:00:00.000Z", "again");
    // FSRS lowers stability on a lapse; it is not reset to 0. Still below the 21-day threshold.
    expect(afterAgain.stabilityDays).toBeGreaterThan(0);
    expect(afterAgain.stabilityDays).toBeLessThan(21);
    expect(afterAgain.productionSuccessCount).toBe(3);
    expect(afterAgain.productionSessionCount).toBe(3);
    expect(afterAgain.lastProductionAt).toEqual(new Date("2026-12-03T10:00:00.000Z"));
    expect(isMastered(afterAgain)).toBe(false);

    // A subsequent success keeps stability positive; counters keep climbing.
    const rebuilt = await rate("2026-12-04T11:00:00.000Z", "good");
    expect(rebuilt.stabilityDays).toBeGreaterThan(0);
    expect(rebuilt.productionSuccessCount).toBe(4);
    expect(isMastered(rebuilt)).toBe(false);
  });

  it.each(["digital_recognition", "handwriting", "grammar_usage", null])(
    "leaves mastery columns untouched for skillDimension %s (never mastered)",
    async (dimension) => {
      await rate("2026-12-01T10:00:00.000Z", "easy", dimension);
      await rate("2026-12-02T10:00:00.000Z", "easy", dimension);
      const row = await rate("2026-12-03T10:00:00.000Z", "easy", dimension);

      // FSRS stability is written on every row; the mastery counters are not.
      expect(row.stabilityDays).toBeGreaterThan(0);
      expect(row.productionSuccessCount).toBe(0);
      expect(row.productionSessionCount).toBe(0);
      expect(row.lastProductionAt).toBeNull();
      expect(isMastered(row)).toBe(false);
    },
  );
});
