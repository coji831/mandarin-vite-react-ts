/**
 * @file apps/backend/src/modules/quiz/services/__tests__/quiz-pool-writing-open.test.ts
 * @description Epic 52 / Story 52-1: the quiz pool serves a writing format to
 * every learner, `fast_casual` included. The writing refusal (Epic 38 / Story
 * 38-3) is removed. No registered format writes the handwriting dimension
 * today (asserted below); a format that declares it is served to all callers.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { SKILL_DIMENSIONS } from "@mandarin/shared-constants";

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
import { getRegisteredTypes, getStrategy } from "../../strategies/index.js";
import type { QuizStrategy } from "../../types/index.js";

const writingQuestions = [{ id: "w1" }, { id: "w2" }];
const writingStrategy: QuizStrategy = {
  type: "handwriting-test-format",
  questionCount: 2,
  passThreshold: 0.8,
  skillDimension: SKILL_DIMENSIONS.HANDWRITING,
  generateQuestions: vi.fn(async () => writingQuestions),
};

vi.mock("../../strategies/index.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../strategies/index.js")>();
  return {
    ...actual,
    getStrategy: vi.fn((type: string) =>
      type === "handwriting-test-format" ? writingStrategy : actual.getStrategy(type),
    ),
  };
});

describe("quiz pool writing format is open (Story 52-1)", () => {
  let service: QuizService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new QuizService(
      { findPassageById: vi.fn() } as never,
      { updatePhaseGate: vi.fn() },
      { record: vi.fn() } as never,
      { recordRating: vi.fn() },
    );
  });

  it("registers no format that writes the handwriting dimension today", () => {
    for (const type of getRegisteredTypes()) {
      expect(getStrategy(type)?.skillDimension).not.toBe(SKILL_DIMENSIONS.HANDWRITING);
    }
  });

  it("serves a writing format to a fast_casual learner", async () => {
    await expect(service.generateQuestions("handwriting-test-format", 10)).resolves.toEqual(
      writingQuestions,
    );
    expect(writingStrategy.generateQuestions).toHaveBeenCalledTimes(1);
  });

  it("serves a writing format with the requested count applied", async () => {
    await expect(service.generateQuestions("handwriting-test-format", 1)).resolves.toEqual([
      writingQuestions[0],
    ]);
  });
});
