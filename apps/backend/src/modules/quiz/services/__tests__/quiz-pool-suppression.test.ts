/**
 * @file apps/backend/src/modules/quiz/services/__tests__/quiz-pool-suppression.test.ts
 * @description Epic 38 / Story 38-3: the quiz pool holds no writing format for
 * `fast_casual`. No registered format writes the handwriting dimension today
 * (asserted below); a format that declares it is refused for `fast_casual` and
 * served to `standard_hsk`, a learner without a track, and a guest.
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
import { HandwritingSuppressedError } from "../../../review/index.js";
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

describe("quiz pool write suppression (Story 38-3)", () => {
  const getTrack = vi.fn();
  let service: QuizService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new QuizService(
      { findPassageById: vi.fn() } as never,
      { updatePhaseGate: vi.fn() },
      { record: vi.fn() } as never,
      { recordRating: vi.fn() },
      { getTrack },
    );
  });

  it("registers no format that writes the handwriting dimension today", () => {
    for (const type of getRegisteredTypes()) {
      expect(getStrategy(type)?.skillDimension).not.toBe(SKILL_DIMENSIONS.HANDWRITING);
    }
  });

  it("refuses a writing format for fast_casual", async () => {
    getTrack.mockResolvedValue("fast_casual");
    await expect(
      service.generateQuestions("handwriting-test-format", 10, undefined, "user-1"),
    ).rejects.toBeInstanceOf(HandwritingSuppressedError);
    expect(writingStrategy.generateQuestions).not.toHaveBeenCalled();
  });

  it.each(["standard_hsk", null])("serves a writing format to a %s learner", async (track) => {
    getTrack.mockResolvedValue(track);
    await expect(
      service.generateQuestions("handwriting-test-format", 10, undefined, "user-1"),
    ).resolves.toEqual(writingQuestions);
  });

  it("serves a guest without a track lookup", async () => {
    await expect(service.generateQuestions("handwriting-test-format", 10)).resolves.toEqual(
      writingQuestions,
    );
    expect(getTrack).not.toHaveBeenCalled();
  });
});
