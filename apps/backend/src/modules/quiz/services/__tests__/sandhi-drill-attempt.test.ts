/**
 * @file apps/backend/src/modules/quiz/services/__tests__/sandhi-drill-attempt.test.ts
 * @description Epic 53 / Story 53-1: a finished sandhi drill is saved as one completed attempt with its score and total,
 *   records `quiz_completed`, and is refused when its score or total is out of range. The pass mark is 0.7 (owner
 *   decision). The repository, progression and activity services are fakes.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: {},
}));

import { QuizService, SANDHI_DRILL_PASS_THRESHOLD } from "../QuizService.js";
import { InvalidSandhiDrillResultError } from "../../types/quiz-errors.js";

describe("QuizService.createSandhiDrillAttempt (Epic 53 / Story 53-1)", () => {
  let quizService: QuizService;
  let repository: {
    createQuizAttempt: ReturnType<typeof vi.fn>;
    completeQuizAttempt: ReturnType<typeof vi.fn>;
  };
  let activity: { record: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    repository = {
      createQuizAttempt: vi.fn(async (data: Record<string, unknown>) => ({ id: "att-1", ...data })),
      completeQuizAttempt: vi.fn(async (id: string, data: Record<string, unknown>) => ({
        id,
        ...data,
      })),
    };
    activity = { record: vi.fn() };
    quizService = new QuizService(
      repository as never,
      { updatePhaseGate: vi.fn() } as never,
      activity as never,
      { recordRating: vi.fn() } as never,
    );
  });

  it("uses a 0.7 pass mark", () => {
    expect(SANDHI_DRILL_PASS_THRESHOLD).toBe(0.7);
  });

  it.each([
    ["total 0", { score: 0, total: 0 }],
    ["total above 100", { score: 1, total: 101 }],
    ["score below 0", { score: -1, total: 5 }],
    ["score above total", { score: 6, total: 5 }],
    ["fractional score", { score: 2.5, total: 5 }],
    ["fractional total", { score: 2, total: 5.5 }],
  ])("refuses %s and writes nothing", async (_label, input) => {
    await expect(quizService.createSandhiDrillAttempt("u1", input)).rejects.toBeInstanceOf(
      InvalidSandhiDrillResultError,
    );
    expect(repository.createQuizAttempt).not.toHaveBeenCalled();
    expect(repository.completeQuizAttempt).not.toHaveBeenCalled();
    expect(activity.record).not.toHaveBeenCalled();
  });

  it("saves a completed sandhi-drill attempt with its score and total", async () => {
    const attempt = await quizService.createSandhiDrillAttempt("u1", {
      score: 8,
      total: 10,
      metadata: { ruleScores: { "3-3-sandhi": { correct: 8, total: 10 } } },
    });

    expect(repository.createQuizAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "u1", quizType: "sandhi-drill" }),
    );
    expect(repository.completeQuizAttempt).toHaveBeenCalledWith("att-1", {
      totalScore: 8,
      maxScore: 10,
      passed: true,
    });
    expect(attempt).toMatchObject({ id: "att-1", totalScore: 8, maxScore: 10, passed: true });
  });

  it("records quiz_completed with the drill's accuracy", async () => {
    await quizService.createSandhiDrillAttempt("u1", { score: 8, total: 10 });

    expect(activity.record).toHaveBeenCalledWith("u1", {
      type: "quiz_completed",
      payload: {
        quizType: "sandhi-drill",
        passed: true,
        totalScore: 8,
        maxScore: 10,
        accuracy: 0.8,
      },
    });
  });

  it("passes at exactly 70% and fails just below it", async () => {
    await quizService.createSandhiDrillAttempt("u1", { score: 7, total: 10 });
    await quizService.createSandhiDrillAttempt("u1", { score: 6, total: 10 });

    expect(repository.completeQuizAttempt).toHaveBeenNthCalledWith(1, "att-1", {
      totalScore: 7,
      maxScore: 10,
      passed: true,
    });
    expect(repository.completeQuizAttempt).toHaveBeenNthCalledWith(2, "att-1", {
      totalScore: 6,
      maxScore: 10,
      passed: false,
    });
  });

  it("accepts a zero score and a total of 100", async () => {
    await quizService.createSandhiDrillAttempt("u1", { score: 0, total: 1 });
    await quizService.createSandhiDrillAttempt("u1", { score: 100, total: 100 });

    expect(repository.completeQuizAttempt).toHaveBeenNthCalledWith(1, "att-1", {
      totalScore: 0,
      maxScore: 1,
      passed: false,
    });
    expect(repository.completeQuizAttempt).toHaveBeenNthCalledWith(2, "att-1", {
      totalScore: 100,
      maxScore: 100,
      passed: true,
    });
  });

  it("still saves when the activity event fails to record", async () => {
    activity.record.mockImplementation(() => {
      throw new Error("activity down");
    });

    await expect(
      quizService.createSandhiDrillAttempt("u1", { score: 7, total: 10 }),
    ).resolves.toMatchObject({ passed: true });
  });
});
