/**
 * @file modules/readers/services/__tests__/ReadersService.test.ts
 * @description Unit tests for ReadersService — getRawPassage and getPassageAudio
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { HttpException } from "@nestjs/common";

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  })),
}));

import { ReadersService } from "../ReadersService.js";
import {
  PassageNotFoundError,
  RateLimitExceededError,
  WordNotFoundError,
} from "../../types/readers-errors.js";
import type { PassageRecord, PassageViewSentence, PassageViewWord } from "../../types/readers.js";
import type { PassageAudioResponse } from "../../types/readers-audio.js";

describe("ReadersService", () => {
  let service: ReadersService;
  let mockRepository: any;
  let mockPassageGenService: any;
  let mockSegmenterService: any;
  let mockCacheService: any;
  let mockReadersAudioService: any;
  let mockAiQuota: any;
  let mockLearnerTrack: any;
  let mockPivotSignal: any;
  let mockReviewRepository: any;

  const mockPassage: PassageRecord = {
    id: "passage-1",
    hskLevel: 2,
    passageIndex: 0,
    title: "Test Topic",
    content: { sentences: [{ index: 0, text: "你好。" }] },
    wordCount: 1,
    knownWordRatio: 1.0,
    targetHskLevel: 2,
    generatedById: null,
    generatedAt: new Date("2026-07-01"),
    accessCount: 0,
    lastAccessedAt: null,
    createdAt: new Date("2026-07-01"),
    updatedAt: new Date("2026-07-01"),
  };

  beforeEach(() => {
    mockRepository = {
      findPassageById: vi.fn(),
      findPassages: vi.fn(),
      countUserGenerated: vi.fn(),
      createPassage: vi.fn(),
      incrementAccessCount: vi.fn(),
      getUserCharacterCoverage: vi.fn(),
      getMaxPassageIndex: vi.fn(),
      countKnownCharacters: vi.fn(),
      findWordCharacters: vi.fn(),
      findKnownCharacterIds: vi.fn(),
      findAudioSpokenWordEvidence: vi.fn(async () => []),
      findFoundationalAnchorWordIds: vi.fn(async () => []),
      findWordByGlyph: vi.fn(async () => null),
      findStudiedWordRows: vi.fn(async () => []),
      findCompletedPassageIds: vi.fn(async () => []),
    };

    mockLearnerTrack = { getTrack: vi.fn(async () => null) };
    mockPivotSignal = { isPivotReached: vi.fn(async () => false) };
    mockReviewRepository = { enqueueWordItem: vi.fn(async () => undefined) };

    mockPassageGenService = {
      generatePassage: vi.fn(),
    };

    mockSegmenterService = {
      init: vi.fn(async () => {}),
      segment: vi.fn(),
      getHskProfile: vi.fn(),
      enrichSentences: vi.fn(),
      getWordHskLevel: vi.fn(),
    };

    mockCacheService = {
      get: vi.fn(),
      set: vi.fn(),
    };

    mockReadersAudioService = {
      getPassageAudio: vi.fn(),
    };

    mockAiQuota = {
      consume: vi.fn(async () => ({
        allowed: true,
        reason: "ok",
        feature: "passage",
        limit: null,
        remaining: 50_000,
        resetAt: "2026-12-19T00:00:00.000Z",
      })),
      state: vi.fn(),
    };

    service = new ReadersService(
      mockRepository,
      mockPassageGenService,
      mockSegmenterService,
      mockCacheService,
      mockReadersAudioService,
      mockAiQuota,
      mockLearnerTrack,
      mockPivotSignal,
      mockReviewRepository,
    );
  });

  describe("generatePassage", () => {
    beforeEach(() => {
      mockRepository.countUserGenerated.mockResolvedValue(0);
      mockRepository.getUserCharacterCoverage.mockResolvedValue([]);
      mockRepository.getMaxPassageIndex.mockResolvedValue(0);
      mockRepository.createPassage.mockResolvedValue(mockPassage);
      mockRepository.countKnownCharacters.mockResolvedValue(0);
      mockPassageGenService.generatePassage.mockResolvedValue({
        sentences: [{ index: 0, text: "你好。" }],
      });
      mockSegmenterService.segment.mockReturnValue([
        { text: "你好", wordId: "w1", start: 0, end: 2 },
      ]);
      mockSegmenterService.getHskProfile.mockResolvedValue({
        distribution: { 1: 1 },
        unknownRatio: 0,
        knownWordRatio: 1,
        totalWords: 1,
      });
      mockSegmenterService.getWordHskLevel.mockReturnValue(1);
      mockSegmenterService.enrichSentences.mockReturnValue([]);
    });

    it("consumes the shared passage quota (no local daily count) and generates through the gateway service", async () => {
      const result = await service.generatePassage("我的爱好", "user-1");

      expect(mockAiQuota.consume).toHaveBeenCalledWith({
        feature: "passage",
        userId: "user-1",
      });
      expect(mockRepository.countUserGenerated).toHaveBeenCalledWith("user-1");
      expect(mockPassageGenService.generatePassage).toHaveBeenCalledWith({
        topic: "我的爱好",
        hskLevel: 1,
        userId: "user-1",
      });
      expect(result.passage).toEqual(mockPassage);
    });

    it("throws 429 QUOTA_EXHAUSTED when the shared quota denies (no generation)", async () => {
      mockAiQuota.consume.mockResolvedValue({
        allowed: false,
        reason: "user_budget_exhausted",
        feature: "passage",
        limit: 100_000,
        remaining: 0,
        resetAt: "2026-12-19T00:00:00.000Z",
        retryAfterSeconds: 3600,
      });

      const error = await service.generatePassage("我的爱好", "user-1").catch((e: unknown) => e);

      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: "QUOTA_EXHAUSTED",
        reason: "user_budget_exhausted",
      });
      expect(mockPassageGenService.generatePassage).not.toHaveBeenCalled();
    });

    it("keeps the 5-passage storage cap (429 RATE_LIMIT) before quota consume", async () => {
      mockRepository.countUserGenerated.mockResolvedValue(5);

      await expect(service.generatePassage("我的爱好", "user-1")).rejects.toBeInstanceOf(
        RateLimitExceededError,
      );
      expect(mockAiQuota.consume).not.toHaveBeenCalled();
      expect(mockPassageGenService.generatePassage).not.toHaveBeenCalled();
    });
  });

  describe("lookupWord (Epic 39 / Story 39-3)", () => {
    const wordRow = { id: "w_00001", simplified: "你好", pinyin: "ni3 hao3", meaning: "hello; hi" };

    beforeEach(() => {
      mockRepository.findWordByGlyph.mockResolvedValue(wordRow);
    });

    it("guest: saveDimension is null, pinyin is tone-marked, and the track is never read", async () => {
      const result = await service.lookupWord("你好");

      expect(result).toEqual({
        glyph: "你好",
        wordId: "w_00001",
        pinyin: "nǐ hǎo",
        toneNumbers: [3, 3],
        gloss: "hello; hi",
        saveDimension: null,
      });
      expect(mockRepository.findWordByGlyph).toHaveBeenCalledWith("你好");
      expect(mockLearnerTrack.getTrack).not.toHaveBeenCalled();
    });

    it.each([
      ["standard_hsk", "digital_recognition"],
      ["fast_casual", "audio_spoken"],
      [null, null],
    ])("signed-in track %s gives saveDimension %s", async (track, saveDimension) => {
      mockLearnerTrack.getTrack.mockResolvedValue(track);

      const result = await service.lookupWord("你好", "user-1");

      expect(mockLearnerTrack.getTrack).toHaveBeenCalledWith("user-1");
      expect(result.saveDimension).toBe(saveDimension);
    });

    it("keeps null pinyin and null gloss as null, with no tone numbers", async () => {
      mockRepository.findWordByGlyph.mockResolvedValue({
        id: "w_00002",
        simplified: "吗",
        pinyin: null,
        meaning: null,
      });

      const result = await service.lookupWord("吗", "user-1");

      expect(result).toMatchObject({
        glyph: "吗",
        wordId: "w_00002",
        pinyin: null,
        toneNumbers: [],
      });
      expect(result.gloss).toBeNull();
    });

    it("unknown glyph throws WordNotFoundError and never reads the track", async () => {
      mockRepository.findWordByGlyph.mockResolvedValue(null);

      await expect(service.lookupWord("龘", "user-1")).rejects.toBeInstanceOf(WordNotFoundError);
      expect(mockLearnerTrack.getTrack).not.toHaveBeenCalled();
    });
  });

  describe("getPassage render mode (Epic 39 / Story 39-2)", () => {
    const audioRow = (itemId: string, overrides: Record<string, unknown> = {}) => ({
      itemId,
      skillDimension: "audio_spoken",
      stabilityDays: 21,
      productionSuccessCount: 3,
      productionSessionCount: 2,
      ...overrides,
    });

    // "w_anchor" is a foundational anchor and sits after "w_mastered" in reading order,
    // so the ordering test proves the anchor moves first. "w_plain" is never mastered.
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
      {
        index: 1,
        text: "我。",
        pinyin: "wǒ。",
        words: [{ glyph: "我", wordId: "w_anchor", hskLevel: 1, pinyin: "wǒ", isKnown: false }],
      },
    ];

    const allWords = (sentences: PassageViewSentence[]): PassageViewWord[] =>
      sentences.flatMap((sentence) => sentence.words);

    const pillEligibleIds = (sentences: PassageViewSentence[]): Array<string | null> =>
      allWords(sentences)
        .filter((word) => word.pillEligible === true)
        .map((word) => word.wordId);

    function collectKeys(value: unknown, out: string[] = []): string[] {
      if (Array.isArray(value)) {
        value.forEach((item) => collectKeys(item, out));
      } else if (value !== null && typeof value === "object") {
        for (const [key, child] of Object.entries(value)) {
          out.push(key);
          collectKeys(child, out);
        }
      }
      return out;
    }

    beforeEach(() => {
      mockRepository.incrementAccessCount.mockResolvedValue(undefined);
      mockRepository.findPassageById.mockResolvedValue(mockPassage);
      mockRepository.countKnownCharacters.mockResolvedValue(0);
      mockRepository.getUserCharacterCoverage.mockResolvedValue([]);
      mockRepository.findAudioSpokenWordEvidence.mockResolvedValue([
        audioRow("w_mastered"),
        audioRow("w_anchor"),
        // 20 days of stability misses the locked predicate (>= 21): not a pill.
        audioRow("w_plain", { stabilityDays: 20 }),
      ]);
      mockRepository.findFoundationalAnchorWordIds.mockResolvedValue(["w_anchor"]);
      mockCacheService.get.mockResolvedValue(null);
      mockSegmenterService.segment.mockReturnValue([]);
      mockSegmenterService.getHskProfile.mockResolvedValue({
        distribution: {},
        unknownRatio: 0,
        knownWordRatio: 1,
        totalWords: 0,
      });
      mockSegmenterService.enrichSentences.mockReturnValue(enrichedFixture());
      mockSegmenterService.getWordHskLevel.mockReturnValue(1);
    });

    it("carries each sentence's translation from enrichment into the view (Epic 54 / Story 54-1)", async () => {
      mockSegmenterService.enrichSentences.mockReturnValue([
        { ...enrichedFixture()[0], translation: "I am a student." },
        { ...enrichedFixture()[1], translation: null },
      ]);

      const result = await service.getPassage("passage-1");

      expect(result.enrichedSentences[0].translation).toBe("I am a student.");
      expect(result.enrichedSentences[1].translation).toBeNull();
    });

    it("guest: pinyin_assisted, no pills, sentence pinyin kept, no track or evidence lookup", async () => {
      const result = await service.getPassage("passage-1");

      expect(result.mode).toBe("pinyin_assisted");
      expect(allWords(result.enrichedSentences).every((w) => w.pillEligible === false)).toBe(true);
      expect(result.enrichedSentences[0].pinyin).toBe("xué shēng。");
      expect(mockLearnerTrack.getTrack).not.toHaveBeenCalled();
      expect(mockRepository.findAudioSpokenWordEvidence).not.toHaveBeenCalled();
    });

    it("signed-in learner with no track chosen (null): pinyin_assisted with sentence pinyin", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue(null);

      const result = await service.getPassage("passage-1", "user-1");

      expect(mockLearnerTrack.getTrack).toHaveBeenCalledWith("user-1");
      expect(result.mode).toBe("pinyin_assisted");
      expect(result.enrichedSentences[0].pinyin).toBe("xué shēng。");
      expect(pillEligibleIds(result.enrichedSentences)).toEqual([]);
    });

    it("fast_casual without audio_spoken mastery: pinyin_assisted, no pills", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue("fast_casual");
      mockRepository.findAudioSpokenWordEvidence.mockResolvedValue([
        audioRow("w_plain", { stabilityDays: 20 }),
      ]);

      const result = await service.getPassage("passage-1", "user-1");

      expect(result.mode).toBe("pinyin_assisted");
      expect(result.enrichedSentences[0].pinyin).toBe("xué shēng。");
      expect(pillEligibleIds(result.enrichedSentences)).toEqual([]);
    });

    it("fast_casual with audio_spoken mastery: rolling_preview, pills only on mastered words", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue("fast_casual");

      const result = await service.getPassage("passage-1", "user-1");

      expect(result.mode).toBe("rolling_preview");
      expect(result.enrichedSentences[0].pinyin).toBe("xué shēng。");
      expect(pillEligibleIds(result.enrichedSentences).sort()).toEqual(["w_anchor", "w_mastered"]);
      const plain = allWords(result.enrichedSentences).find((w) => w.wordId === "w_plain");
      expect(plain).toMatchObject({ pillEligible: false, pillRank: null });
    });

    it("standard_hsk: clean_hanzi, sentence pinyin kept in every mode, no pills despite mastery", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue("standard_hsk");

      const result = await service.getPassage("passage-1", "user-1");

      expect(result.mode).toBe("clean_hanzi");
      for (const sentence of result.enrichedSentences) {
        expect(typeof sentence.pinyin).toBe("string");
      }
      expect(pillEligibleIds(result.enrichedSentences)).toEqual([]);
    });

    it("loads the word index before reading cached segments", async () => {
      await service.getPassage("passage-1");

      expect(mockSegmenterService.init.mock.invocationCallOrder[0]).toBeLessThan(
        mockSegmenterService.enrichSentences.mock.invocationCallOrder[0],
      );
    });

    it("clean_hanzi: word and sentence pinyin kept, no pills, and no ruby or rt key anywhere in the payload", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue("standard_hsk");

      const result = await service.getPassage("passage-1", "user-1");

      expect(result.mode).toBe("clean_hanzi");
      for (const word of allWords(result.enrichedSentences)) {
        expect(typeof word.pinyin).toBe("string");
      }
      expect(result.enrichedSentences.every((s) => typeof s.pinyin === "string")).toBe(true);
      const keys = collectKeys(result);
      expect(keys).not.toContain("ruby");
      expect(keys).not.toContain("rt");
    });

    it("pinyin_assisted and rolling_preview keep word-level pinyin for the transcript", async () => {
      const guest = await service.getPassage("passage-1");
      expect(allWords(guest.enrichedSentences).map((w) => w.pinyin)).toEqual([
        "xué",
        "shēng",
        "wǒ",
      ]);

      mockLearnerTrack.getTrack.mockResolvedValue("fast_casual");
      const rolling = await service.getPassage("passage-1", "user-1");

      expect(rolling.mode).toBe("rolling_preview");
      expect(allWords(rolling.enrichedSentences).map((w) => w.pinyin)).toEqual([
        "xué",
        "shēng",
        "wǒ",
      ]);
    });

    it("pivot reached (fixture path) forces clean_hanzi even on fast_casual", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue("fast_casual");
      mockPivotSignal.isPivotReached.mockResolvedValue(true);

      const result = await service.getPassage("passage-1", "user-1");

      expect(mockPivotSignal.isPivotReached).toHaveBeenCalledWith("user-1");
      expect(result.mode).toBe("clean_hanzi");
      for (const word of allWords(result.enrichedSentences)) {
        expect(typeof word.pinyin).toBe("string");
      }
      expect(pillEligibleIds(result.enrichedSentences)).toEqual([]);
    });

    it("orders foundational anchors first among pill tokens (ordering only, no cap)", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue("fast_casual");

      const result = await service.getPassage("passage-1", "user-1");

      const words = allWords(result.enrichedSentences);
      // Reading order is w_mastered then w_anchor; the anchor ranks first.
      expect(words.find((w) => w.wordId === "w_anchor")).toMatchObject({ pillRank: 0 });
      expect(words.find((w) => w.wordId === "w_mastered")).toMatchObject({ pillRank: 1 });
      // Ordering does not drop or reorder the text itself.
      expect(result.enrichedSentences.map((s) => s.words.map((w) => w.glyph))).toEqual([
        ["学", "生"],
        ["我"],
      ]);
      expect(mockRepository.findFoundationalAnchorWordIds).toHaveBeenCalledWith(
        expect.arrayContaining(["w_anchor", "w_mastered"]),
      );
    });

    it("a mastered token with null pinyin is not pill-eligible (no pill without a reading)", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue("fast_casual");
      mockSegmenterService.enrichSentences.mockReturnValue([
        {
          index: 0,
          text: "学生。",
          pinyin: "xué shēng。",
          words: [
            { glyph: "学", wordId: "w_mastered", hskLevel: 1, pinyin: null, isKnown: false },
            { glyph: "生", wordId: "w_anchor", hskLevel: 1, pinyin: "shēng", isKnown: false },
          ],
        },
      ]);

      const result = await service.getPassage("passage-1", "user-1");

      expect(result.mode).toBe("rolling_preview");
      const nullPinyin = allWords(result.enrichedSentences).find((w) => w.glyph === "学");
      expect(nullPinyin).toMatchObject({ pillEligible: false, pillRank: null });
      const withPinyin = allWords(result.enrichedSentences).find((w) => w.glyph === "生");
      expect(withPinyin).toMatchObject({ pillEligible: true });
    });

    it("a mastered token with pinyin is pill-eligible", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue("fast_casual");

      const result = await service.getPassage("passage-1", "user-1");

      const mastered = allWords(result.enrichedSentences).find((w) => w.wordId === "w_mastered");
      expect(mastered).toMatchObject({ pinyin: "shēng", pillEligible: true });
    });

    it("removing mastery removes the pill on the next read (no cached mode or pills)", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue("fast_casual");

      const first = await service.getPassage("passage-1", "user-1");
      expect(first.mode).toBe("rolling_preview");
      expect(pillEligibleIds(first.enrichedSentences).length).toBe(2);

      mockRepository.findAudioSpokenWordEvidence.mockResolvedValue([]);
      mockSegmenterService.enrichSentences.mockReturnValue(enrichedFixture());

      const second = await service.getPassage("passage-1", "user-1");
      expect(second.mode).toBe("pinyin_assisted");
      expect(pillEligibleIds(second.enrichedSentences)).toEqual([]);
    });

    it("payload carries no ruby or rt keys and no ruby markup in any mode", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue("fast_casual");
      const scenarios: Array<[string | null, boolean]> = [
        ["fast_casual", false],
        ["standard_hsk", false],
        ["fast_casual", true],
      ];

      for (const [track, pivot] of scenarios) {
        mockLearnerTrack.getTrack.mockResolvedValue(track);
        mockPivotSignal.isPivotReached.mockResolvedValue(pivot);
        const result = await service.getPassage("passage-1", "user-1");

        const keys = collectKeys(result);
        expect(keys).not.toContain("ruby");
        expect(keys).not.toContain("rt");
        expect(JSON.stringify(result)).not.toMatch(/<ruby>|<rt>/);
      }
    });

    it("generatePassage serves the same server-derived mode and keeps word pinyin", async () => {
      mockLearnerTrack.getTrack.mockResolvedValue("standard_hsk");
      mockRepository.countUserGenerated.mockResolvedValue(0);
      mockRepository.getUserCharacterCoverage.mockResolvedValue([]);
      mockRepository.getMaxPassageIndex.mockResolvedValue(0);
      mockRepository.createPassage.mockResolvedValue(mockPassage);
      mockPassageGenService.generatePassage = vi.fn(async () => ({
        sentences: [{ index: 0, text: "学生。" }],
      }));

      const result = await service.generatePassage("我的爱好", "user-1");

      expect(result.mode).toBe("clean_hanzi");
      for (const word of allWords(result.enrichedSentences)) {
        expect(typeof word.pinyin).toBe("string");
      }
    });
  });

  describe("getRawPassage", () => {
    it("should return null when passage is not found", async () => {
      mockRepository.findPassageById.mockResolvedValue(null);

      const result = await service.getRawPassage("nonexistent");

      expect(result).toBeNull();
      expect(mockRepository.findPassageById).toHaveBeenCalledWith("nonexistent", undefined);
    });

    it("should return PassageRecord when passage exists", async () => {
      mockRepository.findPassageById.mockResolvedValue(mockPassage);

      const result = await service.getRawPassage("passage-1");

      expect(result).toEqual(mockPassage);
      expect(mockRepository.findPassageById).toHaveBeenCalledWith("passage-1", undefined);
    });
  });

  describe("getPassageAudio", () => {
    it("should throw PassageNotFoundError when passage does not exist", async () => {
      mockRepository.findPassageById.mockResolvedValue(null);

      await expect(service.getPassageAudio("nonexistent")).rejects.toThrow(PassageNotFoundError);
      expect(mockReadersAudioService.getPassageAudio).not.toHaveBeenCalled();
    });

    it("should delegate to ReadersAudioService when passage exists", async () => {
      const mockAudioResponse: PassageAudioResponse = {
        audioUrls: {
          0: { url: "https://storage.example.com/audio.mp3", source: "gcs" },
        },
      };

      mockRepository.findPassageById.mockResolvedValue(mockPassage);
      mockReadersAudioService.getPassageAudio.mockResolvedValue(mockAudioResponse);

      const result = await service.getPassageAudio("passage-1");

      expect(result).toEqual(mockAudioResponse);
      expect(mockRepository.findPassageById).toHaveBeenCalledWith("passage-1", undefined);
      expect(mockReadersAudioService.getPassageAudio).toHaveBeenCalledWith(mockPassage);
    });

    it("forwards the AI usage context to ReadersAudioService (Story 34-7)", async () => {
      const usage = {
        userId: null,
        guestKey: "a1b2c3d4e5f60718",
        idempotencyKey: "req-passage-1",
      };
      mockRepository.findPassageById.mockResolvedValue(mockPassage);
      mockReadersAudioService.getPassageAudio.mockResolvedValue({ audioUrls: {} });

      await service.getPassageAudio("passage-1", usage);

      expect(mockReadersAudioService.getPassageAudio).toHaveBeenCalledWith(mockPassage, usage);
    });
  });

  describe("passage visibility (identity fix, Epic 39)", () => {
    const sharedPassage: PassageRecord = {
      ...mockPassage,
      id: "passage-shared",
      generatedById: null,
    };
    const userAPassage: PassageRecord = {
      ...mockPassage,
      id: "passage-a",
      generatedById: "user-a",
    };

    /**
     * The repository's visibility rule, stubbed for the service: shared rows always, a
     * generated row only to its generating user. A hidden row is returned as null, the
     * same as a missing one (the repository test covers the query itself).
     */
    function visibleLookup(id: string, userId?: string): PassageRecord | null {
      const row = [sharedPassage, userAPassage].find((passage) => passage.id === id);
      if (!row) return null;
      if (row.generatedById === null) return row;
      return userId !== undefined && row.generatedById === userId ? row : null;
    }

    beforeEach(() => {
      mockRepository.findPassageById.mockImplementation(async (id: string, userId?: string) =>
        visibleLookup(id, userId),
      );
      mockRepository.findPassages.mockResolvedValue([sharedPassage, userAPassage]);
      mockRepository.getOrCreateSession = vi.fn();
      mockRepository.upsertSession = vi.fn();
      mockRepository.completePassage = vi.fn();
      mockRepository.createBookmark = vi.fn();
      mockRepository.deleteBookmarkByPassage = vi.fn();
      mockRepository.findBookmarkByPassage = vi.fn();
    });

    it("getPassage: a guest cannot read a user-generated passage, and the read has no side effect", async () => {
      const error = await service.getPassage("passage-a").catch((err: unknown) => err);

      expect(error).toBeInstanceOf(PassageNotFoundError);
      expect(mockRepository.findPassageById).toHaveBeenCalledWith("passage-a", undefined);
      expect(mockRepository.incrementAccessCount).not.toHaveBeenCalled();
    });

    it("getPassage: another signed-in user cannot read user-a's generated passage", async () => {
      const error = await service.getPassage("passage-a", "user-b").catch((err: unknown) => err);

      expect(error).toBeInstanceOf(PassageNotFoundError);
      expect(mockRepository.findPassageById).toHaveBeenCalledWith("passage-a", "user-b");
    });

    it("getPassageAudio: another user's generated passage is PassageNotFoundError and never reaches audio", async () => {
      const error = await service
        .getPassageAudio("passage-a", undefined, "user-b")
        .catch((err: unknown) => err);

      expect(error).toBeInstanceOf(PassageNotFoundError);
      expect(mockReadersAudioService.getPassageAudio).not.toHaveBeenCalled();
    });

    it("getPassageAudio: the generating user reads their own passage audio", async () => {
      mockReadersAudioService.getPassageAudio.mockResolvedValue({ audioUrls: {} });

      await service.getPassageAudio("passage-a", undefined, "user-a");

      expect(mockRepository.findPassageById).toHaveBeenCalledWith("passage-a", "user-a");
      expect(mockReadersAudioService.getPassageAudio).toHaveBeenCalledWith(userAPassage);
    });

    it("getPassageAudio: a guest gets shared audio and not a user-generated passage", async () => {
      mockReadersAudioService.getPassageAudio.mockResolvedValue({ audioUrls: {} });

      await service.getPassageAudio("passage-shared");
      const error = await service.getPassageAudio("passage-a").catch((err: unknown) => err);

      expect(mockReadersAudioService.getPassageAudio).toHaveBeenCalledTimes(1);
      expect(error).toBeInstanceOf(PassageNotFoundError);
    });

    it("getRawPassage: scopes the read to the caller (other user's passage is null)", async () => {
      await expect(service.getRawPassage("passage-a", "user-b")).resolves.toBeNull();
      await expect(service.getRawPassage("passage-a", "user-a")).resolves.toEqual(userAPassage);
    });

    it("listPassages: passes the caller to the repository and drops the caller's own passages", async () => {
      const forUserA = await service.listPassages(undefined, "user-a");

      expect(mockRepository.findPassages).toHaveBeenCalledWith(undefined, "user-a");
      expect(forUserA).toEqual([{ ...sharedPassage, knownShare: 0, completed: false }]);
    });

    it("listPassages: a guest gets the repository's passages with no share and not finished", async () => {
      mockRepository.findPassages.mockResolvedValue([sharedPassage]);

      await expect(service.listPassages(2)).resolves.toEqual([
        { ...sharedPassage, knownShare: null, completed: false },
      ]);
      expect(mockRepository.findPassages).toHaveBeenCalledWith(2, undefined);
    });

    it("selectPassageForGate: the gate passage is drawn from the learner's visible set", async () => {
      // The repository applies the visibility predicate in its query; stub it the same way.
      mockRepository.findPassages.mockImplementation(async (_hskLevel?: number, userId?: string) =>
        [userAPassage].filter((p) => p.generatedById === null || p.generatedById === userId),
      );

      await expect(service.selectPassageForGate(2, "user-b")).resolves.toBeNull();
      await expect(service.selectPassageForGate(2, "user-a")).resolves.toEqual(userAPassage);
      expect(mockRepository.findPassages).toHaveBeenCalledWith(2, "user-b");
    });

    it("sessions: a hidden passage is PassageNotFoundError and no session row is written", async () => {
      const error = await service
        .getOrCreateSession("user-b", "passage-a")
        .catch((err: unknown) => err);

      expect(error).toBeInstanceOf(PassageNotFoundError);
      expect(mockRepository.getOrCreateSession).not.toHaveBeenCalled();
    });

    it("sessions: updatePosition and markCompleted on a hidden passage write nothing", async () => {
      await expect(service.updatePosition("user-b", "passage-a", 1)).rejects.toBeInstanceOf(
        PassageNotFoundError,
      );
      await expect(service.markCompleted("user-b", "passage-a")).rejects.toBeInstanceOf(
        PassageNotFoundError,
      );
      expect(mockRepository.upsertSession).not.toHaveBeenCalled();
      expect(mockRepository.completePassage).not.toHaveBeenCalled();
    });

    it("sessions: a visible passage still gets its session", async () => {
      mockRepository.getOrCreateSession.mockResolvedValue({
        id: "s1",
        currentSentence: 0,
        completed: false,
      });

      await expect(service.getOrCreateSession("user-a", "passage-a")).resolves.toEqual({
        currentSentence: 0,
        isCompleted: false,
      });
    });

    it("bookmarks: add, remove and check on a hidden passage are PassageNotFoundError and touch no bookmark", async () => {
      await expect(service.addBookmark("user-b", "passage-a")).rejects.toBeInstanceOf(
        PassageNotFoundError,
      );
      await expect(service.removeBookmarkByPassage("user-b", "passage-a")).rejects.toBeInstanceOf(
        PassageNotFoundError,
      );
      await expect(service.checkBookmarkByPassage("user-b", "passage-a")).rejects.toBeInstanceOf(
        PassageNotFoundError,
      );
      expect(mockRepository.createBookmark).not.toHaveBeenCalled();
      expect(mockRepository.deleteBookmarkByPassage).not.toHaveBeenCalled();
      expect(mockRepository.findBookmarkByPassage).not.toHaveBeenCalled();
    });
  });
});
