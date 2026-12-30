/**
 * @file apps/backend/src/modules/readers/services/__tests__/ReadersService.saveWord.test.ts
 * @description Unit tests for `ReadersService.saveWord` (Epic 39 / Story 39-3, save
 * path). The dimension is derived from the caller's track and never from the request.
 * A save only queues the word: an already-mastered `audio_spoken` word keeps its
 * stability and production counters, so the next passage read returns the same pill set.
 *
 * The SRS store is an in-memory fake whose `enqueueWordItem` follows the repository
 * contract (create when absent, no-op when present). `ReviewRepository.test` pins the
 * Prisma call shape of that contract.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("../../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  })),
}));

import { ReadersService } from "../ReadersService.js";
import { ValidationError, WordNotFoundError } from "../../types/readers-errors.js";
import type { PassageRecord } from "../../types/readers.js";

interface SrsRow {
  userId: string;
  itemType: string;
  itemId: string;
  skillDimension: string;
  studyCount: number;
  nextReview: Date;
  intervalDays: number;
  source: string;
  stabilityDays: number;
  productionSuccessCount: number;
  productionSessionCount: number;
  lastProductionAt: Date | null;
}

const passage: PassageRecord = {
  id: "passage-1",
  hskLevel: 2,
  passageIndex: 0,
  title: "Test",
  content: { sentences: [{ index: 0, text: "学生。" }] },
  wordCount: 2,
  knownWordRatio: 1,
  targetHskLevel: 2,
  generatedById: null,
  generatedAt: new Date("2026-07-01"),
  accessCount: 0,
  lastAccessedAt: null,
  createdAt: new Date("2026-07-01"),
  updatedAt: new Date("2026-07-01"),
};

/** A two-word sentence: `w_mastered` (mastered on audio_spoken) and `w_plain` (not). */
const enrichedFixture = () => [
  {
    index: 0,
    text: "学生。",
    pinyin: "xué shēng。",
    words: [
      { glyph: "学", wordId: "w_plain", hskLevel: 1, pinyin: "xué", isKnown: false },
      { glyph: "生", wordId: "w_mastered", hskLevel: 1, pinyin: "shēng", isKnown: false },
    ],
  },
];

