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
  seed: 1,
  total: 40,
  correct: 27,
  unanswered: 2,
  scaledScore: 68,
  parts: [
    { part: "listening", correct: 15, total: 20 },
    { part: "reading", correct: 12, total: 20 },
  ],
  results: [],
};

describe("ExamAttemptService", () => {
  it("stores one attempt per part of the mock for a user", async () => {
    const create = vi.fn(async () => undefined);
    const service = new ExamAttemptService({ create, listByUser: vi.fn() });
    expect(await service.record("u1", score)).toEqual({ saved: true, retryable: false });
    expect(create).toHaveBeenCalledTimes(2);
    expect(create).toHaveBeenCalledWith({
      userId: "u1",
      level: 2,
      part: "listening",
      score: 15,
      total: 20,
    });
    expect(create).toHaveBeenCalledWith({
      userId: "u1",
      level: 2,
      part: "reading",
      score: 12,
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
