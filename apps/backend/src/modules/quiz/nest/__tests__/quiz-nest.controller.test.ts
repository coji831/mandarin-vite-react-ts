/**
 * @file apps/backend/src/modules/quiz/nest/__tests__/quiz-nest.controller.test.ts
 * @description Unit tests for `QuizNestController` (Story 24-13 — Quiz +
 * Progression Port). Adapts the Express `QuizController` test surface to the
 * Nest controller shape — same guest mock shapes, same service delegation,
 * same 4xx/5xx codes, with the AI-feedback route (1:1 with
 * `api/aiFeedbackRoutes.ts`) throwing the calibrated envelope exceptions the
 * global 24-3 `AppExceptionFilter` serializes.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { HTTP_CODE_METADATA } from "@nestjs/common/constants";
import type { Request } from "express";
import { QuizNestController } from "../quiz-nest.controller.js";
import { HandwritingSuppressedError } from "../../../review/index.js";
import {
  QuizAnswerValidationError,
  QuizAttemptForbiddenError,
  QuizAttemptNotFoundError,
} from "../../types/quiz-errors.js";

/** The four Epic 26 practice-format ids (§26.4.1). */
const PRACTICE_FORMAT_IDS = ["cloze", "sentence-building", "listening-dictation", "tone-judgment"];

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  })),
}));

function makeReq(overrides: Record<string, unknown> = {}) {
  return {
    userId: "user123",
    query: {},
    body: {},
    params: {},
    ...overrides,
  } as unknown as Request;
}

