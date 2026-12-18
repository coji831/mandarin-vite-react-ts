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
import { PassageNotFoundError, RateLimitExceededError } from "../../types/readers-errors.js";
import type { PassageRecord } from "../../types/readers.js";
import type { PassageAudioResponse } from "../../types/readers-audio.js";

describe("ReadersService", () => {
  let service: ReadersService;
  let mockRepository: any;
  let mockPassageGenService: any;
  let mockSegmenterService: any;
  let mockCacheService: any;
  let mockReadersAudioService: any;
  let mockAiQuota: any;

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
    };

    mockPassageGenService = {
      generatePassage: vi.fn(),
    };

    mockSegmenterService = {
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

  describe("getRawPassage", () => {
    it("should return null when passage is not found", async () => {
      mockRepository.findPassageById.mockResolvedValue(null);

      const result = await service.getRawPassage("nonexistent");

      expect(result).toBeNull();
      expect(mockRepository.findPassageById).toHaveBeenCalledWith("nonexistent");
    });

    it("should return PassageRecord when passage exists", async () => {
      mockRepository.findPassageById.mockResolvedValue(mockPassage);

      const result = await service.getRawPassage("passage-1");

      expect(result).toEqual(mockPassage);
      expect(mockRepository.findPassageById).toHaveBeenCalledWith("passage-1");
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
      expect(mockRepository.findPassageById).toHaveBeenCalledWith("passage-1");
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
});
