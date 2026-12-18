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

import { prisma } from "../../../../shared/infrastructure/database/client.js";
import { findPiiKeys } from "../../../activity/index.js";
import { ReviewService } from "../ReviewService.js";

describe("ReviewService - buildRadicalItem", () => {
  let reviewService: ReviewService;
  let mockReviewRepository: any;
  let mockActivityService: any;

  beforeEach(() => {
    vi.clearAllMocks();

    mockReviewRepository = {
      findByUserAndTypes: vi.fn(),
    };
    mockActivityService = { record: vi.fn() };

    reviewService = new ReviewService(mockReviewRepository, mockActivityService);

    // Default: no SRS items exist
    mockReviewRepository.findByUserAndTypes.mockResolvedValue([]);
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
      undefined,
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
      undefined,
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
      undefined,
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
      undefined,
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

  it("records review_rating only after the upsert promise resolves", async () => {
    let resolveUpsert!: (value: unknown) => void;
    mockReviewRepository.upsert.mockReturnValue(
      new Promise((resolve) => {
        resolveUpsert = resolve;
      }),
    );

    const pending = reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "audio_spoken",
      source: "due",
      responseMs: 420,
    });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mockReviewRepository.upsert).toHaveBeenCalledTimes(1);
    expect(mockActivityService.record).not.toHaveBeenCalled();

    resolveUpsert({});
    const result = await pending;

    expect(result.intervalDays).toBe(2);
    expect(mockActivityService.record).toHaveBeenCalledTimes(1);
    expect(mockActivityService.record).toHaveBeenCalledWith("user123", {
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

  it("does not call record from inside the repository transaction/afterWrite", async () => {
    const sequence: string[] = [];
    mockReviewRepository.upsert.mockImplementation(async (...args: unknown[]) => {
      sequence.push("upsert:start");
      const afterWrite = args[5] as ((tx: unknown) => Promise<void>) | undefined;
      if (afterWrite) {
        await afterWrite({
          wordCharacter: { findMany: vi.fn().mockResolvedValue([]) },
        });
      }
      sequence.push("upsert:end");
      return {};
    });
    mockActivityService.record.mockImplementation(() => {
      sequence.push("record");
    });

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
    expect(sequence).toEqual(["upsert:start", "upsert:end", "record"]);
  });

  it("omits optional keys that are absent or null (strict schema safe)", async () => {
    await reviewService.recordRating("user123", {
      itemType: "radical",
      itemId: "rad_0001",
      rating: "easy",
      skillDimension: null,
    });

    const [, event] = mockActivityService.record.mock.calls[0];
    expect(event).toEqual({
      type: "review_rating",
      payload: { itemType: "radical", itemId: "rad_0001", rating: "easy" },
    });
    expect(event.payload).not.toHaveProperty("skillDimension");
    expect(event.payload).not.toHaveProperty("source");
    expect(event.payload).not.toHaveProperty("responseMs");
  });

  it("still returns the rating result when the activity service throws", async () => {
    mockActivityService.record.mockImplementation(() => {
      throw new Error("activity down");
    });

    const result = await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
    });

    expect(result).toEqual({
      nextReview: expect.any(Date),
      intervalDays: 2,
      studyCount: 1,
    });
    expect(mockActivityService.record).toHaveBeenCalledTimes(1);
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

    const [userId, event] = mockActivityService.record.mock.calls[0];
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

    // good from a missing row: interval 1 * 2 = 2 days.
    expect(upsertData()).toEqual(
      expect.objectContaining({
        intervalDays: 2,
        stabilityDays: 2,
        productionSuccessCount: 1,
        productionSessionCount: 1,
        lastProductionAt: NOW,
      }),
    );
  });

  it("easy raises stabilityDays to max(previous, new interval) and starts a new UTC-day session", async () => {
    mockReviewRepository.findByUserAndItem.mockResolvedValue(storedAudioSpokenRow());

    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "easy",
      skillDimension: "audio_spoken",
    });

    // easy: interval 10 * 3 = 30 → stabilityDays max(12, 30) = 30.
    expect(upsertData()).toEqual(
      expect.objectContaining({
        intervalDays: 30,
        stabilityDays: 30,
        productionSuccessCount: 3,
        productionSessionCount: 3,
        lastProductionAt: NOW,
      }),
    );
  });

  it("keeps stabilityDays monotonic when the new interval is shorter", async () => {
    mockReviewRepository.findByUserAndItem.mockResolvedValue(
      storedAudioSpokenRow({ stabilityDays: 45 }),
    );

    await reviewService.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "good",
      skillDimension: "audio_spoken",
    });

    expect(upsertData()).toEqual(
      expect.objectContaining({
        intervalDays: 20,
        stabilityDays: 45,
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
        intervalDays: 6,
        stabilityDays: 6,
        productionSuccessCount: 2,
        productionSessionCount: 1,
        lastProductionAt: NOW,
      }),
    );
  });

  it("again resets stabilityDays to 0 and leaves the cumulative counters untouched", async () => {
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
        intervalDays: 1,
        stabilityDays: 0,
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
      expect(data).not.toHaveProperty("stabilityDays");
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
