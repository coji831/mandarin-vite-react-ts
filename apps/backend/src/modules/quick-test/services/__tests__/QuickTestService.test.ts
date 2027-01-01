/**
 * @file apps/backend/src/modules/quick-test/services/__tests__/QuickTestService.test.ts
 * @description Unit tests for `QuickTestService` (Epic 55 / Story 55-6): grading marks only the correct answers, the
 *   answers must cover each question once with an option that exists, the public question list carries no answer key,
 *   and undo reverses only the latest submit. The store is a fake.
 */
import { describe, it, expect, vi } from "vitest";
import { QuickTestService } from "../QuickTestService.js";
import {
  QuickTestInputError,
  QuickTestNothingToUndoError,
  type QuickTestQuestionRecord,
  type QuickTestStore,
  type QuickTestSubmitRecord,
} from "../../types/quick-test.js";

const QUESTIONS: QuickTestQuestionRecord[] = [
  {
    id: "qt-01",
    position: 1,
    wordId: "w-1",
    chinese: "八",
    pinyin: "ba1",
    options: [
      { id: "a", meaning: "to fly" },
      { id: "b", meaning: "eight" },
    ],
    correctOptionId: "b",
  },
  {
    id: "qt-02",
    position: 2,
    wordId: "w-2",
    chinese: "冷",
    pinyin: "leng3",
    options: [
      { id: "a", meaning: "cold" },
      { id: "b", meaning: "thirsty" },
    ],
    correctOptionId: "a",
  },
];

function fakeStore(latest: QuickTestSubmitRecord | null = null): QuickTestStore & {
  recordSubmit: ReturnType<typeof vi.fn>;
  undoSubmit: ReturnType<typeof vi.fn>;
} {
  return {
    listQuestions: vi.fn(async () => QUESTIONS),
    recordSubmit: vi.fn(async (_userId: string, wordIds: readonly string[]) => ({
      id: "sub-1",
      marks: wordIds.map((wordId) => ({ wordId, created: true })),
      undone: false,
    })),
    findLatestSubmit: vi.fn(async () => latest),
    undoSubmit: vi.fn(async () => undefined),
  };
}

describe("QuickTestService (Story 55-6)", () => {
  it("lists the questions without the answer key", async () => {
    const data = await new QuickTestService(fakeStore()).listQuestions();
    expect(data.questions).toHaveLength(2);
    for (const question of data.questions) {
      expect(question).not.toHaveProperty("correctOptionId");
      expect(question).not.toHaveProperty("wordId");
    }
  });

  it("marks only the words answered correctly", async () => {
    const store = fakeStore();
    const result = await new QuickTestService(store).submit("u1", [
      { questionId: "qt-01", optionId: "b" },
      { questionId: "qt-02", optionId: "b" },
    ]);
    expect(result).toEqual({ submitId: "sub-1", total: 2, markedWordIds: ["w-1"] });
    expect(store.recordSubmit).toHaveBeenCalledWith("u1", ["w-1"]);
  });

  it("rejects an answer for an unknown question", async () => {
    await expect(
      new QuickTestService(fakeStore()).submit("u1", [
        { questionId: "qt-99", optionId: "a" },
        { questionId: "qt-02", optionId: "a" },
      ]),
    ).rejects.toBeInstanceOf(QuickTestInputError);
  });

  it("rejects a question answered twice", async () => {
    await expect(
      new QuickTestService(fakeStore()).submit("u1", [
        { questionId: "qt-01", optionId: "b" },
        { questionId: "qt-01", optionId: "a" },
      ]),
    ).rejects.toThrow("answered twice");
  });

  it("rejects an option that is not on its question", async () => {
    await expect(
      new QuickTestService(fakeStore()).submit("u1", [
        { questionId: "qt-01", optionId: "z" },
        { questionId: "qt-02", optionId: "a" },
      ]),
    ).rejects.toThrow("is not on question qt-01");
  });

  it("rejects a submit that leaves a question unanswered and writes nothing", async () => {
    const store = fakeStore();
    await expect(
      new QuickTestService(store).submit("u1", [{ questionId: "qt-01", optionId: "b" }]),
    ).rejects.toThrow("expected 2 answers, received 1");
    expect(store.recordSubmit).not.toHaveBeenCalled();
  });

  it("undoes the latest submit", async () => {
    const store = fakeStore({
      id: "sub-1",
      marks: [{ wordId: "w-1", created: true }],
      undone: false,
    });
    const result = await new QuickTestService(store).undoLast("u1");
    expect(result).toEqual({ submitId: "sub-1", unmarkedWordIds: ["w-1"] });
    expect(store.undoSubmit).toHaveBeenCalledWith("u1", expect.objectContaining({ id: "sub-1" }));
  });

  it("refuses an undo when the latest submit is already undone", async () => {
    const store = fakeStore({ id: "sub-1", marks: [], undone: true });
    await expect(new QuickTestService(store).undoLast("u1")).rejects.toBeInstanceOf(
      QuickTestNothingToUndoError,
    );
    expect(store.undoSubmit).not.toHaveBeenCalled();
  });

  it("refuses an undo when there is no submit", async () => {
    await expect(new QuickTestService(fakeStore(null)).undoLast("u1")).rejects.toThrow(
      "Failed to undo quick test: no submit to undo",
    );
  });

  it("rejects an empty user id before the store is reached", async () => {
    const store = fakeStore();
    await expect(new QuickTestService(store).submit("", [])).rejects.toThrow("userId is required");
    expect(store.listQuestions).not.toHaveBeenCalled();
  });
});

describe("QuickTestService.lastSubmit (Story 55-6)", () => {
  const marks = [
    { wordId: "w-1", created: true },
    { wordId: "w-2", created: false },
  ];

  it("counts the marks an undo would reverse", async () => {
    const store = fakeStore({ id: "sub-1", marks, undone: false });
    await expect(new QuickTestService(store).lastSubmit("u-1")).resolves.toEqual({
      markedCount: 2,
    });
  });

  it("is 0 when there is no submit or the last one is undone", async () => {
    await expect(new QuickTestService(fakeStore()).lastSubmit("u-1")).resolves.toEqual({
      markedCount: 0,
    });
    const undone = fakeStore({ id: "sub-1", marks, undone: true });
    await expect(new QuickTestService(undone).lastSubmit("u-1")).resolves.toEqual({
      markedCount: 0,
    });
  });
});
