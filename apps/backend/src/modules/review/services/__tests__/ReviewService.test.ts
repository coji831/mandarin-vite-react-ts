/**
 * @file modules/review/services/__tests__/ReviewService.test.js
 * @description Unit tests for ReviewService — buildRadicalItem and radical path in getReviewItems
 * Story 19.3: RadicalProgress + SRS Review Integration
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// Mock content utilities: shuffleArray is identity for deterministic option
// ordering. stripToneMarks (marks-only, tone-item path) is mocked as identity.
// The pinyin path uses the REAL @mandarin/shared-utils stripToneAndDigits /
// normalizeTone (not mocked), so the Phase-1 assertions verify actual
// digit-stripping + neutral-tone normalization.
vi.mock("../../../../shared/utils/contentUtils.js", () => ({
  stripToneMarks: vi.fn((s) => s),
  shuffleArray: vi.fn((arr) => arr),
}));

// Mock Prisma
vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    pinyinSyllable: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    characterRadical: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    radical: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    tone: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  },
}));

import { SRS_ITEM_TYPES } from "@mandarin/shared-constants";
import { prisma } from "../../../../shared/infrastructure/database/client.js";
import { findPiiKeys } from "../../../activity/index.js";
import { ReviewService, srsKey } from "../ReviewService.js";

describe("ReviewService - buildRadicalItem", () => {
  let reviewService: ReviewService;
  let mockReviewRepository: any;
  let mockActivityService: any;

  beforeEach(() => {
    vi.clearAllMocks();

    mockReviewRepository = {
      findByUserAndTypes: vi.fn(),
      findWordReviewPool: vi.fn(),
      countDue: vi.fn(),
    };
    mockActivityService = { record: vi.fn() };

    reviewService = new ReviewService(mockReviewRepository, mockActivityService);

    // Default: no SRS items exist / no HSK 1-2 word pool
    mockReviewRepository.findByUserAndTypes.mockResolvedValue([]);
    mockReviewRepository.findWordReviewPool.mockResolvedValue([]);
  });

  /**
   * Helper: creates a mock radical content object
   */
  function createMockRadical(id: string, overrides: Record<string, unknown> = {}) {
    return {
      id,
      glyph: overrides.glyph || "木",
      namePinyin: overrides.namePinyin || "mù",
      meaning: overrides.meaning || "tree",
      ...overrides,
    };
  }

  describe("radical item from getReviewItems with type=radical", () => {
    it("should build correct shape for a radical item with source=all", async () => {
      const radical = createMockRadical("rad_0001");
      vi.mocked(prisma.radical.findMany).mockResolvedValue([radical] as any);

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "radical",
        limit: 10,
      });

      expect(items).toHaveLength(1);
      const item = items[0];

      expect(item.itemType).toBe("radical");
      expect(item.itemId).toBe("rad_0001");
      expect(item.front).toBe("mù");
      expect(item.character).toBe("木");
      expect(item.back).toBe("木 (mù) — tree");
      expect(item.category).toBe("radicals");
      expect(item.meaning).toBe("tree");
      expect(item.pinyinPlain).toBe("rad_0001");
      expect(item.studyCount).toBe(0);
      expect(item.correctCount).toBe(0);
      expect(item.intervalDays).toBe(1);
      expect(item.id).toBe("radical-rad_0001");
      expect(item.nextReview).toBeTruthy();
      // Options array: correct option (no distractors when pool has 1 radical)
      expect(item.options).toBeDefined();
      expect(Array.isArray(item.options)).toBe(true);
      expect(item.options!).toHaveLength(1);
      expect(item.options![0]).toEqual({ glyph: "木", meaning: "tree", id: "rad_0001" });
    });

    it("should return null when filtered by 'due' source and nextReview is in the future", async () => {
      const radical = createMockRadical("rad_0001");

      // SRS item has nextReview in the future
      const futureDate = new Date(Date.now() + 86400000 * 7); // 7 days from now
      vi.mocked(prisma.radical.findMany).mockResolvedValue([radical] as any);

      mockReviewRepository.findByUserAndTypes.mockResolvedValue([
        {
          id: "srs-1",
          itemType: "radical",
          itemId: "rad_0001",
          nextReview: futureDate,
          lastReviewed: new Date(),
          studyCount: 3,
          correctCount: 2,
          intervalDays: 7,
        },
      ]);

      const items = await reviewService.getReviewItems("user123", {
        source: "due",
        type: "radical",
        limit: 10,
      });

      // Should be filtered out because nextReview is in the future
      expect(items).toHaveLength(0);
    });

    it("should return item when filtered by 'due' source and nextReview is in the past", async () => {
      const radical = createMockRadical("rad_0001");
      vi.mocked(prisma.radical.findMany).mockResolvedValue([radical] as any);

      // SRS item has nextReview in the past (due for review)
      const pastDate = new Date(Date.now() - 86400000);
      mockReviewRepository.findByUserAndTypes.mockResolvedValue([
        {
          id: "srs-1",
          itemType: "radical",
          itemId: "rad_0001",
          nextReview: pastDate,
          lastReviewed: new Date(),
          studyCount: 3,
          correctCount: 2,
          intervalDays: 7,
        },
      ]);

      const items = await reviewService.getReviewItems("user123", {
        source: "due",
        type: "radical",
        limit: 10,
      });

      expect(items).toHaveLength(1);
      expect(items[0].itemId).toBe("rad_0001");
    });

    it("should return null when filtered by 'recent' source and lastReviewed is more than 7 days ago", async () => {
      const radical = createMockRadical("rad_0001");
      vi.mocked(prisma.radical.findMany).mockResolvedValue([radical] as any);

      // SRS item with lastReviewed more than 7 days ago
      const oldDate = new Date(Date.now() - 86400000 * 10); // 10 days ago
      mockReviewRepository.findByUserAndTypes.mockResolvedValue([
        {
          id: "srs-1",
          itemType: "radical",
          itemId: "rad_0001",
          nextReview: new Date(),
          lastReviewed: oldDate,
          studyCount: 3,
          correctCount: 2,
          intervalDays: 7,
        },
      ]);

      const items = await reviewService.getReviewItems("user123", {
        source: "recent",
        type: "radical",
        limit: 10,
      });

      expect(items).toHaveLength(0);
    });

    it("should return item when filtered by 'recent' source and lastReviewed is within 7 days", async () => {
      const radical = createMockRadical("rad_0001");
      vi.mocked(prisma.radical.findMany).mockResolvedValue([radical] as any);

      // SRS item with lastReviewed within the last 7 days
      const recentDate = new Date(Date.now() - 86400000 * 2); // 2 days ago
      mockReviewRepository.findByUserAndTypes.mockResolvedValue([
        {
          id: "srs-1",
          itemType: "radical",
          itemId: "rad_0001",
          nextReview: new Date(),
          lastReviewed: recentDate,
          studyCount: 3,
          correctCount: 2,
          intervalDays: 7,
        },
      ]);

      const items = await reviewService.getReviewItems("user123", {
        source: "recent",
        type: "radical",
        limit: 10,
      });

      expect(items).toHaveLength(1);
      expect(items[0].itemId).toBe("rad_0001");
    });

    it("should return item when source is 'all' regardless of SRS state", async () => {
      const radical = createMockRadical("rad_0001");
      vi.mocked(prisma.radical.findMany).mockResolvedValue([radical] as any);

      // SRS item with nextReview in the future AND lastReviewed long ago
      // Both conditions would normally filter it out, but source "all" skips filters
      const futureDate = new Date(Date.now() + 86400000 * 30);
      const oldDate = new Date(Date.now() - 86400000 * 30);
      mockReviewRepository.findByUserAndTypes.mockResolvedValue([
        {
          id: "srs-1",
          itemType: "radical",
          itemId: "rad_0001",
          nextReview: futureDate,
          lastReviewed: oldDate,
          studyCount: 5,
          correctCount: 4,
          intervalDays: 30,
        },
      ]);

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "radical",
        limit: 10,
      });

      // Should still be included because source is "all"
      expect(items).toHaveLength(1);
      expect(items[0].itemId).toBe("rad_0001");
      expect(items[0].studyCount).toBe(5);
    });

    it("keeps a zero intervalDays (FSRS learning step, Epic 45 / Story 45-04) instead of defaulting to 1", async () => {
      const radical = createMockRadical("rad_0001");
      vi.mocked(prisma.radical.findMany).mockResolvedValue([radical] as any);
      mockReviewRepository.findByUserAndTypes.mockResolvedValue([
        {
          id: "srs-zero",
          itemType: "radical",
          itemId: "rad_0001",
          nextReview: new Date(Date.now() + 600_000),
          lastReviewed: new Date(),
          studyCount: 1,
          correctCount: 0,
          intervalDays: 0,
        },
      ]);

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "radical",
        limit: 10,
      });

      expect(items).toHaveLength(1);
      expect(items[0].intervalDays).toBe(0);
    });

    it("should return item when no SRS record exists (new item) with source=due", async () => {
      const radical = createMockRadical("rad_0001");
      vi.mocked(prisma.radical.findMany).mockResolvedValue([radical] as any);

      // No SRS items at all — brand new radical
      mockReviewRepository.findByUserAndTypes.mockResolvedValue([]);

      const items = await reviewService.getReviewItems("user123", {
        source: "due",
        type: "radical",
        limit: 10,
      });

      // New items are always due (nextReview defaults to now, which is <= now)
      expect(items).toHaveLength(1);
      expect(items[0].itemId).toBe("rad_0001");
      expect(items[0].studyCount).toBe(0);
    });

    it("should handle missing optional fields gracefully", async () => {
      const radical = createMockRadical("rad_0001", {
        namePinyin: "",
        meaning: "",
      });
      vi.mocked(prisma.radical.findMany).mockResolvedValue([radical] as any);

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "radical",
        limit: 10,
      });

      expect(items).toHaveLength(1);
      expect(items[0].pinyinPlain).toBe("rad_0001");
      expect(items[0].meaning).toBeNull();
      expect(items[0].options).toBeDefined();
      expect(Array.isArray(items[0].options)).toBe(true);
    });
  });

  describe("radical type filter in getReviewItems", () => {
    it("should include radicals when type is empty (all types)", async () => {
      vi.mocked(prisma.radical.findMany).mockResolvedValue([createMockRadical("rad_0001")] as any);

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "",
        limit: 10,
      });

      // Should include radicals when no type filter is specified
      const radicalItems = items.filter((i) => i.itemType === "radical");
      expect(radicalItems.length).toBeGreaterThan(0);
    });

    it("should exclude radicals when type is 'tone'", async () => {
      vi.mocked(prisma.radical.findMany).mockResolvedValue([createMockRadical("rad_0001")] as any);

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "tone",
        limit: 10,
      });

      const radicalItems = items.filter((i) => i.itemType === "radical");
      expect(radicalItems).toHaveLength(0);
    });
  });

  describe("pinyin items (Phase 1 — digitless pinyinPlain + normalized tone)", () => {
    it("emits digitless pinyinPlain and normalizes lexical neutral tone (5 → 0)", async () => {
      vi.mocked(prisma.pinyinSyllable.findMany).mockResolvedValue([
        {
          id: "syl-neutral",
          initial: "b",
          final: "a",
          tone: 5,
          syllable: "ba5",
          isStandard: true,
          characterMappings: [{ character: { glyph: "吧" } }],
        },
      ] as any);

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "pinyin",
        limit: 10,
      });

      expect(items).toHaveLength(1);
      expect(items[0].itemType).toBe("pinyin-syllable");
      expect(items[0].pinyinPlain).toBe("ba"); // stripToneAndDigits("ba5")
      expect(items[0].correctTone).toBe(0); // normalizeTone(5) → canonical 0
    });

    it("emits digitless pinyinPlain for a tone-3 syllable", async () => {
      vi.mocked(prisma.pinyinSyllable.findMany).mockResolvedValue([
        {
          id: "syl-t3",
          initial: "b",
          final: "a",
          tone: 3,
          syllable: "ba3",
          isStandard: true,
          characterMappings: [{ character: { glyph: "把" } }],
        },
      ] as any);

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "pinyin",
        limit: 10,
      });

      expect(items).toHaveLength(1);
      expect(items[0].pinyinPlain).toBe("ba"); // stripToneAndDigits("ba3")
      expect(items[0].correctTone).toBe(3); // normalizeTone(3) unchanged
    });
  });
});

