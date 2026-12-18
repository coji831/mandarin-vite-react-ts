/**
 * @file apps/backend/src/modules/quiz/services/__tests__/quiz-failure-review.test.ts
 * @description Unit tests for quiz-failure → review wiring (Epic 35 / Story
 * 35-4, D8):
 *  - `submitAnswer` validates the optional `failedItemType`/`failedItemId`
 *    against the closed `SRS_ITEM_TYPES` and the all-or-neither rule;
 *  - valid hints are persisted on the answer row;
 *  - legacy payloads (fields absent) write the exact pre-35-4 shape and never
 *    touch the review service;
 *  - a correct answer with hints stores the columns only (no review write);
 *  - a failed answer with both hints records `again` + `quiz_failure` for the
 *    attempt owner AFTER the answer write.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// The strategy barrel imports Prisma-backed strategies — mock the Prisma client
// module so importing QuizService never touches a real DB.
vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    pinyinSyllable: { findMany: vi.fn() },
    pinyinCharacterMapping: { findMany: vi.fn() },
    radical: { findMany: vi.fn() },
    characterRadical: { findMany: vi.fn() },
    passage: { findUnique: vi.fn() },
    character: { findMany: vi.fn() },
  },
}));

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

import { QuizService } from "../QuizService.js";
import {
  QuizAnswerValidationError,
  QuizAttemptForbiddenError,
  QuizAttemptNotFoundError,
} from "../../types/quiz-errors.js";

const BASE_ANSWER = {
  questionIndex: 0,
  pinyinInput: "ni",
  selectedTone: 2,
  correctPinyin: "ni",
  correctTone: 3,
  category: "tones",
};

describe("QuizService — quiz-failure → review hints (Epic 35 / Story 35-4)", () => {
  let quizService: QuizService;
  let mockRepository: any;
  let mockProgressionService: any;
  let mockActivityService: any;
  let mockReviewService: any;
  let sequence: string[];

  beforeEach(() => {
    vi.clearAllMocks();
    sequence = [];

    mockRepository = {
      createQuizAttempt: vi.fn(),
      createQuizAttemptAnswer: vi.fn(async (data: Record<string, unknown>) => {
        sequence.push("answer-write");
        return { id: "ans-1", ...data };
      }),
      findQuizAttemptAnswers: vi.fn(),
      findQuizAttemptById: vi.fn().mockResolvedValue({ id: "att-1", userId: "user-1" }),
      completeQuizAttempt: vi.fn(),
      findQuizAttemptsByUser: vi.fn(),
      findQuizAttemptByUserAndType: vi.fn(),
    };
    mockProgressionService = { updatePhaseGate: vi.fn() };
    mockActivityService = { record: vi.fn() };
    mockReviewService = {
      recordRating: vi.fn(async () => {
        sequence.push("review-write");
        return {};
      }),
    };

    quizService = new QuizService(
      mockRepository,
      mockProgressionService,
      mockActivityService,
      mockReviewService,
    );
  });

  it("persists valid failedItemType/failedItemId on the answer row", async () => {
    await quizService.submitAnswer("att-1", {
      ...BASE_ANSWER,
      correctTone: 2, // correct answer
      failedItemType: "word",
      failedItemId: "w_00001",
    });

    const created = mockRepository.createQuizAttemptAnswer.mock.calls[0][0];
    expect(created).toMatchObject({
      attemptId: "att-1",
      correct: true,
      failedItemType: "word",
      failedItemId: "w_00001",
    });
  });

  it.each(["grammar", "unknown", "pinyin", "", 42])(
    "rejects invalid failedItemType %j before writing",
    async (failedItemType) => {
      await expect(
        quizService.submitAnswer("att-1", {
          ...BASE_ANSWER,
          failedItemType: failedItemType as never,
          failedItemId: "w_00001",
        }),
      ).rejects.toThrow("Failed to validate quiz answer");

      expect(mockRepository.createQuizAttemptAnswer).not.toHaveBeenCalled();
      expect(mockReviewService.recordRating).not.toHaveBeenCalled();
    },
  );

  it.each([
    { failedItemType: "word" },
    { failedItemId: "w_00001" },
    { failedItemType: "word", failedItemId: "   " },
    { failedItemType: "word", failedItemId: 42 },
  ])("rejects half/invalid pair %j before writing", async (fields) => {
    await expect(
      quizService.submitAnswer("att-1", { ...BASE_ANSWER, ...fields } as never),
    ).rejects.toThrow("Failed to validate quiz answer");

    expect(mockRepository.createQuizAttemptAnswer).not.toHaveBeenCalled();
  });

  it("throws QuizAnswerValidationError for a service-level validation failure (F4)", async () => {
    const err = await quizService
      .submitAnswer("att-1", { ...BASE_ANSWER, failedItemType: "grammar" } as never)
      .then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

    expect(err).toBeInstanceOf(QuizAnswerValidationError);
    expect((err as Error).message).toBe("Failed to validate quiz answer");
  });

  it("legacy payload (fields absent) writes the unchanged shape and creates no review", async () => {
    await quizService.submitAnswer("att-1", BASE_ANSWER);

    const created = mockRepository.createQuizAttemptAnswer.mock.calls[0][0];
    expect(Object.keys(created).sort()).toEqual(
      [
        "attemptId",
        "category",
        "correct",
        "correctPinyin",
        "correctTone",
        "pinyinInput",
        "questionIndex",
        "selectedTone",
      ].sort(),
    );
    expect(created).not.toHaveProperty("failedItemType");
    expect(created).not.toHaveProperty("failedItemId");
    expect(mockReviewService.recordRating).not.toHaveBeenCalled();
  });

  it("treats explicit null hints as legacy (no columns, no review write)", async () => {
    await quizService.submitAnswer("att-1", {
      ...BASE_ANSWER,
      failedItemType: null,
      failedItemId: null,
    });

    const created = mockRepository.createQuizAttemptAnswer.mock.calls[0][0];
    expect(created).not.toHaveProperty("failedItemType");
    expect(mockReviewService.recordRating).not.toHaveBeenCalled();
  });

  it("correct answer with hints stores the columns only and creates no review item", async () => {
    await quizService.submitAnswer("att-1", {
      ...BASE_ANSWER,
      correctPinyin: "ni",
      correctTone: 2,
      failedItemType: "tone-syllable",
      failedItemId: "2",
    });

    const created = mockRepository.createQuizAttemptAnswer.mock.calls[0][0];
    expect(created.correct).toBe(true);
    expect(created.failedItemType).toBe("tone-syllable");
    expect(created.failedItemId).toBe("2");
    expect(mockReviewService.recordRating).not.toHaveBeenCalled();
  });

  it("failed answer with hints records again + quiz_failure for the attempt owner after the write", async () => {
    const result = await quizService.submitAnswer("att-1", {
      ...BASE_ANSWER,
      failedItemType: "word",
      failedItemId: "w_00001",
    });

    expect(result).toMatchObject({ correct: false });
    expect(mockReviewService.recordRating).toHaveBeenCalledTimes(1);
    // F3: a word failure seeds the digital_recognition dimension the word
    // review queue reads.
    expect(mockReviewService.recordRating).toHaveBeenCalledWith("user-1", {
      itemType: "word",
      itemId: "w_00001",
      rating: "again",
      source: "quiz_failure",
      skillDimension: "digital_recognition",
    });
    expect(sequence).toEqual(["answer-write", "review-write"]);
  });

  it.each(["pinyin-syllable", "tone-syllable", "radical", "character-radical"])(
    "failed %s answer keeps the legacy null dimension (no skillDimension sent)",
    async (failedItemType) => {
      await quizService.submitAnswer("att-1", {
        ...BASE_ANSWER,
        failedItemType,
        failedItemId: "item-1",
      });

      expect(mockReviewService.recordRating).toHaveBeenCalledWith("user-1", {
        itemType: failedItemType,
        itemId: "item-1",
        rating: "again",
        source: "quiz_failure",
      });
      expect(mockReviewService.recordRating.mock.calls[0][1]).not.toHaveProperty("skillDimension");
    },
  );

  it("accepts an answer when the caller owns the attempt (F1)", async () => {
    const result = await quizService.submitAnswer(
      "att-1",
      { ...BASE_ANSWER, failedItemType: "word", failedItemId: "w_00001" },
      "user-1",
    );

    expect(result).toMatchObject({ correct: false });
    // Owner resolved by the pre-write check and reused for the review seeding.
    expect(mockRepository.findQuizAttemptById).toHaveBeenCalledTimes(1);
    expect(mockReviewService.recordRating).toHaveBeenCalledWith("user-1", {
      itemType: "word",
      itemId: "w_00001",
      rating: "again",
      source: "quiz_failure",
      skillDimension: "digital_recognition",
    });
  });

  it("rejects a foreign caller before writing the answer or seeding review (F1 IDOR)", async () => {
    const err = await quizService
      .submitAnswer(
        "att-1",
        { ...BASE_ANSWER, failedItemType: "word", failedItemId: "w_00001" },
        "another-user",
      )
      .then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

    expect(err).toBeInstanceOf(QuizAttemptForbiddenError);
    expect(mockRepository.createQuizAttemptAnswer).not.toHaveBeenCalled();
    expect(mockReviewService.recordRating).not.toHaveBeenCalled();
  });

  it("rejects a missing attempt before writing the answer (F1)", async () => {
    mockRepository.findQuizAttemptById.mockResolvedValue(null);

    await expect(
      quizService.submitAnswer("missing-att", BASE_ANSWER, "user-1"),
    ).rejects.toBeInstanceOf(QuizAttemptNotFoundError);

    expect(mockRepository.createQuizAttemptAnswer).not.toHaveBeenCalled();
    expect(mockReviewService.recordRating).not.toHaveBeenCalled();
  });

  describe("completeQuizAttempt ownership (Story 35-11 review fix r3)", () => {
    it("rejects a foreign caller before completing or touching the phase gate", async () => {
      mockRepository.findQuizAttemptById.mockResolvedValue({
        id: "att-1",
        userId: "user-1",
        quizType: "comprehension",
        phase: 3,
      });

      await expect(
        quizService.completeQuizAttempt("att-1", undefined, "another-user"),
      ).rejects.toBeInstanceOf(QuizAttemptForbiddenError);

      expect(mockRepository.findQuizAttemptAnswers).not.toHaveBeenCalled();
      expect(mockRepository.completeQuizAttempt).not.toHaveBeenCalled();
      expect(mockProgressionService.updatePhaseGate).not.toHaveBeenCalled();
    });

    it("rejects a missing attempt for an authenticated caller with QuizAttemptNotFoundError", async () => {
      mockRepository.findQuizAttemptById.mockResolvedValue(null);

      await expect(
        quizService.completeQuizAttempt("missing-att", undefined, "user-1"),
      ).rejects.toBeInstanceOf(QuizAttemptNotFoundError);

      expect(mockRepository.completeQuizAttempt).not.toHaveBeenCalled();
      expect(mockProgressionService.updatePhaseGate).not.toHaveBeenCalled();
    });

    it("completes the attempt when the caller owns it", async () => {
      mockRepository.findQuizAttemptById.mockResolvedValue({
        id: "att-1",
        userId: "user-1",
        quizType: "audio-to-pinyin-tone",
        phase: 1,
      });
      mockRepository.findQuizAttemptAnswers.mockResolvedValue([
        { id: "a0", questionIndex: 0, correct: true, category: "pinyin" },
      ]);
      mockRepository.completeQuizAttempt.mockResolvedValue({ id: "att-1" });

      const result = await quizService.completeQuizAttempt("att-1", 1200, "user-1");

      expect(result.passed).toBe(true);
      expect(mockRepository.completeQuizAttempt).toHaveBeenCalledTimes(1);
    });

    it("keeps the legacy no-caller path (direct service call) completing the attempt", async () => {
      mockRepository.findQuizAttemptById.mockResolvedValue({
        id: "att-1",
        userId: "user-1",
        quizType: "audio-to-pinyin-tone",
        phase: 1,
      });
      mockRepository.findQuizAttemptAnswers.mockResolvedValue([
        { id: "a0", questionIndex: 0, correct: true, category: "pinyin" },
      ]);
      mockRepository.completeQuizAttempt.mockResolvedValue({ id: "att-1" });

      const result = await quizService.completeQuizAttempt("att-1");

      expect(result.passed).toBe(true);
      expect(mockRepository.completeQuizAttempt).toHaveBeenCalledTimes(1);
    });
  });

  it("failed answer without hints records no review rating", async () => {
    await quizService.submitAnswer("att-1", BASE_ANSWER);

    expect(mockReviewService.recordRating).not.toHaveBeenCalled();
  });

  it("still returns the answer when the review write rejects (fail-soft)", async () => {
    mockReviewService.recordRating.mockRejectedValue(new Error("review down"));

    const result = await quizService.submitAnswer("att-1", {
      ...BASE_ANSWER,
      failedItemType: "word",
      failedItemId: "w_00001",
    });

    expect(result).toMatchObject({ id: "ans-1", correct: false });
  });

  it("skips the review write when the attempt owner cannot be resolved", async () => {
    mockRepository.findQuizAttemptById.mockResolvedValue(null);

    const result = await quizService.submitAnswer("att-1", {
      ...BASE_ANSWER,
      failedItemType: "word",
      failedItemId: "w_00001",
    });

    expect(result).toMatchObject({ correct: false });
    expect(mockReviewService.recordRating).not.toHaveBeenCalled();
  });
});
