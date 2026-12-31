/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/ExamAttemptService.test.ts
 * @description Story 46-5 persistence rules (a failed write is retryable), and Story 55-5: one
 *   submit is one sitting (shared id and time, misses per part), history pages whole sittings,
 *   and one past exam is read by its own id.
 */
import { describe, it, expect, vi } from "vitest";
import { ExamAttemptService } from "../ExamAttemptService.js";
import type {
  ExamAttemptStore,
  ExamAttemptView,
  MockItemResult,
  MockScore,
} from "../../types/index.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const results: MockItemResult[] = [
  {
    itemId: "listening:w1",
    part: "listening",
    topic: "telling the time",
    correct: false,
    selectedOptionId: "b",
    correctOptionId: "a",
  },
  {
    itemId: "listening:w2",
    part: "listening",
    topic: null,
    correct: true,
    selectedOptionId: "a",
    correctOptionId: "a",
  },
  {
    itemId: "reading:w3",
    part: "reading",
    topic: "measure words",
    correct: false,
    selectedOptionId: null,
    correctOptionId: "c",
  },
];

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
  results,
};

function row(overrides: Partial<ExamAttemptView> & Pick<ExamAttemptView, "id">): ExamAttemptView {
  return {
    level: 2,
    part: "listening",
    score: 10,
    total: 20,
    scaledScore: 50,
    completedAt: "2026-12-30T10:00:00.000Z",
    sittingId: null,
    misses: null,
    ...overrides,
  };
}

/** A store whose `listByUser` returns `rows` (newest first) and honours `take` like Prisma. */
function storeOf(rows: ExamAttemptView[]): ExamAttemptStore & {
  listByUser: ReturnType<typeof vi.fn>;
} {
  return {
    create: vi.fn(async () => undefined),
    listByUser: vi.fn(async (_userId: string, query: { take: number }) =>
      rows.slice(0, query.take),
    ),
    listBySitting: vi.fn(async (_userId: string, key: string) =>
      rows.filter((candidate) => (candidate.sittingId ?? candidate.id) === key),
    ),
  };
}

describe("ExamAttemptService.record (Story 46-5, 55-5)", () => {
  it("stores one row per part, sharing one sitting id and completion time", async () => {
    const store = storeOf([]);
    const service = new ExamAttemptService(store);
    expect(await service.record("u1", score)).toEqual({ saved: true, retryable: false });
    expect(store.create).toHaveBeenCalledTimes(2);
    const [first, second] = (store.create as ReturnType<typeof vi.fn>).mock.calls.map(
      (call) => call[0] as { sittingId: string; completedAt: Date },
    );
    expect(first?.sittingId).toEqual(expect.any(String));
    expect(second?.sittingId).toBe(first?.sittingId);
    expect(second?.completedAt).toBe(first?.completedAt);
    expect(first?.completedAt).toBeInstanceOf(Date);
  });

  it("keeps each part's misses with their topic and answers", async () => {
    const store = storeOf([]);
    await new ExamAttemptService(store).record("u1", score);
    const calls = (store.create as ReturnType<typeof vi.fn>).mock.calls.map(
      (call) => call[0] as { part: string; score: number; total: number; misses: unknown },
    );
    const listening = calls.find((call) => call.part === "listening");
    const reading = calls.find((call) => call.part === "reading");
    expect(listening).toMatchObject({ score: 15, total: 20 });
    expect(listening?.misses).toEqual([
      {
        itemId: "listening:w1",
        topic: "telling the time",
        selectedOptionId: "b",
        correctOptionId: "a",
      },
    ]);
    expect(reading?.misses).toEqual([
      {
        itemId: "reading:w3",
        topic: "measure words",
        selectedOptionId: null,
        correctOptionId: "c",
      },
    ]);
  });

  it("reports a failed write as retryable instead of throwing", async () => {
    const store = storeOf([]);
    store.create = vi.fn().mockRejectedValue(new Error("db"));
    expect(await new ExamAttemptService(store).record("u1", score)).toEqual({
      saved: false,
      retryable: true,
    });
  });
});