describe("ReviewService - recordRating skill dimension (Epic 27 / Story 27-2)", () => {
  let reviewService: ReviewService;
  let mockReviewRepository: any;
  let mockActivityService: any;

  beforeEach(() => {
    vi.clearAllMocks();

    mockReviewRepository = {
      findByUserAndItem: vi.fn().mockResolvedValue(null),
      upsert: vi.fn().mockResolvedValue({}),
    };
    mockActivityService = { record: vi.fn() };

    reviewService = new ReviewService(mockReviewRepository, mockActivityService);
  });

  it("rejects a dimension outside the closed set before touching the repository", async () => {
    await expect(
      reviewService.recordRating("user123", {
        itemType: "word",
        itemId: "w_00001",
        rating: "good",
        skillDimension: "pronunciation" as never,
      }),
    ).rejects.toThrow(/skillDimension must be one of/);

    expect(mockReviewRepository.findByUserAndItem).not.toHaveBeenCalled();
    expect(mockReviewRepository.upsert).not.toHaveBeenCalled();
  });

  it("reads and writes the given dimension", async () => {
    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "audio_spoken",
    });

    expect(mockReviewRepository.findByUserAndItem).toHaveBeenCalledWith(
      "user123",
      "word",
      "w_00001",
      "audio_spoken",
    );
    expect(mockReviewRepository.upsert).toHaveBeenCalledWith(
      "user123",
      "word",
      "w_00001",
      expect.objectContaining({ studyCount: 1, correctCount: 1 }),
      "audio_spoken",
      expect.any(Function),
    );
  });

  it("projects character progress only for word + digital_recognition", async () => {
    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "digital_recognition",
    });

    expect(mockReviewRepository.upsert).toHaveBeenLastCalledWith(
      "user123",
      "word",
      "w_00001",
      expect.anything(),
      "digital_recognition",
      expect.any(Function),
    );

    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "handwriting",
    });

    expect(mockReviewRepository.upsert).toHaveBeenLastCalledWith(
      "user123",
      "word",
      "w_00001",
      expect.anything(),
      "handwriting",
      expect.any(Function),
    );

    await reviewService.recordRating("user123", {
      itemType: "radical",
      itemId: "rad_0001",
      rating: "good",
      skillDimension: "digital_recognition",
    });

    expect(mockReviewRepository.upsert).toHaveBeenLastCalledWith(
      "user123",
      "radical",
      "rad_0001",
      expect.anything(),
      "digital_recognition",
      expect.any(Function),
    );
  });

  it("keeps the legacy null row when no dimension is given", async () => {
    await reviewService.recordRating("user123", {
      itemType: "radical",
      itemId: "rad_0001",
      rating: "easy",
    });

    expect(mockReviewRepository.findByUserAndItem).toHaveBeenCalledWith(
      "user123",
      "radical",
      "rad_0001",
      null,
    );
    expect(mockReviewRepository.upsert).toHaveBeenCalledWith(
      "user123",
      "radical",
      "rad_0001",
      expect.objectContaining({ studyCount: 1 }),
      null,
      expect.any(Function),
    );
  });

  it("accepts every member of the closed set", async () => {
    for (const skillDimension of [
      "audio_spoken",
      "digital_recognition",
      "handwriting",
      "grammar_usage",
    ]) {
      await reviewService.recordRating("user123", {
        itemType: "word",
        itemId: "w_00002",
        rating: "good",
        skillDimension,
      });
    }

    expect(mockReviewRepository.upsert).toHaveBeenCalledTimes(4);
  });
});

