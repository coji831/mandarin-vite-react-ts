/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/ExamAttemptService.test.ts
 * @description Story 46-5: persistence rules of `ExamAttemptService` (user writes, guest skips,
 *   failed write is retryable).
 */
import { describe, it, expect, vi } from "vitest";
import { ExamAttemptService } from "../ExamAttemptService.js";
import type { MockScore } from "../../types/index.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const score: MockScore = {
  mockId: "m",
  level: 2,
  part: "listening",
  seed: 1,
  total: 20,
  correct: 15,
  unanswered: 2,
  scaledScore: 75,
  results: [],
};

describe("ExamAttemptService", () => {
  it("stores the correct count and total for a user", async () => {
    const create = vi.fn(async () => undefined);
    const service = new ExamAttemptService({ create, listByUser: vi.fn() });
    expect(await service.record("u1", score)).toEqual({ saved: true, retryable: false });
    expect(create).toHaveBeenCalledWith({
      userId: "u1",
      level: 2,
      part: "listening",
      score: 15,
      total: 20,
    });
  });

  it("reports a failed write as retryable instead of throwing", async () => {
    const service = new ExamAttemptService({
      create: vi.fn().mockRejectedValue(new Error("db")),
      listByUser: vi.fn(),
    });
    expect(await service.record("u1", score)).toEqual({ saved: false, retryable: true });
  });

  it("lists history with the page limit", async () => {
    const listByUser = vi.fn(async () => []);
    await new ExamAttemptService({ create: vi.fn(), listByUser }).history("u1");
    expect(listByUser).toHaveBeenCalledWith("u1", 50);
  });
});