describe("ExamAttemptService.history (Story 55-5)", () => {
  it("reads (limit + 1) * parts rows and groups them into whole-mock sittings", async () => {
    const store = storeOf([
      row({
        id: "r1",
        part: "listening",
        sittingId: "s1",
        score: 15,
        completedAt: "2026-12-30T10:00:00.000Z",
      }),
      row({
        id: "r2",
        part: "reading",
        sittingId: "s1",
        score: 12,
        completedAt: "2026-12-30T10:00:00.000Z",
      }),
    ]);
    const page = await new ExamAttemptService(store).history("u1", { limit: 10 });
    expect(store.listByUser).toHaveBeenCalledWith("u1", { take: 22, before: undefined });
    expect(page.sittings).toHaveLength(1);
    expect(page.sittings[0]).toMatchObject({
      sittingId: "s1",
      complete: true,
      total: 40,
      correct: 27,
      scaledScore: 68,
      passed: true,
    });
    expect(page.rows.map((r) => r.id)).toEqual(["r1", "r2"]);
    expect(page.nextCursor).toBeNull();
  });

  it("returns at most `limit` sittings and a cursor when a further sitting exists", async () => {
    const store = storeOf([
      row({ id: "a1", sittingId: "sA", completedAt: "2026-12-30T12:00:00.000Z" }),
      row({ id: "a2", part: "reading", sittingId: "sA", completedAt: "2026-12-30T12:00:00.000Z" }),
      row({ id: "b1", sittingId: "sB", completedAt: "2026-12-30T11:00:00.000Z" }),
      row({ id: "b2", part: "reading", sittingId: "sB", completedAt: "2026-12-30T11:00:00.000Z" }),
      row({ id: "c1", sittingId: "sC", completedAt: "2026-12-30T10:00:00.000Z" }),
      row({ id: "c2", part: "reading", sittingId: "sC", completedAt: "2026-12-30T10:00:00.000Z" }),
    ]);
    const page = await new ExamAttemptService(store).history("u1", { limit: 2 });
    expect(page.sittings.map((s) => s.sittingId)).toEqual(["sA", "sB"]);
    expect(page.rows.map((r) => r.id)).toEqual(["a1", "a2", "b1", "b2"]);
    expect(page.nextCursor).toBe("2026-12-30T11:00:00.000Z");
  });

  it("passes the cursor through as `before` for the next page", async () => {
    const store = storeOf([]);
    const before = new Date("2026-12-30T11:00:00.000Z");
    await new ExamAttemptService(store).history("u1", { limit: 2, before });
    expect(store.listByUser).toHaveBeenCalledWith("u1", { take: 6, before });
  });

  it("shows a legacy single-part row as an incomplete sitting with no pass or fail", async () => {
    const store = storeOf([
      row({ id: "legacy", score: 16, completedAt: "2026-12-01T10:00:00.000Z" }),
    ]);
    const page = await new ExamAttemptService(store).history("u1", { limit: 10 });
    expect(page.sittings[0]).toMatchObject({ sittingId: "legacy", complete: false, passed: null });
    expect(page.sittings[0]?.parts[0]?.misses).toBeNull();
  });
});

describe("ExamAttemptService.sitting (Story 55-5)", () => {
  it("returns one past exam as a whole mock", async () => {
    const store = storeOf([
      row({ id: "r1", part: "listening", sittingId: "s9", score: 18, total: 20, scaledScore: 90 }),
      row({ id: "r2", part: "reading", sittingId: "s9", score: 17, total: 20, scaledScore: 85 }),
    ]);
    const sitting = await new ExamAttemptService(store).sitting("u1", "s9");
    expect(store.listBySitting).toHaveBeenCalledWith("u1", "s9");
    expect(sitting).toMatchObject({
      sittingId: "s9",
      complete: true,
      total: 40,
      correct: 35,
      scaledScore: 88,
      passed: true,
    });
  });

  it("returns null when the learner has no sitting with that id", async () => {
    expect(await new ExamAttemptService(storeOf([])).sitting("u1", "missing")).toBeNull();
  });
});