describe("ReviewService - review_rating activity event (Epic 32 / Story 32-5)", () => {
  // Stand-in for the Prisma interactive-transaction client the repository hands to afterWrite.
  const FAKE_TX = { wordCharacter: { findMany: vi.fn().mockResolvedValue([]) } };
  let reviewService: ReviewService;
  let mockReviewRepository: any;
  let mockActivityService: any;

  beforeEach(() => {
    vi.clearAllMocks();

    mockReviewRepository = {
      findByUserAndItem: vi.fn().mockResolvedValue(null),
      // Mirrors ReviewRepository.upsert: the afterWrite hook runs with the transaction client.
      upsert: vi.fn(async (...args: unknown[]) => {
        const afterWrite = args[5] as ((tx: unknown) => Promise<void>) | undefined;
        if (afterWrite) await afterWrite(FAKE_TX);
        return {};
      }),
    };
    mockActivityService = { recordWithin: vi.fn().mockResolvedValue(undefined) };

    reviewService = new ReviewService(mockReviewRepository, mockActivityService);
  });

  it("writes review_rating inside the upsert transaction with its client", async () => {
    const result = await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "audio_spoken",
      source: "due",
      responseMs: 420,
    });

    // FSRS (Story 45-04): a first Good on a New card enters the 10-minute learning step.
    expect(result.intervalDays).toBe(0);
    expect(mockReviewRepository.upsert).toHaveBeenCalledTimes(1);
    expect(mockActivityService.recordWithin).toHaveBeenCalledTimes(1);
    expect(mockActivityService.recordWithin).toHaveBeenCalledWith(FAKE_TX, "user123", {
      type: "review_rating",
      payload: {
        itemType: "word",
        itemId: "w_00001",
        rating: "good",
        skillDimension: "audio_spoken",
        source: "due",
        responseMs: 420,
      },
    });
  });

  it("rolls the SrsCardState write back and propagates when the event write fails", async () => {
    // Fake transaction: staged writes commit only when the whole callback resolves.
    const committed: unknown[] = [];
    mockReviewRepository.upsert.mockImplementation(async (...args: unknown[]) => {
      const staged: unknown[] = [{ srsCardState: args[3] }];
      const afterWrite = args[5] as ((tx: unknown) => Promise<void>) | undefined;
      if (afterWrite) await afterWrite(FAKE_TX);
      committed.push(...staged);
      return {};
    });
    mockActivityService.recordWithin.mockRejectedValue(
      new Error("Failed to record activity event"),
    );

    await expect(
      reviewService.recordRating("user123", {
        itemType: "word",
        itemId: "w_00001",
        rating: "good",
        skillDimension: "audio_spoken",
      }),
    ).rejects.toThrow("Failed to record activity event");

    expect(mockActivityService.recordWithin).toHaveBeenCalledTimes(1);
    expect(committed).toEqual([]);
  });

  it("persists the SrsCardState and the event together when the event write succeeds", async () => {
    const committed: unknown[] = [];
    mockReviewRepository.upsert.mockImplementation(async (...args: unknown[]) => {
      const staged: unknown[] = [{ srsCardState: args[3] }];
      const afterWrite = args[5] as ((tx: unknown) => Promise<void>) | undefined;
      if (afterWrite) await afterWrite(FAKE_TX);
      committed.push(...staged, { activityEvent: "review_rating" });
      return {};
    });

    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "audio_spoken",
    });

    expect(committed).toHaveLength(2);
    expect(committed[0]).toEqual({ srsCardState: expect.objectContaining({ studyCount: 1 }) });
    expect(committed[1]).toEqual({ activityEvent: "review_rating" });
    expect(mockActivityService.recordWithin).toHaveBeenCalledWith(
      FAKE_TX,
      "user123",
      expect.objectContaining({ type: "review_rating" }),
    );
  });

  it("passes one afterWrite hook that projects recognition and records in the same transaction", async () => {
    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "digital_recognition",
    });

    expect(mockReviewRepository.upsert).toHaveBeenCalledWith(
      "user123",
      "word",
      "w_00001",
      expect.anything(),
      "digital_recognition",
      expect.any(Function),
    );
    // The projection ran on the transaction client before the event write, same client.
    expect(FAKE_TX.wordCharacter.findMany).toHaveBeenCalled();
    expect(mockActivityService.recordWithin).toHaveBeenCalledWith(
      FAKE_TX,
      "user123",
      expect.objectContaining({ type: "review_rating" }),
    );
  });

  it("omits optional keys that are absent or null (strict schema safe)", async () => {
    await reviewService.recordRating("user123", {
      itemType: "radical",
      itemId: "rad_0001",
      rating: "easy",
      skillDimension: null,
    });

    const [, , event] = mockActivityService.recordWithin.mock.calls[0];
    expect(event).toEqual({
      type: "review_rating",
      payload: { itemType: "radical", itemId: "rad_0001", rating: "easy" },
    });
    expect(event.payload).not.toHaveProperty("skillDimension");
    expect(event.payload).not.toHaveProperty("source");
    expect(event.payload).not.toHaveProperty("responseMs");
  });

  it("does not swallow an activity write failure into a successful rating", async () => {
    mockActivityService.recordWithin.mockRejectedValue(new Error("activity down"));

    await expect(
      reviewService.recordRating("user123", {
        itemType: "word",
        itemId: "w_00001",
        rating: "good",
      }),
    ).rejects.toThrow("activity down");
    expect(mockActivityService.recordWithin).toHaveBeenCalledTimes(1);
  });

  it("emits a PII-free payload with no client timestamp anchor", async () => {
    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "grammar_usage",
      source: "recent",
      responseMs: 0,
    });

    const [, userId, event] = mockActivityService.recordWithin.mock.calls[0];
    expect(userId).toBe("user123");
    expect(findPiiKeys(event)).toEqual([]);
    expect(Object.keys(event.payload).sort()).toEqual([
      "itemId",
      "itemType",
      "rating",
      "responseMs",
      "skillDimension",
      "source",
    ]);
    expect(event.payload).not.toHaveProperty("createdAt");
    expect(event.payload).not.toHaveProperty("timestamp");
  });

  it("accepts source 'quiz_failure' and writes it to the SRS row + review_rating payload (Story 35-4)", async () => {
    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "again",
      source: "quiz_failure",
    });

    expect(mockReviewRepository.upsert).toHaveBeenCalledWith(
      "user123",
      "word",
      "w_00001",
      expect.objectContaining({
        source: "quiz_failure",
        studyCount: 1,
        correctCount: 0,
        intervalDays: 0,
      }),
      null,
      expect.any(Function),
    );
    const [, userId, event] = mockActivityService.recordWithin.mock.calls[0];
    expect(userId).toBe("user123");
    expect(event).toEqual({
      type: "review_rating",
      payload: {
        itemType: "word",
        itemId: "w_00001",
        rating: "again",
        source: "quiz_failure",
      },
    });
  });

  it("rejects an unknown source before touching the repository", async () => {
    await expect(
      reviewService.recordRating("user123", {
        itemType: "word",
        itemId: "w_00001",
        rating: "good",
        source: "manual",
      }),
    ).rejects.toThrow(/source must be one of/);

    expect(mockReviewRepository.findByUserAndItem).not.toHaveBeenCalled();
    expect(mockReviewRepository.upsert).not.toHaveBeenCalled();
    expect(mockActivityService.recordWithin).not.toHaveBeenCalled();
  });
});