describe("QuizNestController (Story 24-13)", () => {
  let controller: QuizNestController;
  let mockQuizService: {
    createQuizAttempt: ReturnType<typeof vi.fn>;
    submitAnswer: ReturnType<typeof vi.fn>;
    completeQuizAttempt: ReturnType<typeof vi.fn>;
    getUserQuizAttempts: ReturnType<typeof vi.fn>;
    generateQuestions: ReturnType<typeof vi.fn>;
    getQuizConfig: ReturnType<typeof vi.fn>;
  };
  let mockAiGateway: { generate: ReturnType<typeof vi.fn> };
  let mockAiQuota: { consume: ReturnType<typeof vi.fn>; state: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockQuizService = {
      createQuizAttempt: vi.fn(),
      submitAnswer: vi.fn(),
      completeQuizAttempt: vi.fn(),
      getUserQuizAttempts: vi.fn(),
      generateQuestions: vi.fn(),
      getQuizConfig: vi.fn(),
    };
    mockAiGateway = {
      generate: vi.fn(async () => ({
        ok: true,
        data: { text: "mock explanation" },
        fallbackText: null,
        fallback: false,
        provider: "gemini",
        model: "models/gemini-3.1-flash-lite",
        usage: { inputTokens: 10, outputTokens: 5 },
        latencyMs: 12,
        schemaValid: true,
        attempts: 1,
        log: { id: "log-1", createdAt: "2026-12-18T00:00:00.000Z" },
      })),
    };
    mockAiQuota = {
      consume: vi.fn(async () => ({
        allowed: true,
        reason: "ok",
        feature: "quiz_feedback",
        limit: null,
        remaining: 50_000,
        resetAt: "2026-12-19T00:00:00.000Z",
      })),
      state: vi.fn(),
    };
    controller = new QuizNestController(
      mockQuizService as never,
      mockAiGateway as never,
      mockAiQuota as never,
    );
  });

  describe("createQuizAttempt (POST /v1/quiz/attempts, optionalAuth)", () => {
    it("guest → 201 mock attempt (no persistence, no service call)", async () => {
      const req = makeReq({
        userId: undefined,
        body: { quizType: "audio-to-pinyin-tone", phase: 2 },
      });

      const result = (await controller.createQuizAttempt(
        { quizType: "audio-to-pinyin-tone", phase: 2 },
        req,
      )) as Record<string, unknown>;

      expect(mockQuizService.createQuizAttempt).not.toHaveBeenCalled();
      expect(result.quizType).toBe("audio-to-pinyin-tone");
      expect(result.phase).toBe(2);
      expect(result.userId).toBeNull();
      expect(result.passed).toBe(false);
      expect(typeof result.id).toBe("string");
      expect(typeof result.createdAt).toBe("string");
    });

    it("guest mock defaults phase to 1 when not supplied", async () => {
      const req = makeReq({ userId: undefined, body: { quizType: "x" } });

      const result = (await controller.createQuizAttempt({ quizType: "x" }, req)) as {
        phase: number;
      };

      expect(result.phase).toBe(1);
    });

    it("registered user → delegates to the service with req.userId", async () => {
      const req = makeReq({ body: { quizType: "ime-simulator", phase: 2 } });
      mockQuizService.createQuizAttempt.mockResolvedValue({ id: "attempt-1" });

      const result = await controller.createQuizAttempt(
        { quizType: "ime-simulator", phase: 2 },
        req,
      );

      expect(mockQuizService.createQuizAttempt).toHaveBeenCalledWith(
        "user123",
        "ime-simulator",
        2,
        undefined,
        undefined,
      );
      expect(result).toEqual({ id: "attempt-1" });
    });

    it("service error → 500 INTERNAL_ERROR envelope", async () => {
      const req = makeReq({ body: { quizType: "x" } });
      mockQuizService.createQuizAttempt.mockRejectedValue(new Error("boom"));

      const err = await controller.createQuizAttempt({ quizType: "x" }, req).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(InternalServerErrorException);
      expect((err as InternalServerErrorException).getResponse()).toEqual({
        code: "INTERNAL_ERROR",
        message: "Failed to create quiz attempt",
      });
    });
  });

  describe("submitAnswer (POST /v1/quiz/attempts/:id/answers, optionalAuth)", () => {
    it("guest → 200 mock answer computed locally (no persistence)", async () => {
      const req = makeReq({
        userId: undefined,
        params: { id: "attempt-1" },
        body: {
          questionIndex: 0,
          pinyinInput: "ma",
          selectedTone: 3,
          correctPinyin: "ma",
          correctTone: 3,
          category: "pinyin",
        },
      });

      const result = (await controller.submitAnswer(
        "attempt-1",
        req.body as Record<string, unknown>,
        req,
      )) as Record<string, unknown>;

      expect(mockQuizService.submitAnswer).not.toHaveBeenCalled();
      expect(result.attemptId).toBe("attempt-1");
      expect(result.correct).toBe(true);
    });

    it("guest mock marks a wrong answer false", async () => {
      const req = makeReq({
        userId: undefined,
        params: { id: "attempt-1" },
        body: {
          questionIndex: 0,
          pinyinInput: "ma",
          selectedTone: 3,
          correctPinyin: "ma",
          correctTone: 4,
          category: "tones",
        },
      });

      const result = (await controller.submitAnswer(
        "attempt-1",
        req.body as Record<string, unknown>,
        req,
      )) as { correct: boolean };

      expect(result.correct).toBe(false);
    });

    it("registered user → delegates to the service", async () => {
      const req = makeReq({
        params: { id: "attempt-1" },
        body: { questionIndex: 0, pinyinInput: "ma", selectedTone: 3 },
      });
      mockQuizService.submitAnswer.mockResolvedValue({ id: "answer-1" });

      const result = await controller.submitAnswer(
        "attempt-1",
        req.body as Record<string, unknown>,
        req,
      );

      expect(mockQuizService.submitAnswer).toHaveBeenCalledWith("attempt-1", req.body, "user123");
      expect(result).toEqual({ id: "answer-1" });
    });

    it("forwards valid failedItemType/failedItemId hints to the service (Epic 35 / Story 35-4)", async () => {
      const body = {
        questionIndex: 0,
        pinyinInput: "ni",
        selectedTone: 2,
        correctPinyin: "ni",
        correctTone: 3,
        category: "tones",
        failedItemType: "word",
        failedItemId: "w_00001",
      };
      const req = makeReq({ params: { id: "attempt-1" }, body });
      mockQuizService.submitAnswer.mockResolvedValue({ id: "answer-1" });

      await controller.submitAnswer("attempt-1", body, req);

      expect(mockQuizService.submitAnswer).toHaveBeenCalledWith("attempt-1", body, "user123");
    });

    it.each([
      { failedItemType: "grammar", failedItemId: "w_00001" },
      { failedItemType: "unknown", failedItemId: "w_00001" },
      { failedItemType: "word" },
      { failedItemId: "w_00001" },
      { failedItemType: "word", failedItemId: "" },
      { failedItemType: "word", failedItemId: "   " },
      { failedItemType: 42, failedItemId: "w_00001" },
    ])(
      "rejects invalid failed-item hints %j with 400 VALIDATION_ERROR and never calls the service",
      async (fields) => {
        const body = {
          questionIndex: 0,
          pinyinInput: "ni",
          selectedTone: 2,
          correctPinyin: "ni",
          correctTone: 3,
          category: "tones",
          ...fields,
        };
        const req = makeReq({ params: { id: "attempt-1" }, body });

        const err = await controller.submitAnswer("attempt-1", body, req).then(
          () => {
            throw new Error("expected rejection");
          },
          (e: unknown) => e,
        );

        expect(err).toBeInstanceOf(BadRequestException);
        expect((err as BadRequestException).getStatus()).toBe(400);
        expect((err as BadRequestException).getResponse()).toEqual({
          code: "VALIDATION_ERROR",
          message: "Failed to validate quiz answer",
        });
        expect(mockQuizService.submitAnswer).not.toHaveBeenCalled();
      },
    );

    it("rejects invalid hints for a guest too (fail-fast at the boundary)", async () => {
      const body = {
        questionIndex: 0,
        pinyinInput: "ni",
        selectedTone: 2,
        correctPinyin: "ni",
        correctTone: 3,
        category: "tones",
        failedItemType: "grammar",
        failedItemId: "w_00001",
      };
      const req = makeReq({ userId: undefined, params: { id: "attempt-1" }, body });

      await expect(controller.submitAnswer("attempt-1", body, req)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(mockQuizService.submitAnswer).not.toHaveBeenCalled();
    });

    it("legacy payload (hints absent) still delegates unchanged", async () => {
      const body = {
        questionIndex: 0,
        pinyinInput: "ni",
        selectedTone: 2,
        correctPinyin: "ni",
        correctTone: 3,
        category: "tones",
      };
      const req = makeReq({ params: { id: "attempt-1" }, body });
      mockQuizService.submitAnswer.mockResolvedValue({ id: "answer-1" });

      await controller.submitAnswer("attempt-1", body, req);

      expect(mockQuizService.submitAnswer).toHaveBeenCalledWith("attempt-1", body, "user123");
    });

    it("maps a service-level validation failure to 400 VALIDATION_ERROR, not 500 (F4)", async () => {
      const body = {
        questionIndex: 0,
        pinyinInput: "ni",
        selectedTone: 2,
        correctPinyin: "ni",
        correctTone: 3,
        category: "tones",
      };
      const req = makeReq({ params: { id: "attempt-1" }, body });
      mockQuizService.submitAnswer.mockRejectedValue(new QuizAnswerValidationError());

      const err = await controller.submitAnswer("attempt-1", body, req).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getStatus()).toBe(400);
      expect((err as BadRequestException).getResponse()).toEqual({
        code: "VALIDATION_ERROR",
        message: "Failed to validate quiz answer",
      });
    });

    it("maps a foreign attempt to 403 FORBIDDEN (IDOR guard, F1)", async () => {
      const body = {
        questionIndex: 0,
        pinyinInput: "ni",
        selectedTone: 2,
        correctPinyin: "ni",
        correctTone: 3,
        category: "tones",
      };
      const req = makeReq({ params: { id: "attempt-1" }, body });
      mockQuizService.submitAnswer.mockRejectedValue(new QuizAttemptForbiddenError());

      const err = await controller.submitAnswer("attempt-1", body, req).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(ForbiddenException);
      expect((err as ForbiddenException).getStatus()).toBe(403);
      expect((err as ForbiddenException).getResponse()).toEqual({
        code: "FORBIDDEN",
        message: "Failed to access quiz attempt",
      });
    });

    it("maps a missing attempt to 404 NOT_FOUND (F1)", async () => {
      const body = {
        questionIndex: 0,
        pinyinInput: "ni",
        selectedTone: 2,
        correctPinyin: "ni",
        correctTone: 3,
        category: "tones",
      };
      const req = makeReq({ params: { id: "attempt-1" }, body });
      mockQuizService.submitAnswer.mockRejectedValue(new QuizAttemptNotFoundError());

      const err = await controller.submitAnswer("attempt-1", body, req).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(NotFoundException);
      expect((err as NotFoundException).getStatus()).toBe(404);
      expect((err as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to find quiz attempt",
      });
    });

    it("maps an unexpected service failure to 500 INTERNAL_ERROR", async () => {
      const body = {
        questionIndex: 0,
        pinyinInput: "ni",
        selectedTone: 2,
        correctPinyin: "ni",
        correctTone: 3,
        category: "tones",
      };
      const req = makeReq({ params: { id: "attempt-1" }, body });
      mockQuizService.submitAnswer.mockRejectedValue(new Error("boom"));

      const err = await controller.submitAnswer("attempt-1", body, req).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(InternalServerErrorException);
      expect((err as InternalServerErrorException).getResponse()).toEqual({
        code: "INTERNAL_ERROR",
        message: "Failed to submit answer",
      });
    });
  });

  describe("completeQuizAttempt (PUT /v1/quiz/attempts/:id/complete, optionalAuth)", () => {
    it("guest → 200 mock completion (no pass signal, no persistence)", async () => {
      const req = makeReq({ userId: undefined, params: { id: "attempt-1" } });

      const result = await controller.completeQuizAttempt("attempt-1", undefined, req);

      expect(mockQuizService.completeQuizAttempt).not.toHaveBeenCalled();
      expect(result).toEqual({ totalScore: 0, maxScore: 0, passed: false, accuracy: 0 });
    });

    it("registered user → delegates to the service with the caller id (Story 35-11 r3)", async () => {
      const req = makeReq({ params: { id: "attempt-1" } });
      mockQuizService.completeQuizAttempt.mockResolvedValue({
        passed: true,
        totalScore: 9,
        maxScore: 10,
        accuracy: 0.9,
      });

      const result = await controller.completeQuizAttempt("attempt-1", {}, req);

      expect(mockQuizService.completeQuizAttempt).toHaveBeenCalledWith(
        "attempt-1",
        undefined,
        "user123",
      );
      expect(result).toEqual({ passed: true, totalScore: 9, maxScore: 10, accuracy: 0.9 });
    });

    it("accepts optional responseMs and forwards it to the service (Epic 32 / Story 32-5)", async () => {
      const req = makeReq({ params: { id: "attempt-1" } });
      mockQuizService.completeQuizAttempt.mockResolvedValue({
        passed: true,
        totalScore: 9,
        maxScore: 10,
        accuracy: 0.9,
      });

      await controller.completeQuizAttempt("attempt-1", { responseMs: 1500 }, req);

      expect(mockQuizService.completeQuizAttempt).toHaveBeenCalledWith(
        "attempt-1",
        1500,
        "user123",
      );
    });

    it("accepts responseMs 0 (non-negative finite)", async () => {
      const req = makeReq({ params: { id: "attempt-1" } });
      mockQuizService.completeQuizAttempt.mockResolvedValue({
        passed: false,
        totalScore: 0,
        maxScore: 0,
        accuracy: 0,
      });

      await controller.completeQuizAttempt("attempt-1", { responseMs: 0 }, req);

      expect(mockQuizService.completeQuizAttempt).toHaveBeenCalledWith("attempt-1", 0, "user123");
    });

    it("maps a foreign attempt to 403 FORBIDDEN (IDOR guard, Story 35-11 r3)", async () => {
      const req = makeReq({ params: { id: "attempt-1" } });
      mockQuizService.completeQuizAttempt.mockRejectedValue(new QuizAttemptForbiddenError());

      const err = await controller.completeQuizAttempt("attempt-1", {}, req).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(ForbiddenException);
      expect((err as ForbiddenException).getStatus()).toBe(403);
      expect((err as ForbiddenException).getResponse()).toEqual({
        code: "FORBIDDEN",
        message: "Failed to access quiz attempt",
      });
    });

    it("maps a missing attempt to 404 NOT_FOUND (Story 35-11 r3)", async () => {
      const req = makeReq({ params: { id: "attempt-1" } });
      mockQuizService.completeQuizAttempt.mockRejectedValue(new QuizAttemptNotFoundError());

      const err = await controller.completeQuizAttempt("attempt-1", {}, req).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(NotFoundException);
      expect((err as NotFoundException).getStatus()).toBe(404);
      expect((err as NotFoundException).getResponse()).toEqual({
        code: "NOT_FOUND",
        message: "Failed to find quiz attempt",
      });
    });

    it("maps an unexpected completion failure to 500 INTERNAL_ERROR", async () => {
      const req = makeReq({ params: { id: "attempt-1" } });
      mockQuizService.completeQuizAttempt.mockRejectedValue(new Error("boom"));

      const err = await controller.completeQuizAttempt("attempt-1", {}, req).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(InternalServerErrorException);
      expect((err as InternalServerErrorException).getResponse()).toEqual({
        code: "INTERNAL_ERROR",
        message: "Failed to complete quiz attempt",
      });
    });

    it.each([-1, Number.NaN, Number.POSITIVE_INFINITY, "500", null])(
      "rejects invalid responseMs %j with 400 VALIDATION_ERROR and never calls the service",
      async (responseMs) => {
        const req = makeReq({ params: { id: "attempt-1" } });

        const err = await controller
          .completeQuizAttempt("attempt-1", { responseMs } as never, req)
          .then(
            () => {
              throw new Error("expected rejection");
            },
            (e: unknown) => e,
          );

        expect(err).toBeInstanceOf(BadRequestException);
        expect((err as BadRequestException).getStatus()).toBe(400);
        expect((err as BadRequestException).getResponse()).toEqual({
          code: "VALIDATION_ERROR",
          message: "Failed to validate quiz completion",
        });
        expect(mockQuizService.completeQuizAttempt).not.toHaveBeenCalled();
      },
    );
  });

  describe("getQuizAttempts (GET /v1/quiz/attempts, requireAuth)", () => {
    it("guest → [] (defense-in-depth; unreachable under RequireAuthGuard)", async () => {
      const req = makeReq({ userId: undefined });

      const result = await controller.getQuizAttempts(req);

      expect(mockQuizService.getUserQuizAttempts).not.toHaveBeenCalled();
      expect(result).toEqual([]);
    });

    it("registered user → delegates to the service", async () => {
      const req = makeReq();
      mockQuizService.getUserQuizAttempts.mockResolvedValue([{ id: "a1" }]);

      const result = await controller.getQuizAttempts(req);

      expect(mockQuizService.getUserQuizAttempts).toHaveBeenCalledWith("user123");
      expect(result).toEqual([{ id: "a1" }]);
    });
  });

  describe("getQuestions (GET /v1/quiz/questions, optionalAuth)", () => {
    it("delegates with defaults (type=audio-to-pinyin-tone, count=20) when absent", async () => {
      mockQuizService.generateQuestions.mockResolvedValue([{ id: "q1" }]);

      const result = await controller.getQuestions(undefined, undefined, undefined, makeReq());

      expect(mockQuizService.generateQuestions).toHaveBeenCalledWith(
        "audio-to-pinyin-tone",
        20,
        undefined,
        "user123",
      );
      expect(result).toEqual([{ id: "q1" }]);
    });

    it("passes explicit type/count through", async () => {
      mockQuizService.generateQuestions.mockResolvedValue([]);

      await controller.getQuestions("ime-simulator", "25", undefined, makeReq());

      expect(mockQuizService.generateQuestions).toHaveBeenCalledWith(
        "ime-simulator",
        25,
        undefined,
        "user123",
      );
    });

    it("passes passageId through for comprehension questions (Story 35-11)", async () => {
      mockQuizService.generateQuestions.mockResolvedValue([{ id: "comp-1" }]);

      const result = await controller.getQuestions("comprehension", "5", "p_00001", makeReq());

      expect(mockQuizService.generateQuestions).toHaveBeenCalledWith(
        "comprehension",
        5,
        "p_00001",
        "user123",
      );
      expect(result).toEqual([{ id: "comp-1" }]);
    });

    it("rejects comprehension questions without passageId with 400 VALIDATION_ERROR", async () => {
      const err = await controller.getQuestions("comprehension", "5", undefined, makeReq()).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getStatus()).toBe(400);
      expect((err as BadRequestException).getResponse()).toEqual({
        code: "VALIDATION_ERROR",
        message: "Failed to validate quiz questions",
      });
      expect(mockQuizService.generateQuestions).not.toHaveBeenCalled();
    });

    it("rejects a whitespace-only passageId for comprehension with 400", async () => {
      const err = await controller.getQuestions("comprehension", "5", "   ", makeReq()).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual({
        code: "VALIDATION_ERROR",
        message: "Failed to validate quiz questions",
      });
      expect(mockQuizService.generateQuestions).not.toHaveBeenCalled();
    });

    it("HandwritingSuppressedError → 403 HANDWRITING_SUPPRESSED (Story 38-3)", async () => {
      mockQuizService.generateQuestions.mockRejectedValue(new HandwritingSuppressedError());

      const err = await controller.getQuestions("x", "10", undefined, makeReq()).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(ForbiddenException);
      expect((err as ForbiddenException).getResponse()).toMatchObject({
        code: "HANDWRITING_SUPPRESSED",
      });
    });

    it("strategy error → 500 LOAD_ERROR envelope", async () => {
      mockQuizService.generateQuestions.mockRejectedValue(new Error("boom"));

      const err = await controller.getQuestions("x", "10", undefined, makeReq()).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(InternalServerErrorException);
      expect((err as InternalServerErrorException).getResponse()).toEqual({
        code: "LOAD_ERROR",
        message: "Failed to generate questions",
      });
    });
  });

  describe("getConfig (GET /v1/quiz/config, optionalAuth)", () => {
    it("delegates with the type when given", async () => {
      mockQuizService.getQuizConfig.mockResolvedValue({ type: "ime-simulator" });

      const result = await controller.getConfig("ime-simulator");

      expect(mockQuizService.getQuizConfig).toHaveBeenCalledWith("ime-simulator");
      expect(result).toEqual({ type: "ime-simulator" });
    });

    it("delegates with undefined (all configs) when no type", async () => {
      mockQuizService.getQuizConfig.mockResolvedValue([]);

      const result = await controller.getConfig(undefined);

      expect(mockQuizService.getQuizConfig).toHaveBeenCalledWith(undefined);
      expect(result).toEqual([]);
    });
  });

  describe("generateFeedback (POST /v1/quiz/feedback, requireAuth)", () => {
    const req = makeReq();

    it("missing fields → 400 VALIDATION_ERROR envelope (no gateway/quota call)", async () => {
      const err = await controller.generateFeedback({ wordId: "w1", userAnswer: "x" }, req).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual({
        code: "VALIDATION_ERROR",
        message: "wordId, userAnswer, correctAnswer, questionType are all required",
      });
      expect(mockAiGateway.generate).not.toHaveBeenCalled();
      expect(mockAiQuota.consume).not.toHaveBeenCalled();
    });

    it("valid input → quota consume, 5000 ms gateway call + { explanation, errorType }", async () => {
      const result = await controller.generateFeedback(
        {
          wordId: "w1",
          userAnswer: "ma",
          correctAnswer: "mǎ",
          questionType: "audio-to-pinyin-tone",
        },
        req,
      );

      expect(mockAiQuota.consume).toHaveBeenCalledWith({
        feature: "quiz_feedback",
        userId: "user123",
      });
      const gatewayCall = mockAiGateway.generate.mock.calls[0][0];
      expect(gatewayCall.task).toBe("quiz_feedback");
      expect(gatewayCall.prompt.text).toContain("Mandarin Chinese tutor");
      expect(gatewayCall.timeoutMs).toBe(5000);
      expect(gatewayCall.context).toMatchObject({
        surface: "quiz_feedback",
        userId: "user123",
      });
      expect(result).toEqual({ explanation: "mock explanation", errorType: "ai_feedback" });
    });

    it("quota denial → 429 QUOTA_EXHAUSTED (gateway not called)", async () => {
      mockAiQuota.consume.mockResolvedValue({
        allowed: false,
        reason: "user_budget_exhausted",
        feature: "quiz_feedback",
        limit: 100_000,
        remaining: 0,
        resetAt: "2026-12-19T00:00:00.000Z",
        retryAfterSeconds: 3600,
      });

      const error = await controller
        .generateFeedback(
          {
            wordId: "w1",
            userAnswer: "ma",
            correctAnswer: "mǎ",
            questionType: "audio-to-pinyin-tone",
          },
          req,
        )
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: "QUOTA_EXHAUSTED",
        message: "Daily AI quota reached",
        reason: "user_budget_exhausted",
      });
      expect(mockAiGateway.generate).not.toHaveBeenCalled();
    });

    it("gateway ok:false → 200 with the prompt fallback text", async () => {
      mockAiGateway.generate.mockResolvedValue({
        ok: false,
        data: null,
        fallbackText: "We couldn't generate a response right now. Please try again later.",
        fallback: true,
        provider: "deterministic",
        model: null,
        usage: { inputTokens: 0, outputTokens: 0 },
        latencyMs: 5,
        schemaValid: false,
        attempts: 1,
        errorCode: "provider_error",
        log: { id: "log-2", createdAt: "2026-12-18T00:00:00.000Z" },
      });

      const result = await controller.generateFeedback(
        {
          wordId: "w1",
          userAnswer: "ma",
          correctAnswer: "mǎ",
          questionType: "audio-to-pinyin-tone",
        },
        req,
      );

      expect(result).toEqual({
        explanation: "We couldn't generate a response right now. Please try again later.",
        errorType: "ai_feedback",
      });
    });

    it("missing userId (defense-in-depth) → 401 AUTH_ERROR", async () => {
      await expect(
        controller.generateFeedback(
          {
            wordId: "w1",
            userAnswer: "ma",
            correctAnswer: "mǎ",
            questionType: "audio-to-pinyin-tone",
          },
          makeReq({ userId: undefined }),
        ),
      ).rejects.toThrow();
      expect(mockAiQuota.consume).not.toHaveBeenCalled();
    });
  });

  describe("Epic 26 practice formats — AC4 (create / answer / complete)", () => {
    it.each(PRACTICE_FORMAT_IDS)(
      "POST /v1/quiz/attempts accepts %s and persists via the service (201 route)",
      async (quizType) => {
        const body = { quizType, phase: 3, metadata: { format: quizType, bankVersion: "v1" } };
        const req = makeReq({ body });
        mockQuizService.createQuizAttempt.mockResolvedValue({
          id: `attempt-${quizType}`,
          quizType,
        });

        const result = await controller.createQuizAttempt(body, req);

        expect(mockQuizService.createQuizAttempt).toHaveBeenCalledWith(
          "user123",
          quizType,
          3,
          body.metadata,
          undefined,
        );
        expect(result).toEqual({ id: `attempt-${quizType}`, quizType });
      },
    );

    it.each(PRACTICE_FORMAT_IDS)(
      "POST /v1/quiz/attempts/:id/answers persists the %s answer (200 route)",
      async (quizType) => {
        const body = {
          questionIndex: 0,
          pinyinInput: "人",
          selectedTone: 0,
          correctPinyin: "人",
          correctTone: 0,
          category: quizType,
        };
        const req = makeReq({ params: { id: "attempt-1" }, body });
        mockQuizService.submitAnswer.mockResolvedValue({ id: "answer-1", category: quizType });

        const result = await controller.submitAnswer("attempt-1", body, req);

        expect(mockQuizService.submitAnswer).toHaveBeenCalledWith("attempt-1", body, "user123");
        expect(result).toEqual({ id: "answer-1", category: quizType });
      },
    );

    it.each(PRACTICE_FORMAT_IDS)(
      "PUT /v1/quiz/attempts/:id/complete evaluates a %s attempt (200 route)",
      async (quizType) => {
        const req = makeReq({ params: { id: "attempt-1" } });
        mockQuizService.completeQuizAttempt.mockResolvedValue({
          passed: true,
          totalScore: 5,
          maxScore: 5,
          accuracy: 1,
          categoryBreakdown: { pinyin: 0, tones: 0, pairs: 0, rules: 0 },
        });

        const result = await controller.completeQuizAttempt("attempt-1", {}, req);

        expect(mockQuizService.completeQuizAttempt).toHaveBeenCalledWith(
          "attempt-1",
          undefined,
          "user123",
        );
        expect(result).toMatchObject({ passed: true, maxScore: 5 });
        expect(quizType).toBeTruthy();
      },
    );

    it.each(PRACTICE_FORMAT_IDS)(
      "guest %s attempt → mock with zero persistence, no service call",
      async (quizType) => {
        const body = { quizType, phase: 3 };
        const req = makeReq({ userId: undefined, body });

        const result = (await controller.createQuizAttempt(body, req)) as Record<string, unknown>;

        expect(mockQuizService.createQuizAttempt).not.toHaveBeenCalled();
        expect(result.quizType).toBe(quizType);
        expect(result.userId).toBeNull();
        expect(result.passed).toBe(false);
      },
    );

    it("keeps the route status codes the FE depends on (201 / 200 / 200)", () => {
      expect(
        Reflect.getMetadata(HTTP_CODE_METADATA, QuizNestController.prototype.createQuizAttempt),
      ).toBe(201);
      expect(
        Reflect.getMetadata(HTTP_CODE_METADATA, QuizNestController.prototype.submitAnswer),
      ).toBe(200);
      expect(
        Reflect.getMetadata(HTTP_CODE_METADATA, QuizNestController.prototype.completeQuizAttempt),
      ).toBeUndefined(); // PUT defaults to 200
    });
  });
});
