/**
 * @file apps/backend/src/modules/readers/nest/__tests__/readers-nest-controller.test.ts
 * @description Unit tests for `ReadersNestController` (Story 24-12 — Readers
 * Port).
 *
 * Same mock/fixture approach as the Express `ReadersController` unit tests and
 * the mnemonics Nest controller test: the service is MOCKED (no real DB /
 * Gemini / GCS / audio), and the controller's handlers are exercised directly
 * with `@Param/@Body/@Req` values passed positionally (decorators are inert on
 * direct calls). The guards are NOT in play here — their 401 AUTH_REQUIRED
 * guest behavior is proven in the integration parity harness. The controller's
 * own defense-in-depth `!userId → 401 AUTH_ERROR` branches (mirroring the
 * Express controller, which double-checks `req.userId` after `requireAuth`)
 * are asserted directly.
 *
 * Covers every route's 2xx shape + 4xx/5xx mapping that the DB-gated parity
 * harness cannot reach deterministically — the 429 RATE_LIMIT (5-passage
 * storage cap), 429 QUOTA_EXHAUSTED (shared AI quota) and 502
 * GENERATION_ERROR (gateway failure) branches, the
 * generate 400 VALIDATION_ERROR (empty + >100-char topic), the audio LOAD_ERROR
 * 500, and each validation 400.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { ReadersNestController } from "../readers-nest.controller.js";
import { ActivityService } from "../../../activity/index.js";

/** Test-local structural shape: the one repository method the record path calls on insert. */
type ActivityInsertStore = { insert: (userId: string, event: unknown) => Promise<unknown> };
import {
  PassageNotFoundError,
  RateLimitExceededError,
  PassageGenerationError,
  WordNotFoundError,
} from "../../types/readers-errors.js";
import type { PassageRecord } from "../../types/readers.js";

// Mock the logger so importing the controller never touches real transports.
vi.mock("../../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  })),
}));