describe("ReviewService - audio_spoken mastery accounting (Epic 35 / Story 35-2)", () => {
  let reviewService: ReviewService;
  let mockReviewRepository: any;
  let mockActivityService: any;
  const NOW = new Date("2026-12-01T12:00:00.000Z");

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);

    mockReviewRepository = {
      findByUserAndItem: vi.fn().mockResolvedValue(null),
      upsert: vi.fn().mockResolvedValue({}),
    };
    mockActivityService = { record: vi.fn() };

    reviewService = new ReviewService(mockReviewRepository, mockActivityService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function upsertData() {
    return mockReviewRepository.upsert.mock.calls[0][3];
  }

  function storedAudioSpokenRow(overrides: Record<string, unknown> = {}) {
    return {
      id: "srs-1",
      itemType: "word",
      itemId: "w_00001",
      skillDimension: "audio_spoken",
      studyCount: 4,
      correctCount: 4,
      lastReviewed: new Date("2026-11-29T09:00:00.000Z"),
      nextReview: new Date("2026-12-01T09:00:00.000Z"),
      intervalDays: 10,
      stabilityDays: 12,
      productionSuccessCount: 2,
      productionSessionCount: 2,
      lastProductionAt: new Date("2026-11-30T08:00:00.000Z"),
      ...overrides,
    };
  }

  it("good records a success, stability = new interval and one session on a new row", async () => {
    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "audio_spoken",
    });

    // good from a missing row (FSRS, default parameters): learning step, stability = w[2].
    expect(upsertData()).toEqual(
      expect.objectContaining({
        intervalDays: 0,
        stabilityDays: 2.3065,
        productionSuccessCount: 1,
        productionSessionCount: 1,
        lastProductionAt: NOW,
      }),
    );
  });

  it("easy takes stabilityDays from the FSRS schedule and starts a new UTC-day session", async () => {
    mockReviewRepository.findByUserAndItem.mockResolvedValue(storedAudioSpokenRow());

    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "easy",
      skillDimension: "audio_spoken",
    });

    // Legacy row (interval 10, no difficulty): stability 10 under interval-as-stability, then easy.
    expect(upsertData()).toEqual(
      expect.objectContaining({
        intervalDays: 21,
        stabilityDays: expect.closeTo(20.91025641, 5),
        productionSuccessCount: 3,
        productionSessionCount: 3,
        lastProductionAt: NOW,
      }),
    );
  });

  it("does not clamp stabilityDays to the previous value (FSRS owns stability)", async () => {
    mockReviewRepository.findByUserAndItem.mockResolvedValue(
      storedAudioSpokenRow({ stabilityDays: 45 }),
    );

    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "audio_spoken",
    });

    // Legacy row: stability = intervalDays 10, then FSRS Good. The stored 45 is not used.
    expect(upsertData()).toEqual(
      expect.objectContaining({
        intervalDays: 16,
        stabilityDays: expect.closeTo(15.82532778, 5),
        productionSuccessCount: 3,
      }),
    );
  });

  it("does not add a session when the previous production was on the same UTC day", async () => {
    mockReviewRepository.findByUserAndItem.mockResolvedValue(
      storedAudioSpokenRow({
        intervalDays: 3,
        stabilityDays: 3,
        productionSuccessCount: 1,
        productionSessionCount: 1,
        lastProductionAt: new Date("2026-12-01T00:05:00.000Z"),
      }),
    );

    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "audio_spoken",
    });

    expect(upsertData()).toEqual(
      expect.objectContaining({
        intervalDays: 9,
        stabilityDays: expect.closeTo(8.9649747, 5),
        productionSuccessCount: 2,
        productionSessionCount: 1,
        lastProductionAt: NOW,
      }),
    );
  });

  it("again lowers stabilityDays via FSRS (not reset to 0) and leaves the cumulative counters untouched", async () => {
    mockReviewRepository.findByUserAndItem.mockResolvedValue(
      storedAudioSpokenRow({
        stabilityDays: 45,
        productionSuccessCount: 5,
        productionSessionCount: 3,
      }),
    );

    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "again",
      skillDimension: "audio_spoken",
    });

    const data = upsertData();
    expect(data).toEqual(
      expect.objectContaining({
        intervalDays: 0,
        stabilityDays: expect.closeTo(1.23464828, 5),
        state: "Relearning",
        lapses: 1,
      }),
    );
    expect(data).not.toHaveProperty("productionSuccessCount");
    expect(data).not.toHaveProperty("productionSessionCount");
    expect(data).not.toHaveProperty("lastProductionAt");
  });

  it.each(["digital_recognition", "handwriting", "grammar_usage", null])(
    "leaves the mastery columns untouched for skillDimension %s",
    async (skillDimension) => {
      await reviewService.recordRating("user123", {
        itemType: "word",
        itemId: "w_00001",
        rating: "easy",
        skillDimension,
      });

      const data = upsertData();
      // FSRS columns are written on every row (Story 45-04); mastery counters are not.
      expect(data).toHaveProperty("stabilityDays", expect.any(Number));
      expect(data).toHaveProperty("lapses", 0);
      expect(data).not.toHaveProperty("productionSuccessCount");
      expect(data).not.toHaveProperty("productionSessionCount");
      expect(data).not.toHaveProperty("lastProductionAt");
      expect(mockReviewRepository.findByUserAndItem).toHaveBeenCalledWith(
        "user123",
        "word",
        "w_00001",
        skillDimension,
      );
    },
  );
});

