/**
 * @file apps/backend/src/modules/quiz/services/__tests__/comprehension-grading.test.ts
 * @description Unit tests for server-side comprehension grading
 * (Epic 35 / Story 35-11, D9):
 *  - a typed answer is graded against the server-generated question's
 *    `acceptedAnswers`, never the client-supplied `correctPinyin`;
 *  - persisted in the existing columns: typed text → `pinyinInput`, expected
 *    answer → `correctPinyin`, tones 0, `category = "comprehension"`;
 *  - review fix (r3): comprehension grading fails closed when the attempt has
 *    no `passageId`, when `questionIndex` is out of range/non-integer, or when
 *    the question cannot be re-derived; choice questions are graded against
 *    the server answer too;
 *  - review fix (r3): comprehension attempts are scored against the
 *    strategy's `questionCount`, so partial answers cannot pass the gate.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// The strategy barrel imports Prisma-backed strategies — mock the Prisma
// client module so importing QuizService never touches a real DB.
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

import { QuizService } from "../QuizService.js";
import { comprehensionQuizStrategy } from "../../strategies/ComprehensionQuizStrategy.js";
import { QuizAnswerValidationError } from "../../types/index.js";
import type { ComprehensionPassage } from "../../types/index.js";

const PASSAGE: ComprehensionPassage = {
  id: "p_comp_fixture",
  content: {
    sentences: [
      { index: 0, text: "我是学生。" },
      { index: 1, text: "他是老师。" },
      { index: 2, text: "我们去学校。" },
      { index: 3, text: "她在家里。" },
      { index: 4, text: "今天天气很好。" },
    ],
  },
};

// A passage whose only sentence yields no extractable element → the typed
// question is the transcription fallback. The sentence contains a full-width
// space so the normalisation path (NFKC + collapse) is exercised end-to-end.
const FALLBACK_PASSAGE: ComprehensionPassage = {
  id: "p_comp_fallback",
  content: {
    sentences: [{ index: 0, text: "A　B" }],
  },
};

describe("QuizService — typed comprehension server-side grading (Story 35-11)", () => {
  let quizService: QuizService;
  let mockRepository: any;
  let mockProgressionService: any;
  let mockActivityService: any;
  let mockReviewService: any;

  beforeEach(() => {
    vi.clearAllMocks();

    mockRepository = {
      createQuizAttempt: vi.fn(),
      createQuizAttemptAnswer: vi.fn((data: Record<string, unknown>) => ({ id: "ans-1", ...data })),
      findQuizAttemptAnswers: vi.fn(),
      findQuizAttemptById: vi.fn().mockResolvedValue({
        id: "att-comp-1",
        userId: "user-1",
        quizType: "comprehension",
        passageId: PASSAGE.id,
      }),
      completeQuizAttempt: vi.fn(),
      findQuizAttemptsByUser: vi.fn(),
      findQuizAttemptByUserAndType: vi.fn(),
      findPassageById: vi.fn().mockImplementation(async (id: string) => {
        if (id === PASSAGE.id) return PASSAGE;
        if (id === FALLBACK_PASSAGE.id) return FALLBACK_PASSAGE;
        return null;
      }),
    };
    mockProgressionService = { updatePhaseGate: vi.fn().mockResolvedValue({}) };
    mockActivityService = { record: vi.fn() };
    mockReviewService = { recordRating: vi.fn().mockResolvedValue({}) };

    quizService = new QuizService(
      mockRepository,
      mockProgressionService,
      mockActivityService,
      mockReviewService,
    );
  });

  it("grades a typed answer against the strategy's acceptedAnswers and persists the existing columns", async () => {
    const questions = await comprehensionQuizStrategy.generateQuestions(undefined, PASSAGE);
    const typedIndex = questions.findIndex((q) => q.answerMode === "typed");
    const typedQuestion = questions[typedIndex];
    const accepted = typedQuestion.acceptedAnswers![0];

    await quizService.submitAnswer(
      "att-comp-1",
      {
        questionIndex: typedIndex,
        pinyinInput: `  ${accepted}  `,
        selectedTone: 3,
        // Client-supplied values must be ignored for a typed question.
        correctPinyin: "client-lies",
        correctTone: 4,
        category: "comprehension",
      },
      "user-1",
    );

    const created = mockRepository.createQuizAttemptAnswer.mock.calls[0][0];
    expect(created).toEqual({
      attemptId: "att-comp-1",
      questionIndex: typedIndex,
      pinyinInput: `  ${accepted}  `,
      selectedTone: 0,
      correctPinyin: accepted,
      correctTone: 0,
      correct: true,
      category: "comprehension",
    });
  });

  it("normalises NFKC + collapse spaces before matching (fallback transcription prompt)", async () => {
    mockRepository.findQuizAttemptById.mockResolvedValue({
      id: "att-comp-2",
      userId: "user-1",
      quizType: "comprehension",
      passageId: FALLBACK_PASSAGE.id,
    });

    const questions = await comprehensionQuizStrategy.generateQuestions(
      undefined,
      FALLBACK_PASSAGE,
    );
    const typedIndex = questions.findIndex((q) => q.answerMode === "typed");
    const typedQuestion = questions[typedIndex];

    expect(typedQuestion.acceptedAnswers).toEqual(["A B"]);

    await quizService.submitAnswer(
      "att-comp-2",
      {
        questionIndex: typedIndex,
        pinyinInput: "  A   B  ",
        selectedTone: 1,
        correctPinyin: "client-lies",
        correctTone: 2,
        category: "comprehension",
      },
      "user-1",
    );

    const created = mockRepository.createQuizAttemptAnswer.mock.calls[0][0];
    expect(created.correct).toBe(true);
    expect(created.correctPinyin).toBe("A B");
    expect(created.selectedTone).toBe(0);
    expect(created.correctTone).toBe(0);
    expect(created.category).toBe("comprehension");
  });

  it("grades a wrong typed answer as incorrect even when the client sends a matching correctPinyin", async () => {
    const questions = await comprehensionQuizStrategy.generateQuestions(undefined, PASSAGE);
    const typedIndex = questions.findIndex((q) => q.answerMode === "typed");
    const typedQuestion = questions[typedIndex];
    const expected = typedQuestion.acceptedAnswers![0];

    await quizService.submitAnswer(
      "att-comp-1",
      {
        questionIndex: typedIndex,
        pinyinInput: "错误答案",
        selectedTone: 0,
        // A legacy client could make the old comparison agree with itself.
        correctPinyin: "错误答案",
        correctTone: 0,
        category: "comprehension",
      },
      "user-1",
    );

    const created = mockRepository.createQuizAttemptAnswer.mock.calls[0][0];
    expect(created.correct).toBe(false);
    expect(created.correctPinyin).toBe(expected);
    expect(created.pinyinInput).toBe("错误答案");
    expect(created.category).toBe("comprehension");
  });

  it("grades a multiple-choice comprehension answer against the server answer (never client-supplied correctPinyin)", async () => {
    const questions = await comprehensionQuizStrategy.generateQuestions(undefined, PASSAGE);
    const mcIndex = questions.findIndex((q) => q.answerMode === "choice");
    const mcQuestion = questions[mcIndex];

    await quizService.submitAnswer(
      "att-comp-1",
      {
        questionIndex: mcIndex,
        pinyinInput: mcQuestion.correctAnswer,
        selectedTone: 0,
        correctPinyin: mcQuestion.correctAnswer,
        correctTone: 0,
        category: "comprehension",
      },
      "user-1",
    );

    const correctAnswer = mockRepository.createQuizAttemptAnswer.mock.calls[0][0];
    expect(correctAnswer.correct).toBe(true);
    expect(correctAnswer.correctPinyin).toBe(mcQuestion.correctAnswer);

    // A forged client payload (wrong choice + self-consistent correctPinyin)
    // must still be graded incorrect, and the persisted correctPinyin must be
    // the server answer.
    await quizService.submitAnswer(
      "att-comp-1",
      {
        questionIndex: mcIndex,
        pinyinInput: "forged-choice",
        selectedTone: 0,
        correctPinyin: "forged-choice",
        correctTone: 0,
        category: "comprehension",
      },
      "user-1",
    );

    const wrongAnswer = mockRepository.createQuizAttemptAnswer.mock.calls[1][0];
    expect(wrongAnswer.correct).toBe(false);
    expect(wrongAnswer.correctPinyin).toBe(mcQuestion.correctAnswer);
    expect(wrongAnswer.selectedTone).toBe(0);
    expect(wrongAnswer.correctTone).toBe(0);
  });

  it("fails closed with QuizAnswerValidationError when the comprehension attempt has no passageId", async () => {
    mockRepository.findQuizAttemptById.mockResolvedValue({
      id: "att-comp-1",
      userId: "user-1",
      quizType: "comprehension",
      passageId: null,
    });

    await expect(
      quizService.submitAnswer(
        "att-comp-1",
        {
          questionIndex: 0,
          pinyinInput: "我",
          selectedTone: 0,
          correctPinyin: "我",
          correctTone: 0,
          category: "comprehension",
        },
        "user-1",
      ),
    ).rejects.toBeInstanceOf(QuizAnswerValidationError);

    expect(mockRepository.createQuizAttemptAnswer).not.toHaveBeenCalled();
  });

  it("fails closed on an out-of-range questionIndex (e.g. 99) instead of falling through to client grading", async () => {
    await expect(
      quizService.submitAnswer(
        "att-comp-1",
        {
          questionIndex: 99,
          pinyinInput: "我",
          selectedTone: 0,
          correctPinyin: "我",
          correctTone: 0,
          category: "comprehension",
        },
        "user-1",
      ),
    ).rejects.toBeInstanceOf(QuizAnswerValidationError);

    expect(mockRepository.createQuizAttemptAnswer).not.toHaveBeenCalled();
  });

  it.each([-1, 1.5, Number.NaN, "4" as unknown as number])(
    "fails closed on a non-integer/negative questionIndex %j",
    async (questionIndex) => {
      await expect(
        quizService.submitAnswer(
          "att-comp-1",
          {
            questionIndex,
            pinyinInput: "我",
            selectedTone: 0,
            correctPinyin: "我",
            correctTone: 0,
            category: "comprehension",
          },
          "user-1",
        ),
      ).rejects.toBeInstanceOf(QuizAnswerValidationError);

      expect(mockRepository.createQuizAttemptAnswer).not.toHaveBeenCalled();
    },
  );

  it("fails closed when a comprehension attempt's answer carries a non-comprehension category and no passageId", async () => {
    mockRepository.findQuizAttemptById.mockResolvedValue({
      id: "att-comp-1",
      userId: "user-1",
      quizType: "comprehension",
      passageId: null,
    });

    await expect(
      quizService.submitAnswer(
        "att-comp-1",
        {
          questionIndex: 0,
          pinyinInput: "ni",
          selectedTone: 2,
          correctPinyin: "ni",
          correctTone: 2,
          category: "tones",
        },
        "user-1",
      ),
    ).rejects.toBeInstanceOf(QuizAnswerValidationError);

    expect(mockRepository.createQuizAttemptAnswer).not.toHaveBeenCalled();
  });

  it("fails closed when the attempt's linked passage cannot be loaded", async () => {
    mockRepository.findPassageById.mockResolvedValue(null);

    await expect(
      quizService.submitAnswer(
        "att-comp-1",
        {
          questionIndex: 4,
          pinyinInput: "我",
          selectedTone: 0,
          correctPinyin: "我",
          correctTone: 0,
          category: "comprehension",
        },
        "user-1",
      ),
    ).rejects.toThrow("Failed to load comprehension passage");

    expect(mockRepository.createQuizAttemptAnswer).not.toHaveBeenCalled();
  });

  it("generates comprehension questions from the linked passageId", async () => {
    const questions = (await quizService.generateQuestions(
      "comprehension",
      5,
      PASSAGE.id,
    )) as Array<{ answerMode?: string; acceptedAnswers?: string[] }>;

    expect(mockRepository.findPassageById).toHaveBeenCalledWith(PASSAGE.id);
    expect(questions).toHaveLength(5);
    expect(questions.some((q) => q.answerMode === "typed")).toBe(true);
  });

  it("rejects comprehension question generation when the passage is missing", async () => {
    await expect(quizService.generateQuestions("comprehension", 5, "missing")).rejects.toThrow(
      "Failed to generate comprehension questions from the passage",
    );
  });

  describe("completeQuizAttempt scoring (Story 35-11 review fix r3)", () => {
    function setupComprehensionAttempt(
      answers: Array<{ questionIndex: number; correct: boolean }>,
    ) {
      mockRepository.findQuizAttemptById.mockResolvedValue({
        id: "att-comp-1",
        userId: "user-1",
        quizType: "comprehension",
        phase: 3,
        passageId: PASSAGE.id,
        totalScore: 0,
        maxScore: 0,
      });
      mockRepository.findQuizAttemptAnswers.mockResolvedValue(
        answers.map((answer, i) => ({
          id: `ans-${i}`,
          category: "comprehension",
          ...answer,
        })),
      );
      mockRepository.completeQuizAttempt.mockImplementation(async (_id: string, data: unknown) => ({
        id: "att-comp-1",
        ...(data as Record<string, unknown>),
      }));
    }

    it.each([1, 2])(
      "scores %i correct answer(s) against the strategy questionCount (5) → cannot pass the 60% gate",
      async (correctCount) => {
        setupComprehensionAttempt(
          Array.from({ length: correctCount }, (_, i) => ({ questionIndex: i, correct: true })),
        );

        const result = await quizService.completeQuizAttempt("att-comp-1", undefined, "user-1");

        expect(result.maxScore).toBe(5);
        expect(result.totalScore).toBe(correctCount);
        expect(result.accuracy).toBe(correctCount / 5);
        expect(result.passed).toBe(false);
        expect(mockRepository.completeQuizAttempt).toHaveBeenCalledWith("att-comp-1", {
          totalScore: correctCount,
          maxScore: 5,
          passed: false,
        });
        expect(mockProgressionService.updatePhaseGate).not.toHaveBeenCalled();
      },
    );

    it("repeated answers for the same questionIndex cannot inflate the score", async () => {
      setupComprehensionAttempt([
        { questionIndex: 4, correct: true },
        { questionIndex: 4, correct: true },
        { questionIndex: 4, correct: true },
        { questionIndex: 4, correct: true },
      ]);

      const result = await quizService.completeQuizAttempt("att-comp-1", undefined, "user-1");

      expect(result.maxScore).toBe(5);
      expect(result.totalScore).toBe(1);
      expect(result.accuracy).toBe(0.2);
      expect(result.passed).toBe(false);
      expect(mockProgressionService.updatePhaseGate).not.toHaveBeenCalled();
    });

    it("answers outside the generated question range are ignored when scoring", async () => {
      setupComprehensionAttempt([
        { questionIndex: 0, correct: true },
        { questionIndex: 5, correct: true },
        { questionIndex: 99, correct: true },
      ]);

      const result = await quizService.completeQuizAttempt("att-comp-1", undefined, "user-1");

      expect(result.totalScore).toBe(1);
      expect(result.maxScore).toBe(5);
      expect(result.accuracy).toBe(0.2);
      expect(result.passed).toBe(false);
    });

    it("3 of 5 correct (0.6) still passes and advances the phase gate", async () => {
      setupComprehensionAttempt([
        { questionIndex: 0, correct: true },
        { questionIndex: 1, correct: true },
        { questionIndex: 2, correct: true },
        { questionIndex: 3, correct: false },
      ]);

      const result = await quizService.completeQuizAttempt("att-comp-1", undefined, "user-1");

      expect(result.maxScore).toBe(5);
      expect(result.totalScore).toBe(3);
      expect(result.accuracy).toBe(0.6);
      expect(result.passed).toBe(true);
      expect(mockProgressionService.updatePhaseGate).toHaveBeenCalledWith("user-1", {
        phase: 3,
        passed: true,
        gateCriteria: "quiz",
      });
    });

    it("getComprehensionQuizResult never divides by a denominator smaller than questionCount", async () => {
      mockRepository.findQuizAttemptByUserAndType.mockResolvedValue({
        id: "att-comp-1",
        userId: "user-1",
        quizType: "comprehension",
        passageId: PASSAGE.id,
        totalScore: 1,
        maxScore: 1,
      });

      const result = await quizService.getComprehensionQuizResult("user-1", PASSAGE.id!);

      expect(result).toEqual({ score: 0.2 });
    });
  });
});