describe("ReadersNestController", () => {
  let controller: ReadersNestController;
  let mockService: any;
  let mockActivity: any;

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
    generatedAt: new Date("2026-07-01T00:00:00.000Z"),
    accessCount: 0,
    lastAccessedAt: null,
    createdAt: new Date("2026-07-01T00:00:00.000Z"),
    updatedAt: new Date("2026-07-01T00:00:00.000Z"),
  };

  const mockPassageResult = {
    mode: "pinyin_assisted" as const,
    passage: mockPassage,
    segments: [{ text: "你好", wordId: "w1", start: 0, end: 2 }],
    hskProfile: { distribution: { 2: 1 }, unknownRatio: 0, knownWordRatio: 1, totalWords: 1 },
    enrichedSentences: [
      {
        index: 0,
        text: "你好。",
        pinyin: "nǐ hǎo",
        translation: "Hello.",
        words: [{ glyph: "你好", wordId: "w1", hskLevel: 2, pinyin: "nǐhǎo", isKnown: false }],
      },
    ],
  };

  beforeEach(() => {
    mockService = {
      listPassages: vi.fn(),
      getPassage: vi.fn(),
      getPassageAudio: vi.fn(),
      generatePassage: vi.fn(),
      getOrCreateSession: vi.fn(),
      updatePosition: vi.fn(),
      markCompleted: vi.fn(),
      listBookmarks: vi.fn(),
      addBookmark: vi.fn(),
      removeBookmarkByPassage: vi.fn(),
      checkBookmarkByPassage: vi.fn(),
      lookupWord: vi.fn(),
      recommendPassages: vi.fn(),
      assertWordExists: vi.fn().mockResolvedValue(undefined),
    };
    mockActivity = { record: vi.fn() };
    controller = new ReadersNestController(mockService, mockActivity);
  });

  // ── GET /v1/readers/passages ────────────────────────────────────────────

  // ── POST /v1/readers/words/:wordId/reveal (Epic 40 / Story 40-4) ────────

  describe("recordReveal (Epic 40 / Story 40-4)", () => {
    const revealReq = (
      opts: { query?: Record<string, unknown>; userId?: string; wordId?: string } = {},
    ): any => ({
      query: opts.query ?? {},
      params: { wordId: opts.wordId ?? "w_00001" },
      userId: "userId" in opts ? opts.userId : "user-1",
    });

    it("writes one pinyin_reveal_logged event through ActivityService.record and returns 204", async () => {
      const result = await controller.recordReveal({ surface: "reader" }, revealReq());

      expect(result).toBeUndefined();
      expect(mockActivity.record).toHaveBeenCalledTimes(1);
      expect(mockActivity.record).toHaveBeenCalledWith("user-1", {
        type: "pinyin_reveal_logged",
        payload: { surface: "reader", itemId: "w_00001" },
      });
    });

    it("trims the surface before writing", async () => {
      await controller.recordReveal({ surface: "  reader  " }, revealReq());

      expect(mockActivity.record.mock.calls[0][1].payload.surface).toBe("reader");
    });

    it.each([
      ["an empty body", {}],
      ["a missing body", undefined],
      ["an extra body field", { surface: "reader", itemId: "w_other" }],
      ["a non-object body", "reader"],
      ["an array body", ["reader"]],
      ["a non-string surface", { surface: 3 }],
      ["a blank surface", { surface: "   " }],
      ["an over-long surface", { surface: "x".repeat(65) }],
    ])("rejects %s with 400 VALIDATION_ERROR and never writes", async (_label, body) => {
      await expect(controller.recordReveal(body, revealReq())).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(mockActivity.record).not.toHaveBeenCalled();
    });

    it("rejects a query string with 400 and never writes", async () => {
      await expect(
        controller.recordReveal({ surface: "reader" }, revealReq({ query: { itemId: "x" } })),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockActivity.record).not.toHaveBeenCalled();
    });

    it("rejects a malformed wordId with 400 and never writes", async () => {
      await expect(
        controller.recordReveal({ surface: "reader" }, revealReq({ wordId: "w.1" })),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockActivity.record).not.toHaveBeenCalled();
    });

    it("defense-in-depth: no userId gives 401 AUTH_ERROR and never writes", async () => {
      await expect(
        controller.recordReveal({ surface: "reader" }, revealReq({ userId: undefined })),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(mockActivity.record).not.toHaveBeenCalled();
    });

    it("an unknown word id answers 404 NOT_FOUND and never writes (Story 40-4 fix)", async () => {
      mockService.assertWordExists.mockRejectedValue(new WordNotFoundError("w_99999"));

      const err = await controller
        .recordReveal({ surface: "reader" }, revealReq({ wordId: "w_99999" }))
        .catch((e: unknown) => e);

      expect(err).toBeInstanceOf(NotFoundException);
      expect((err as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to record reveal",
      });
      expect(mockService.assertWordExists).toHaveBeenCalledWith("w_99999");
      expect(mockActivity.record).not.toHaveBeenCalled();
    });

    it("a failed word lookup answers 500 and never writes", async () => {
      mockService.assertWordExists.mockRejectedValue(new Error("db down"));

      await expect(
        controller.recordReveal({ surface: "reader" }, revealReq()),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
      expect(mockActivity.record).not.toHaveBeenCalled();
    });

    it("a failed event write does not break the reveal: it still resolves 204 (best-effort)", async () => {
      // Real ActivityService over a repository whose insert rejects: record() must
      // absorb the persistence failure, so the reveal still answers 204.
      const insert = vi.fn().mockRejectedValue(new Error("activity writer unavailable"));
      const insertOnlyStore: ActivityInsertStore = { insert };
      const realActivity = new ActivityService(
        insertOnlyStore as unknown as ConstructorParameters<typeof ActivityService>[0],
      );
      const resilientController = new ReadersNestController(mockService, realActivity);

      await expect(
        resilientController.recordReveal({ surface: "reader" }, revealReq()),
      ).resolves.toBeUndefined();

      await realActivity.drain();
      expect(insert).toHaveBeenCalledTimes(1);
    });
  });

  // ── GET /v1/readers/recommendations ─────────────────────────────────────

  describe("getRecommendations (Epic 39 / Story 39-6)", () => {
    const recommendation = { passageId: "passage-1", reason: "Uses 2 words you have studied" };

    const reqFor = (query: Record<string, unknown> = {}, userId?: string): any => ({
      query,
      userId,
    });

    it("returns an empty list for a guest without calling the service", async () => {
      const result = await controller.getRecommendations(reqFor());

      expect(result).toEqual({ data: [] });
      expect(mockService.recommendPassages).not.toHaveBeenCalled();
    });

    it("returns { data } for a signed-in caller, scoped to the authenticated userId", async () => {
      mockService.recommendPassages.mockResolvedValue([recommendation]);

      const result = await controller.getRecommendations(reqFor({}, "user-1"));

      expect(result).toEqual({ data: [recommendation] });
      expect(mockService.recommendPassages).toHaveBeenCalledWith("user-1");
    });

    it("returns an empty list (200, not an error) when the service finds nothing", async () => {
      mockService.recommendPassages.mockResolvedValue([]);

      await expect(controller.getRecommendations(reqFor({}, "user-1"))).resolves.toEqual({
        data: [],
      });
    });

    it.each([
      ["a client-supplied userId", { userId: "user-2" }],
      ["a client-supplied studied set", { studied: "w-ni" }],
    ])(
      "rejects %s with 400 VALIDATION_ERROR and never calls the service",
      async (_label, query) => {
        const err = await controller.getRecommendations(reqFor(query, "user-1")).then(
          () => {
            throw new Error("expected rejection");
          },
          (e: unknown) => e,
        );

        expect(err).toBeInstanceOf(BadRequestException);
        expect((err as BadRequestException).getResponse()).toEqual({
          code: "VALIDATION_ERROR",
          message: "Failed to get recommendations",
        });
        expect(mockService.recommendPassages).not.toHaveBeenCalled();
      },
    );

    it("maps an unexpected service failure to 500 INTERNAL_ERROR", async () => {
      mockService.recommendPassages.mockRejectedValue(new Error("db down"));

      const err = await controller.getRecommendations(reqFor({}, "user-1")).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(InternalServerErrorException);
      expect((err as InternalServerErrorException).getResponse()).toEqual({
        code: "INTERNAL_ERROR",
        message: "Failed to get recommendations",
      });
    });

    it("returns only passageId and reason per item (no ruby or rt markup, no passage body)", async () => {
      mockService.recommendPassages.mockResolvedValue([recommendation]);

      const result = await controller.getRecommendations(reqFor({}, "user-1"));
      const serialized = JSON.stringify(result);

      expect(Object.keys(result.data[0]).sort()).toEqual(["passageId", "reason"]);
      expect(serialized).not.toMatch(/<ruby|<rt|"sentences"/);
    });
  });

  // ── GET /v1/readers/words/:glyph ────────────────────────────────────────

  describe("getWord (Epic 39 / Story 39-3)", () => {
    const lookup = {
      glyph: "你好",
      wordId: "w_00001",
      pinyin: "nǐ hǎo",
      toneNumbers: [3, 3],
      gloss: "hello; hi",
      saveDimension: null,
    };

    const reqFor = (
      glyph: string | undefined,
      query: Record<string, unknown> = {},
      userId?: string,
    ): any => ({ params: { glyph }, query, userId });

    it("returns { data } and passes only the glyph and the optional userId to the service", async () => {
      mockService.lookupWord.mockResolvedValue(lookup);

      const result = await controller.getWord(reqFor("你好"));

      expect(result).toEqual({ data: lookup });
      expect(mockService.lookupWord).toHaveBeenCalledWith("你好", undefined);
    });

    it("forwards the signed-in userId to the service", async () => {
      mockService.lookupWord.mockResolvedValue({ ...lookup, saveDimension: "audio_spoken" });

      await controller.getWord(reqFor("你好", {}, "user-1"));

      expect(mockService.lookupWord).toHaveBeenCalledWith("你好", "user-1");
    });

    it.each([
      ["a client-supplied saveDimension", { saveDimension: "audio_spoken" }],
      ["a client-supplied track", { track: "fast_casual" }],
    ])(
      "rejects %s with 400 VALIDATION_ERROR and never calls the service",
      async (_label, query) => {
        const err = await controller.getWord(reqFor("你好", query, "user-1")).then(
          () => {
            throw new Error("expected rejection");
          },
          (e: unknown) => e,
        );

        expect(err).toBeInstanceOf(BadRequestException);
        expect((err as BadRequestException).getResponse()).toEqual({
          code: "VALIDATION_ERROR",
          message: "Failed to get word",
        });
        expect(mockService.lookupWord).not.toHaveBeenCalled();
      },
    );

    it.each([
      ["missing", undefined],
      ["empty", ""],
      ["Latin letters", "hao"],
      ["Hanzi mixed with Latin", "你好a"],
      ["longer than ten characters", "一".repeat(11)],
    ])(
      "rejects a %s glyph with 400 VALIDATION_ERROR and never calls the service",
      async (_label, glyph) => {
        const err = await controller.getWord(reqFor(glyph)).then(
          () => {
            throw new Error("expected rejection");
          },
          (e: unknown) => e,
        );

        expect(err).toBeInstanceOf(BadRequestException);
        expect((err as BadRequestException).getResponse()).toEqual({
          code: "VALIDATION_ERROR",
          message: "Failed to get word",
        });
        expect(mockService.lookupWord).not.toHaveBeenCalled();
      },
    );

    it("maps an unknown glyph (WordNotFoundError) to 404 NOT_FOUND in the standard error format", async () => {
      mockService.lookupWord.mockRejectedValue(new WordNotFoundError("你好"));

      const err = await controller.getWord(reqFor("你好")).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(NotFoundException);
      expect((err as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to get word",
      });
    });

    it("maps an unexpected failure to 500 INTERNAL_ERROR", async () => {
      mockService.lookupWord.mockRejectedValue(new Error("db down"));

      const err = await controller.getWord(reqFor("你好")).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(InternalServerErrorException);
      expect((err as InternalServerErrorException).getResponse()).toEqual({
        code: "INTERNAL_ERROR",
        message: "Failed to get word",
      });
    });
  });

  describe("listPassages", () => {
    it("returns { data: passages } for a guest (no hskLevel, no userId)", async () => {
      const passages = [mockPassage];
      mockService.listPassages.mockResolvedValue(passages);

      const result = await controller.listPassages(undefined, {} as any);

      expect(result).toEqual({ data: passages });
      expect(mockService.listPassages).toHaveBeenCalledWith(undefined, undefined);
    });

    it("passes hskLevel + userId through (authed user)", async () => {
      mockService.listPassages.mockResolvedValue([]);

      await controller.listPassages("3", { userId: "user-1" } as any);

      expect(mockService.listPassages).toHaveBeenCalledWith(3, "user-1");
    });

    it("throws 400 VALIDATION_ERROR for an out-of-range hskLevel", async () => {
      await expect(controller.listPassages("99", {} as any)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(mockService.listPassages).not.toHaveBeenCalled();
    });

    it("throws 400 VALIDATION_ERROR for a non-numeric hskLevel", async () => {
      await expect(controller.listPassages("abc", {} as any)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it("throws 500 INTERNAL_ERROR on unexpected service errors", async () => {
      mockService.listPassages.mockRejectedValue(new Error("db down"));

      await expect(controller.listPassages(undefined, {} as any)).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });
  });

  // ── GET /v1/readers/passages/:id ────────────────────────────────────────

  describe("getPassage", () => {
    it("returns the formatted passage (dates serialized, content stripped)", async () => {
      mockService.getPassage.mockResolvedValue(mockPassageResult);

      const result = await controller.getPassage({
        params: { id: "passage-1" },
        userId: undefined,
      } as any);

      expect(mockService.getPassage).toHaveBeenCalledWith("passage-1", undefined);
      expect(result.data.id).toBe("passage-1");
      expect(result.data.generatedAt).toBe("2026-07-01T00:00:00.000Z");
      expect(result.data.createdAt).toBe("2026-07-01T00:00:00.000Z");
      expect(result.data.lastAccessedAt).toBeNull();
      // raw `content` is stripped by formatPassageResponse
      expect((result.data as unknown as Record<string, unknown>).content).toBeUndefined();
      expect(result.data.sentences).toEqual(mockPassageResult.enrichedSentences);
      // Epic 54 / Story 54-1: each sentence keeps its translation on the wire.
      expect(result.data.sentences[0].translation).toBe("Hello.");
      expect(result.data.segments).toEqual(mockPassageResult.segments);
      expect(result.data.hskProfile).toEqual(mockPassageResult.hskProfile);
    });

    it("logs the passage word count for a signed-in reader only (Story 40-5)", async () => {
      mockService.getPassage.mockResolvedValue(mockPassageResult);

      await controller.getPassage({ params: { id: "passage-1" }, userId: undefined } as any);
      expect(mockActivity.record).not.toHaveBeenCalled();

      await controller.getPassage({ params: { id: "passage-1" }, userId: "user-1" } as any);
      expect(mockActivity.record).toHaveBeenCalledWith("user-1", {
        type: "reader_tokens_opened",
        payload: { passageId: "passage-1", tokenCount: mockPassageResult.passage.wordCount },
      });
    });

    it("passes userId for an authed reader", async () => {
      mockService.getPassage.mockResolvedValue(mockPassageResult);

      await controller.getPassage({ params: { id: "passage-1" }, userId: "user-1" } as any);

      expect(mockService.getPassage).toHaveBeenCalledWith("passage-1", "user-1");
    });

    it("throws 404 NOT_FOUND for a missing passage", async () => {
      mockService.getPassage.mockRejectedValue(new PassageNotFoundError("nope"));

      await expect(controller.getPassage({ params: { id: "nope" } } as any)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it("throws 500 INTERNAL_ERROR on unexpected service errors", async () => {
      mockService.getPassage.mockRejectedValue(new Error("boom"));

      await expect(
        controller.getPassage({ params: { id: "passage-1" } } as any),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
    });

    it("passes the server-derived mode through to the response (never client-supplied)", async () => {
      mockService.getPassage.mockResolvedValue({ ...mockPassageResult, mode: "rolling_preview" });

      const result = await controller.getPassage({
        params: { id: "passage-1" },
        query: {},
        userId: "user-1",
      } as any);

      expect(result.data.mode).toBe("rolling_preview");
    });

    it("rejects a client-supplied mode query parameter with 400 and never calls the service", async () => {
      await expect(
        controller.getPassage({
          params: { id: "passage-1" },
          query: { mode: "clean_hanzi" },
          userId: "user-1",
        } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockService.getPassage).not.toHaveBeenCalled();
    });

    it("rejects any unknown query parameter with 400", async () => {
      await expect(
        controller.getPassage({
          params: { id: "passage-1" },
          query: { track: "standard_hsk" },
        } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockService.getPassage).not.toHaveBeenCalled();
    });

    it("accepts a request with no query parameters", async () => {
      mockService.getPassage.mockResolvedValue(mockPassageResult);

      await expect(
        controller.getPassage({ params: { id: "passage-1" }, query: {} } as any),
      ).resolves.toMatchObject({ data: { mode: "pinyin_assisted" } });
    });
  });

  // ── POST /v1/readers/passages/:id/audio ─────────────────────────────────

  describe("getPassageAudio", () => {
    it("returns { data: audioUrls } for a valid passage", async () => {
      const audioResponse = {
        audioUrls: { 0: { url: "https://storage.example.com/tts/h/0.mp3", source: "gcs" } },
      };
      mockService.getPassageAudio.mockResolvedValue(audioResponse);

      const result = await controller.getPassageAudio({ params: { id: "passage-1" } } as any);

      expect(result).toEqual({ data: audioResponse });
      expect(mockService.getPassageAudio).toHaveBeenCalledWith(
        "passage-1",
        {
          userId: null,
          guestKey: expect.stringMatching(/^[0-9a-f]{16}$/),
          idempotencyKey: null,
        },
        undefined,
      );
    });

    it("passes the signed-in caller id so the service scopes the passage to shared or own", async () => {
      mockService.getPassageAudio.mockResolvedValue({ audioUrls: {} });

      await controller.getPassageAudio({ params: { id: "passage-1" }, userId: "user-1" } as any);

      expect(mockService.getPassageAudio).toHaveBeenCalledWith(
        "passage-1",
        expect.objectContaining({ userId: "user-1" }),
        "user-1",
      );
    });

    it("passes a 429 quota HttpException through unchanged (Story 34-7)", async () => {
      const denial = new HttpException(
        { code: "AI_CACHE_ONLY", reason: "breaker_cache_only" },
        429,
      );
      mockService.getPassageAudio.mockRejectedValue(denial);

      const error = await controller
        .getPassageAudio({ params: { id: "passage-1" } } as any)
        .catch((e: unknown) => e);

      expect(error).toBe(denial);
      expect((error as HttpException).getStatus()).toBe(429);
    });

    it("throws 404 NOT_FOUND for a missing passage", async () => {
      mockService.getPassageAudio.mockRejectedValue(new PassageNotFoundError("nope"));

      await expect(
        controller.getPassageAudio({ params: { id: "nope" } } as any),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it("throws 500 LOAD_ERROR on unexpected service errors", async () => {
      mockService.getPassageAudio.mockRejectedValue(new Error("db failed"));

      const error = await controller
        .getPassageAudio({ params: { id: "passage-1" } } as any)
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(InternalServerErrorException);
      expect((error as InternalServerErrorException).getResponse()).toEqual({
        code: "LOAD_ERROR",
        message: "Failed to get passage audio",
      });
    });
  });

  // ── POST /v1/readers/generate ───────────────────────────────────────────

  describe("generatePassage", () => {
    it("returns the formatted generated passage (201 shape)", async () => {
      mockService.generatePassage.mockResolvedValue(mockPassageResult);

      const result = await controller.generatePassage({ topic: "  我的爱好  " }, {
        userId: "user-1",
      } as any);

      // topic is trimmed before delegation
      expect(mockService.generatePassage).toHaveBeenCalledWith("我的爱好", "user-1");
      expect(result.data.id).toBe("passage-1");
    });

    it("throws 401 AUTH_ERROR when userId is missing (defense-in-depth)", async () => {
      await expect(
        controller.generatePassage({ topic: "我的爱好" }, {} as any),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(mockService.generatePassage).not.toHaveBeenCalled();
    });

    it("throws 400 VALIDATION_ERROR for an empty topic", async () => {
      await expect(
        controller.generatePassage({ topic: "" }, { userId: "user-1" } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        controller.generatePassage({ topic: "   " }, { userId: "user-1" } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        controller.generatePassage({}, { userId: "user-1" } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockService.generatePassage).not.toHaveBeenCalled();
    });

    it("throws 400 VALIDATION_ERROR for a >100-char topic", async () => {
      await expect(
        controller.generatePassage({ topic: "好".repeat(101) }, { userId: "user-1" } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockService.generatePassage).not.toHaveBeenCalled();
    });

    it("throws 429 RATE_LIMIT when the 5-passage storage cap is hit", async () => {
      mockService.generatePassage.mockRejectedValue(
        new RateLimitExceededError("Storage limit reached (max 5 generated passages)."),
      );

      const error = await controller
        .generatePassage({ topic: "我的爱好" }, { userId: "user-1" } as any)
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
      expect((error as HttpException).getResponse()).toEqual({
        code: "RATE_LIMIT",
        message: "Failed to generate passage",
      });
    });

    it("passes a 429 quota HttpException through unchanged (QUOTA_EXHAUSTED)", async () => {
      mockService.generatePassage.mockRejectedValue(
        new HttpException(
          {
            code: "QUOTA_EXHAUSTED",
            message: "Daily AI quota reached",
            reason: "user_budget_exhausted",
          },
          429,
        ),
      );

      const error = await controller
        .generatePassage({ topic: "我的爱好" }, { userId: "user-1" } as any)
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: "QUOTA_EXHAUSTED",
        message: "Daily AI quota reached",
        reason: "user_budget_exhausted",
      });
    });

    it("throws 502 GENERATION_ERROR when Gemini generation fails", async () => {
      mockService.generatePassage.mockRejectedValue(
        new PassageGenerationError("Failed to generate passage: Gemini down"),
      );

      const error = await controller
        .generatePassage({ topic: "我的爱好" }, { userId: "user-1" } as any)
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(BadGatewayException);
      expect((error as BadGatewayException).getStatus()).toBe(502);
      expect((error as BadGatewayException).getResponse()).toEqual({
        code: "GENERATION_ERROR",
        message: "Failed to generate passage",
      });
    });

    it("throws 500 INTERNAL_ERROR on unexpected service errors", async () => {
      mockService.generatePassage.mockRejectedValue(new Error("boom"));

      await expect(
        controller.generatePassage({ topic: "我的爱好" }, { userId: "user-1" } as any),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
    });
  });

  // ── GET /v1/readers/sessions/:passageId ─────────────────────────────────

  describe("getSession", () => {
    it("returns { data: session } for an authed user", async () => {
      mockService.getOrCreateSession.mockResolvedValue({ currentSentence: 0, isCompleted: false });

      const result = await controller.getSession({
        params: { passageId: "passage-1" },
        userId: "user-1",
      } as any);

      expect(result).toEqual({ data: { currentSentence: 0, isCompleted: false } });
      expect(mockService.getOrCreateSession).toHaveBeenCalledWith("user-1", "passage-1");
    });

    it("throws 401 AUTH_ERROR when userId is missing", async () => {
      await expect(
        controller.getSession({ params: { passageId: "passage-1" } } as any),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it("throws 500 INTERNAL_ERROR on unexpected service errors", async () => {
      mockService.getOrCreateSession.mockRejectedValue(new Error("boom"));

      await expect(
        controller.getSession({ params: { passageId: "passage-1" }, userId: "user-1" } as any),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
    });
  });

  // ── PUT /v1/readers/sessions/:passageId ─────────────────────────────────

  describe("updateSession", () => {
    it("returns { data: result } for a valid currentSentence", async () => {
      mockService.updatePosition.mockResolvedValue({ currentSentence: 2, isCompleted: false });

      const result = await controller.updateSession({ currentSentence: 2 }, {
        params: { passageId: "passage-1" },
        userId: "user-1",
      } as any);

      expect(result).toEqual({ data: { currentSentence: 2, isCompleted: false } });
      expect(mockService.updatePosition).toHaveBeenCalledWith("user-1", "passage-1", 2);
    });

    it("throws 400 VALIDATION_ERROR for a negative currentSentence", async () => {
      await expect(
        controller.updateSession({ currentSentence: -1 }, {
          params: { passageId: "passage-1" },
          userId: "user-1",
        } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("throws 400 VALIDATION_ERROR for a non-integer currentSentence", async () => {
      await expect(
        controller.updateSession({ currentSentence: 1.5 }, {
          params: { passageId: "passage-1" },
          userId: "user-1",
        } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("throws 400 VALIDATION_ERROR for a non-number currentSentence", async () => {
      await expect(
        controller.updateSession({ currentSentence: "2" }, {
          params: { passageId: "passage-1" },
          userId: "user-1",
        } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  // ── POST /v1/readers/sessions/:passageId/complete ───────────────────────

  describe("completePassage", () => {
    it("returns { data: { passageId } } for an authed user", async () => {
      mockService.markCompleted.mockResolvedValue({ passageId: "passage-1" });

      const result = await controller.completePassage({
        params: { passageId: "passage-1" },
        userId: "user-1",
      } as any);

      expect(result).toEqual({ data: { passageId: "passage-1" } });
      expect(mockService.markCompleted).toHaveBeenCalledWith("user-1", "passage-1");
    });

    it("throws 401 AUTH_ERROR when userId is missing", async () => {
      await expect(
        controller.completePassage({ params: { passageId: "passage-1" } } as any),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  // ── GET /v1/readers/bookmarks ───────────────────────────────────────────

  describe("listBookmarks", () => {
    it("returns { data: { bookmarks } } for an authed user", async () => {
      mockService.listBookmarks.mockResolvedValue(["p1", "p2"]);

      const result = await controller.listBookmarks({ userId: "user-1" } as any);

      expect(result).toEqual({ data: { bookmarks: ["p1", "p2"] } });
      expect(mockService.listBookmarks).toHaveBeenCalledWith("user-1");
    });

    it("throws 401 AUTH_ERROR when userId is missing", async () => {
      await expect(controller.listBookmarks({} as any)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });
  });

  // ── POST /v1/readers/bookmarks ──────────────────────────────────────────

  describe("addBookmark", () => {
    it("returns { data: { passageId } } for a valid passageId (201 shape)", async () => {
      mockService.addBookmark.mockResolvedValue({ passageId: "passage-1" });

      const result = await controller.addBookmark({ passageId: "passage-1" }, {
        userId: "user-1",
      } as any);

      expect(result).toEqual({ data: { passageId: "passage-1" } });
      expect(mockService.addBookmark).toHaveBeenCalledWith("user-1", "passage-1");
    });

    it("throws 400 VALIDATION_ERROR for a missing passageId", async () => {
      await expect(controller.addBookmark({}, { userId: "user-1" } as any)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it("throws 400 VALIDATION_ERROR for a non-string passageId", async () => {
      await expect(
        controller.addBookmark({ passageId: 123 }, { userId: "user-1" } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("throws 401 AUTH_ERROR when userId is missing", async () => {
      await expect(
        controller.addBookmark({ passageId: "passage-1" }, {} as any),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  // ── DELETE /v1/readers/bookmarks/by-passage/:passageId ──────────────────

  describe("deleteBookmarkByPassage", () => {
    it("resolves without throwing for an authed user (204)", async () => {
      mockService.removeBookmarkByPassage.mockResolvedValue(undefined);

      await expect(
        controller.deleteBookmarkByPassage({
          params: { passageId: "passage-1" },
          userId: "user-1",
        } as any),
      ).resolves.toBeUndefined();
      expect(mockService.removeBookmarkByPassage).toHaveBeenCalledWith("user-1", "passage-1");
    });

    it("throws 401 AUTH_ERROR when userId is missing", async () => {
      await expect(
        controller.deleteBookmarkByPassage({ params: { passageId: "passage-1" } } as any),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  // ── GET /v1/readers/bookmarks/by-passage/:passageId ─────────────────────

  describe("checkBookmarkByPassage", () => {
    it("returns { data: { isBookmarked } } for an authed user", async () => {
      mockService.checkBookmarkByPassage.mockResolvedValue(true);

      const result = await controller.checkBookmarkByPassage({
        params: { passageId: "passage-1" },
        userId: "user-1",
      } as any);

      expect(result).toEqual({ data: { isBookmarked: true } });
      expect(mockService.checkBookmarkByPassage).toHaveBeenCalledWith("user-1", "passage-1");
    });

    it("throws 401 AUTH_ERROR when userId is missing", async () => {
      await expect(
        controller.checkBookmarkByPassage({ params: { passageId: "passage-1" } } as any),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  // ── Identity fix (Epic 39): a passage the caller may not see is a 404 ─────

  describe("hidden or missing passage (identity fix, Epic 39)", () => {
    it("getPassage: a hidden passage and a missing one return the same 404 body", async () => {
      mockService.getPassage.mockRejectedValueOnce(new PassageNotFoundError("passage-a"));
      mockService.getPassage.mockRejectedValueOnce(new PassageNotFoundError("no-such-passage"));

      const hidden = await controller
        .getPassage({ params: { id: "passage-a" }, query: {}, userId: "user-b" } as any)
        .catch((e: unknown) => e);
      const missing = await controller
        .getPassage({ params: { id: "no-such-passage" }, query: {}, userId: "user-b" } as any)
        .catch((e: unknown) => e);

      expect(mockService.getPassage).toHaveBeenNthCalledWith(1, "passage-a", "user-b");
      expect(hidden).toBeInstanceOf(NotFoundException);
      expect((hidden as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to get passage",
      });
      expect((missing as NotFoundException).getResponse()).toEqual(
        (hidden as NotFoundException).getResponse(),
      );
    });

    it("getSession: a hidden passage maps to 404 NOT_FOUND", async () => {
      mockService.getOrCreateSession.mockRejectedValue(new PassageNotFoundError("passage-a"));

      const error = await controller
        .getSession({ params: { passageId: "passage-a" }, userId: "user-b" } as any)
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to get session",
      });
    });

    it("updateSession: a hidden passage maps to 404 NOT_FOUND", async () => {
      mockService.updatePosition.mockRejectedValue(new PassageNotFoundError("passage-a"));

      const error = await controller
        .updateSession(
          { currentSentence: 1 } as any,
          {
            params: { passageId: "passage-a" },
            userId: "user-b",
          } as any,
        )
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to update session",
      });
    });

    it("completePassage: a hidden passage maps to 404 NOT_FOUND", async () => {
      mockService.markCompleted.mockRejectedValue(new PassageNotFoundError("passage-a"));

      const error = await controller
        .completePassage({ params: { passageId: "passage-a" }, userId: "user-b" } as any)
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to complete passage",
      });
    });

    it("addBookmark: a hidden passage maps to 404 NOT_FOUND", async () => {
      mockService.addBookmark.mockRejectedValue(new PassageNotFoundError("passage-a"));

      const error = await controller
        .addBookmark({ passageId: "passage-a" } as any, { userId: "user-b" } as any)
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to add bookmark",
      });
    });

    it("deleteBookmarkByPassage: a hidden passage maps to 404 NOT_FOUND, not a silent 204", async () => {
      mockService.removeBookmarkByPassage.mockRejectedValue(new PassageNotFoundError("passage-a"));

      const error = await controller
        .deleteBookmarkByPassage({ params: { passageId: "passage-a" }, userId: "user-b" } as any)
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to remove bookmark",
      });
    });

    it("checkBookmarkByPassage: a hidden passage maps to 404 NOT_FOUND", async () => {
      mockService.checkBookmarkByPassage.mockRejectedValue(new PassageNotFoundError("passage-a"));

      const error = await controller
        .checkBookmarkByPassage({ params: { passageId: "passage-a" }, userId: "user-b" } as any)
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to check bookmark",
      });
    });
  });
});