describe("ReviewService - type unification and word queue (Epic 35 / Story 35-3)", () => {
  let reviewService: ReviewService;
  let mockReviewRepository: any;

  const TONE = {
    number: 1,
    mark: "ˉ",
    name: "First Tone",
    exampleSyllable: "mā",
    pitchDescription: "High level",
    exampleCharacter: "妈",
  };
  const RADICAL = { id: "rad_0001", glyph: "木", namePinyin: "mù", meaning: "tree" };
  const CHARACTER_RADICAL = {
    radicalId: "rad_0001",
    characterGlyph: "好",
    character: { glyph: "好", definition: "good" },
  };
  const PINYIN_COMBO = {
    id: "syl-ba1",
    initial: "b",
    final: "a",
    tone: 1,
    syllable: "bā",
    isStandard: true,
    characterMappings: [{ character: { glyph: "八" } }],
  };
  const WORD = { id: "w_00001", simplified: "爱", pinyin: "ai4", meaning: "to love" };

  beforeEach(() => {
    vi.clearAllMocks();

    mockReviewRepository = {
      findByUserAndTypes: vi.fn().mockResolvedValue([]),
      findWordReviewPool: vi.fn().mockResolvedValue([WORD]),
      countDue: vi.fn().mockResolvedValue(0),
    };

    reviewService = new ReviewService(mockReviewRepository, { record: vi.fn() } as never);

    vi.mocked(prisma.tone.findMany).mockResolvedValue([TONE] as never);
    vi.mocked(prisma.radical.findMany).mockResolvedValue([RADICAL] as never);
    vi.mocked(prisma.characterRadical.findMany).mockResolvedValue([CHARACTER_RADICAL] as never);
    vi.mocked(prisma.pinyinSyllable.findMany).mockResolvedValue([PINYIN_COMBO] as never);
  });

  describe("srsKey helper (dimension-aware)", () => {
    it("includes the skill dimension in the key", () => {
      expect(srsKey("word", "w_00001", "digital_recognition")).toBe(
        "word:w_00001:digital_recognition",
      );
      expect(srsKey("word", "w_00001", "audio_spoken")).toBe("word:w_00001:audio_spoken");
    });

    it("uses an empty segment for the legacy null dimension", () => {
      expect(srsKey("radical", "rad_0001", null)).toBe("radical:rad_0001:");
      expect(srsKey("radical", "rad_0001")).toBe("radical:rad_0001:");
    });
  });

  describe("type normalization at the API boundary", () => {
    it.each([
      ["pinyin", "pinyin-syllable"],
      ["pinyin-syllable", "pinyin-syllable"],
      ["tone", "tone-syllable"],
      ["tones", "tone-syllable"],
      ["tone-syllable", "tone-syllable"],
      ["radical", "radical"],
      ["radicals", "radical"],
      ["char", "character-radical"],
      ["char-radical", "character-radical"],
      ["character", "character-radical"],
      ["character-radical", "character-radical"],
      ["word", "word"],
    ])("resolves type %s to the canonical lane %s", async (requested, canonical) => {
      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: requested,
        limit: 50,
      });

      expect(items.length).toBeGreaterThan(0);
      expect(items.every((item) => item.itemType === canonical)).toBe(true);
    });

    it.each(["grammar", "unknown", "words", "pinyins"])(
      "matches nothing for unknown type %s",
      async (unknownType) => {
        const items = await reviewService.getReviewItems("user123", {
          source: "all",
          type: unknownType,
          limit: 50,
        });

        expect(items).toEqual([]);
        expect(mockReviewRepository.findByUserAndTypes).not.toHaveBeenCalled();
      },
    );

    it("includes all five lanes (including word) when no type filter is given", async () => {
      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "",
        limit: 50,
      });

      expect(new Set(items.map((item) => item.itemType))).toEqual(
        new Set(["pinyin-syllable", "tone-syllable", "radical", "character-radical", "word"]),
      );
    });

    it("prefetches SRS rows for the canonical SRS_ITEM_TYPES (including word)", async () => {
      await reviewService.getReviewItems("user123", { source: "all", type: "word", limit: 10 });

      expect(mockReviewRepository.findByUserAndTypes).toHaveBeenCalledWith(
        "user123",
        SRS_ITEM_TYPES,
      );
      expect(SRS_ITEM_TYPES).toEqual([
        "pinyin-syllable",
        "tone-syllable",
        "radical",
        "character-radical",
        "word",
      ]);
    });

    it("balances an unfiltered mixed session across lanes instead of letting words dominate (F5)", async () => {
      vi.mocked(prisma.tone.findMany).mockResolvedValue(
        Array.from({ length: 5 }, (_, index) => ({
          number: index + 1,
          mark: "ˉ",
          name: `Tone ${index + 1}`,
          exampleSyllable: "mā",
          pitchDescription: "pitch",
          exampleCharacter: "妈",
        })) as never,
      );
      vi.mocked(prisma.radical.findMany).mockResolvedValue(
        Array.from({ length: 5 }, (_, index) => ({
          id: `rad_${index + 1}`,
          glyph: "木",
          namePinyin: "mù",
          meaning: "tree",
        })) as never,
      );
      vi.mocked(prisma.characterRadical.findMany).mockResolvedValue(
        Array.from({ length: 5 }, (_, index) => ({
          radicalId: `rad_${index + 1}`,
          characterGlyph: `字${index + 1}`,
          character: { glyph: `字${index + 1}`, definition: "glyph" },
        })) as never,
      );
      vi.mocked(prisma.pinyinSyllable.findMany).mockResolvedValue(
        ["a", "e", "i", "o", "u"].map((final, index) => ({
          id: `syl_${index + 1}`,
          initial: "b",
          final,
          tone: 1,
          syllable: `b${final}1`,
          isStandard: true,
          characterMappings: [{ character: { glyph: "八" } }],
        })) as never,
      );
      mockReviewRepository.findWordReviewPool.mockResolvedValue(
        Array.from({ length: 30 }, (_, index) => ({
          id: `w_${index + 1}`,
          simplified: "词",
          pinyin: "ci2",
          meaning: "word",
        })),
      );

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "",
        limit: 10,
      });

      expect(items).toHaveLength(10);
      const counts = new Map<string, number>();
      for (const item of items) {
        counts.set(item.itemType, (counts.get(item.itemType) ?? 0) + 1);
      }
      // 10 seats across 5 lanes → 2 per lane; the 30-word pool can no longer
      // fill the whole session.
      for (const lane of SRS_ITEM_TYPES) {
        expect(counts.get(lane), `${lane} share`).toBe(2);
      }
    });
  });

  describe("getDueCount type normalization", () => {
    it.each([
      ["pinyin", "pinyin-syllable"],
      ["tones", "tone-syllable"],
      ["radicals", "radical"],
      ["char-radical", "character-radical"],
      ["character-radical", "character-radical"],
      ["word", "word"],
    ])("counts %s as the canonical type %s", async (requested, canonical) => {
      mockReviewRepository.countDue.mockResolvedValue(3);

      const count = await reviewService.getDueCount("user123", requested);

      expect(count).toBe(3);
      expect(mockReviewRepository.countDue).toHaveBeenCalledWith("user123", canonical);
    });

    it("counts all due rows for an empty type", async () => {
      mockReviewRepository.countDue.mockResolvedValue(4);

      expect(await reviewService.getDueCount("user123", "")).toBe(4);
      expect(mockReviewRepository.countDue).toHaveBeenCalledWith("user123", "");
    });

    it.each(["grammar", "unknown", "words"])(
      "returns 0 without querying for unknown type %s",
      async (unknownType) => {
        expect(await reviewService.getDueCount("user123", unknownType)).toBe(0);
        expect(mockReviewRepository.countDue).not.toHaveBeenCalled();
      },
    );
  });

  describe("buildWordItem + dimension-aware SRS key collision", () => {
    it("builds a word item with itemType word and default digital_recognition dimension", async () => {
      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "word",
        limit: 10,
      });

      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        id: "word-w_00001",
        itemType: "word",
        itemId: "w_00001",
        front: "爱",
        back: expect.stringContaining("ai4"),
        category: "words",
        character: "爱",
        meaning: "to love",
        pinyinPlain: "ai",
        correctTone: null,
        skillDimension: "digital_recognition",
        studyCount: 0,
        correctCount: 0,
        intervalDays: 1,
      });
      expect(items[0].back).toContain("to love");
      expect(items[0].nextReview).toBeTruthy();
    });

    it("strips tone digits from every syllable of a multi-syllable word", async () => {
      mockReviewRepository.findWordReviewPool.mockResolvedValue([
        { id: "w_00002", simplified: "爱好", pinyin: "ai4 hao4", meaning: "hobby" },
      ]);

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "word",
        limit: 10,
      });

      expect(items[0].pinyinPlain).toBe("ai hao");
    });

    it("applies the due filter to the word item", async () => {
      const future = new Date(Date.now() + 86400000);
      mockReviewRepository.findByUserAndTypes.mockResolvedValue([
        {
          id: "srs-word",
          itemType: "word",
          itemId: "w_00001",
          skillDimension: "digital_recognition",
          nextReview: future,
          lastReviewed: new Date(),
          studyCount: 3,
          correctCount: 2,
          intervalDays: 5,
        },
      ]);

      const due = await reviewService.getReviewItems("user123", {
        source: "due",
        type: "word",
        limit: 10,
      });
      expect(due).toEqual([]);

      const all = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "word",
        limit: 10,
      });
      expect(all).toHaveLength(1);
      expect(all[0].studyCount).toBe(3);
    });

    it("joins the digital_recognition row for the same word without colliding with other dimensions", async () => {
      const past = new Date(Date.now() - 86400000);
      mockReviewRepository.findByUserAndTypes.mockResolvedValue([
        {
          id: "srs-digital",
          itemType: "word",
          itemId: "w_00001",
          skillDimension: "digital_recognition",
          nextReview: past,
          lastReviewed: past,
          studyCount: 5,
          correctCount: 4,
          intervalDays: 3,
        },
        {
          id: "srs-audio",
          itemType: "word",
          itemId: "w_00001",
          skillDimension: "audio_spoken",
          nextReview: past,
          lastReviewed: past,
          studyCount: 9,
          correctCount: 8,
          intervalDays: 12,
        },
        {
          id: "srs-legacy-null",
          itemType: "word",
          itemId: "w_00001",
          skillDimension: null,
          nextReview: past,
          lastReviewed: past,
          studyCount: 7,
          correctCount: 6,
          intervalDays: 8,
        },
      ]);

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "word",
        limit: 10,
      });

      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        id: "srs-digital",
        itemType: "word",
        itemId: "w_00001",
        skillDimension: "digital_recognition",
        studyCount: 5,
        correctCount: 4,
        intervalDays: 3,
      });
    });

    it("treats a word with only a legacy null-dimension row as unstudied for recognition", async () => {
      const past = new Date(Date.now() - 86400000);
      mockReviewRepository.findByUserAndTypes.mockResolvedValue([
        {
          id: "srs-legacy-null",
          itemType: "word",
          itemId: "w_00001",
          skillDimension: null,
          nextReview: past,
          lastReviewed: past,
          studyCount: 7,
          correctCount: 6,
          intervalDays: 8,
        },
      ]);

      const items = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "word",
        limit: 10,
      });

      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        id: "word-w_00001",
        skillDimension: "digital_recognition",
        studyCount: 0,
        correctCount: 0,
        intervalDays: 1,
      });
    });
  });

  describe("skillDimension read → rate → read round-trip (Epic 35 / Story 35-3, F2)", () => {
    let reviewService: ReviewService;
    let mockReviewRepository: any;
    let store: Map<string, any>;
    const WORD = { id: "w_00001", simplified: "爱", pinyin: "ai4", meaning: "to love" };

    beforeEach(() => {
      vi.clearAllMocks();
      store = new Map();

      mockReviewRepository = {
        findByUserAndTypes: vi.fn(async (_userId: string, types: readonly string[]) =>
          [...store.values()].filter((row) => types.includes(row.itemType)),
        ),
        findWordReviewPool: vi.fn().mockResolvedValue([WORD]),
        findByUserAndItem: vi.fn(
          async (
            _userId: string,
            itemType: string,
            itemId: string,
            skillDimension: string | null = null,
          ) => store.get(srsKey(itemType, itemId, skillDimension)) ?? null,
        ),
        upsert: vi.fn(
          async (
            _userId: string,
            itemType: string,
            itemId: string,
            data: Record<string, unknown>,
            skillDimension: string | null = null,
          ) => {
            const key = srsKey(itemType, itemId, skillDimension);
            const row = {
              id: `srs-${itemType}-${itemId}-${skillDimension ?? "legacy"}`,
              itemType,
              itemId,
              skillDimension,
              ...(store.get(key) ?? {}),
              ...data,
            };
            store.set(key, row);
            return row;
          },
        ),
        countDue: vi.fn().mockResolvedValue(0),
      };

      reviewService = new ReviewService(mockReviewRepository, { record: vi.fn() } as never);

      vi.mocked(prisma.tone.findMany).mockResolvedValue([] as never);
      vi.mocked(prisma.radical.findMany).mockResolvedValue([] as never);
      vi.mocked(prisma.characterRadical.findMany).mockResolvedValue([] as never);
      vi.mocked(prisma.pinyinSyllable.findMany).mockResolvedValue([] as never);
    });

    it("rates a word on digital_recognition so the next read joins the same row", async () => {
      const before = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "word",
        limit: 10,
      });
      expect(before[0]).toMatchObject({
        itemType: "word",
        itemId: "w_00001",
        skillDimension: "digital_recognition",
        studyCount: 0,
        correctCount: 0,
      });

      await reviewService.recordRating("user123", {
        itemType: "word",
        itemId: "w_00001",
        rating: "good",
        skillDimension: "digital_recognition",
      });

      const after = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "word",
        limit: 10,
      });
      expect(after).toHaveLength(1);
      expect(after[0]).toMatchObject({
        itemType: "word",
        itemId: "w_00001",
        skillDimension: "digital_recognition",
        studyCount: 1,
        correctCount: 1,
        // intervalDays is the FSRS scheduled_days (Epic 45 decision, 2026-12-21): 0 on a learning
        // step, and the read path keeps it (`?? 1` only covers a missing row).
        intervalDays: 0,
      });
      expect(store.has(srsKey("word", "w_00001", null))).toBe(false);
    });

    it("writes an audio_spoken row with mastery evidence without touching the recognition row", async () => {
      await reviewService.recordRating("user123", {
        itemType: "word",
        itemId: "w_00001",
        rating: "good",
        skillDimension: "digital_recognition",
      });

      await reviewService.recordRating("user123", {
        itemType: "word",
        itemId: "w_00001",
        rating: "good",
        skillDimension: "audio_spoken",
      });

      const audio = store.get(srsKey("word", "w_00001", "audio_spoken"));
      expect(audio).toMatchObject({
        skillDimension: "audio_spoken",
        studyCount: 1,
        correctCount: 1,
        intervalDays: 0,
        stabilityDays: 2.3065,
        productionSuccessCount: 1,
        productionSessionCount: 1,
      });
      expect(audio.lastProductionAt).toBeInstanceOf(Date);

      // The word review queue keeps reading the digital_recognition row.
      const after = await reviewService.getReviewItems("user123", {
        source: "all",
        type: "word",
        limit: 10,
      });
      expect(after[0]).toMatchObject({
        skillDimension: "digital_recognition",
        studyCount: 1,
      });
    });
  });
});