describe("ReadersService.saveWord (Epic 39 / Story 39-3 save path)", () => {
  let service: ReadersService;
  let store: Map<string, SrsRow>;
  let mockRepository: any;
  let mockLearnerTrack: any;
  let mockReviewRepository: any;
  let mockSegmenterService: any;
  let mockCacheService: any;

  const keyFor = (userId: string, itemId: string, dimension: string) =>
    `${userId}|word|${itemId}|${dimension}`;

  const seed = (row: Partial<SrsRow> & Pick<SrsRow, "itemId" | "skillDimension">) => {
    store.set(keyFor("user-1", row.itemId, row.skillDimension), {
      userId: "user-1",
      itemType: "word",
      studyCount: 4,
      nextReview: new Date("2026-01-01"),
      intervalDays: 21,
      source: "viewed",
      stabilityDays: 0,
      productionSuccessCount: 0,
      productionSessionCount: 0,
      lastProductionAt: null,
      ...row,
    });
  };

  beforeEach(() => {
    store = new Map();

    mockReviewRepository = {
      // Repository contract: create when absent (due now, no history); no-op when present.
      enqueueWordItem: vi.fn(async (userId: string, wordId: string, dimension: string) => {
        const k = keyFor(userId, wordId, dimension);
        if (store.has(k)) return;
        store.set(k, {
          userId,
          itemType: "word",
          itemId: wordId,
          skillDimension: dimension,
          studyCount: 0,
          nextReview: new Date(),
          intervalDays: 1,
          source: "viewed",
          stabilityDays: 0,
          productionSuccessCount: 0,
          productionSessionCount: 0,
          lastProductionAt: null,
        });
      }),
    };

    mockRepository = {
      findWordById: vi.fn(async (wordId: string) =>
        wordId === "w_unknown" ? null : { id: wordId },
      ),
      findPassageById: vi.fn(async () => passage),
      incrementAccessCount: vi.fn(async () => undefined),
      findAudioSpokenWordEvidence: vi.fn(async (userId: string) =>
        [...store.values()]
          .filter(
            (row) =>
              row.userId === userId &&
              row.itemType === "word" &&
              row.skillDimension === "audio_spoken",
          )
          .map((row) => ({
            itemId: row.itemId,
            skillDimension: row.skillDimension,
            stabilityDays: row.stabilityDays,
            productionSuccessCount: row.productionSuccessCount,
            productionSessionCount: row.productionSessionCount,
          })),
      ),
      findFoundationalAnchorWordIds: vi.fn(async () => []),
    };

    mockLearnerTrack = { getTrack: vi.fn(async () => null) };

    mockSegmenterService = {
      init: vi.fn(async () => {}),
      segment: vi.fn(() => []),
      getHskProfile: vi.fn(async () => ({
        distribution: {},
        unknownRatio: 0,
        knownWordRatio: 1,
        totalWords: 0,
      })),
      enrichSentences: vi.fn(() => enrichedFixture()),
      getWordHskLevel: vi.fn(() => 1),
    };
    mockCacheService = { get: vi.fn(async () => null), set: vi.fn(async () => undefined) };

    service = new ReadersService(
      mockRepository,
      {} as any,
      mockSegmenterService,
      mockCacheService,
      {} as any,
      {} as any,
      mockLearnerTrack,
      { isPivotReached: vi.fn(async () => false) },
      mockReviewRepository,
    );
  });

  it.each([
    ["standard_hsk", "digital_recognition"],
    ["fast_casual", "audio_spoken"],
  ])("track %s queues the word on %s", async (track, dimension) => {
    mockLearnerTrack.getTrack.mockResolvedValue(track);

    const result = await service.saveWord("user-1", "w_00001");

    expect(mockLearnerTrack.getTrack).toHaveBeenCalledWith("user-1");
    expect(mockReviewRepository.enqueueWordItem).toHaveBeenCalledWith(
      "user-1",
      "w_00001",
      dimension,
    );
    expect(result).toEqual({ wordId: "w_00001", saveDimension: dimension });
  });

  it("rejects a learner with no track chosen and queues nothing", async () => {
    mockLearnerTrack.getTrack.mockResolvedValue(null);

    await expect(service.saveWord("user-1", "w_00001")).rejects.toBeInstanceOf(ValidationError);
    expect(mockReviewRepository.enqueueWordItem).not.toHaveBeenCalled();
  });

  it("an unknown wordId throws WordNotFoundError before the track is read", async () => {
    await expect(service.saveWord("user-1", "w_unknown")).rejects.toBeInstanceOf(WordNotFoundError);
    expect(mockLearnerTrack.getTrack).not.toHaveBeenCalled();
    expect(mockReviewRepository.enqueueWordItem).not.toHaveBeenCalled();
  });

  it("saving an already-mastered audio_spoken word leaves its mastery columns and the next pill set unchanged", async () => {
    mockLearnerTrack.getTrack.mockResolvedValue("fast_casual");
    seed({
      itemId: "w_mastered",
      skillDimension: "audio_spoken",
      stabilityDays: 21,
      productionSuccessCount: 3,
      productionSessionCount: 2,
      lastProductionAt: new Date("2026-12-01T10:00:00.000Z"),
    });
    const before = await service.getPassage("passage-1", "user-1");
    const rowBefore = structuredClone(store.get(keyFor("user-1", "w_mastered", "audio_spoken")));

    const result = await service.saveWord("user-1", "w_mastered");

    expect(result).toEqual({ wordId: "w_mastered", saveDimension: "audio_spoken" });
    const rowAfter = store.get(keyFor("user-1", "w_mastered", "audio_spoken"));
    expect(rowAfter).toEqual(rowBefore);
    expect(rowAfter).toMatchObject({
      stabilityDays: 21,
      productionSuccessCount: 3,
      productionSessionCount: 2,
    });

    const after = await service.getPassage("passage-1", "user-1");
    const pillIds = (view: typeof before) =>
      view.enrichedSentences
        .flatMap((sentence) => sentence.words)
        .filter((word) => word.pillEligible)
        .map((word) => word.wordId);
    expect(pillIds(before)).toEqual(["w_mastered"]);
    expect(pillIds(after)).toEqual(pillIds(before));
  });

  it("a first save creates a due row with no study, production or stability history", async () => {
    mockLearnerTrack.getTrack.mockResolvedValue("fast_casual");

    await service.saveWord("user-1", "w_fresh");

    const row = store.get(keyFor("user-1", "w_fresh", "audio_spoken"));
    expect(row).toMatchObject({
      studyCount: 0,
      stabilityDays: 0,
      productionSuccessCount: 0,
      productionSessionCount: 0,
      lastProductionAt: null,
    });
    expect(row?.nextReview.getTime()).toBeLessThanOrEqual(Date.now());
  });
});
