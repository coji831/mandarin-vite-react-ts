// @vitest-environment node
/**
 * @file quizService.test.ts
 * @description Story 35-4 (AC5) — quiz-failure hints on `submitAnswer`.
 *
 * `failedItemType`/`failedItemId` are forwarded only when the question carries
 * a valid pair; legacy payloads (no hints) keep the exact prior body, and a
 * partial/invalid pair is dropped rather than sent for a 400.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

const mockApiClient = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock("shared/api", () => ({
  apiClient: mockApiClient,
}));

const { quizService } = await import("../quizService");
import type { SubmitAnswerPayload } from "../quizService";
import { QUIZ_FAILED_ITEM_TYPES } from "../../types";

const BASE_ANSWER: SubmitAnswerPayload = {
  questionIndex: 0,
  pinyinInput: "bo",
  selectedTone: 3,
  correctPinyin: "ba",
  correctTone: 1,
  category: "pinyin",
};

type PostCall = [string, Record<string, unknown>];

function lastPostBody(): Record<string, unknown> {
  const call = mockApiClient.post.mock.calls[0] as PostCall | undefined;
  expect(call).toBeDefined();
  return call![1];
}

describe("quizService.submitAnswer — quiz-failure hints (Story 35-4)", () => {
  beforeEach(() => {
    mockApiClient.get.mockReset();
    mockApiClient.post.mockReset();
    mockApiClient.post.mockResolvedValue({ data: { id: "answer-1", correct: false } });
  });

  it("omits failedItemType/failedItemId when the question carries no hints (legacy payload)", async () => {
    await quizService.submitAnswer("attempt-1", BASE_ANSWER);

    expect(mockApiClient.post).toHaveBeenCalledTimes(1);
    const [url] = mockApiClient.post.mock.calls[0] as PostCall;
    expect(url).toBe("/v1/quiz/attempts/attempt-1/answers");

    const body = lastPostBody();
    expect(body).toEqual(BASE_ANSWER);
    expect(body).not.toHaveProperty("failedItemType");
    expect(body).not.toHaveProperty("failedItemId");
  });

  it("forwards failedItemType/failedItemId when the question carries them", async () => {
    await quizService.submitAnswer("attempt-1", {
      ...BASE_ANSWER,
      failedItemType: "word",
      failedItemId: "w_00001",
    });

    const body = lastPostBody();
    expect(body).toEqual({
      ...BASE_ANSWER,
      failedItemType: "word",
      failedItemId: "w_00001",
    });
  });

  it.each(QUIZ_FAILED_ITEM_TYPES)(
    "forwards the canonical SRS item type %s",
    async (failedItemType) => {
      await quizService.submitAnswer("attempt-1", {
        ...BASE_ANSWER,
        failedItemType,
        failedItemId: "item-1",
      });

      const body = lastPostBody();
      expect(body.failedItemType).toBe(failedItemType);
      expect(body.failedItemId).toBe("item-1");
    },
  );

  it.each<[string, Partial<SubmitAnswerPayload>]>([
    ["a lone failedItemType", { failedItemType: "word" }],
    ["a lone failedItemId", { failedItemId: "w_00001" }],
    ["a blank failedItemId", { failedItemType: "word", failedItemId: "   " }],
    ["null hints", { failedItemType: null, failedItemId: null }],
    [
      "a non-canonical failedItemType",
      {
        failedItemType: "grammar" as unknown as SubmitAnswerPayload["failedItemType"],
        failedItemId: "g_1",
      },
    ],
  ])("omits the hints for %s (all-or-neither — never a 400 payload)", async (_label, hints) => {
    await quizService.submitAnswer("attempt-1", { ...BASE_ANSWER, ...hints });

    const body = lastPostBody();
    expect(body).toEqual(BASE_ANSWER);
    expect(body).not.toHaveProperty("failedItemType");
    expect(body).not.toHaveProperty("failedItemId");
  });
});

describe("quizService — passageId threading (Story 35-12)", () => {
  beforeEach(() => {
    mockApiClient.get.mockReset();
    mockApiClient.post.mockReset();
    mockApiClient.get.mockResolvedValue({ data: [] });
    mockApiClient.post.mockResolvedValue({ data: { id: "attempt-1" } });
  });

  it("passes passageId to GET /v1/quiz/questions for comprehension", async () => {
    await quizService.fetchQuestions("comprehension", 5, "passage-1");

    expect(mockApiClient.get).toHaveBeenCalledWith("/v1/quiz/questions", {
      params: { type: "comprehension", count: 5, passageId: "passage-1" },
    });
  });

  it("omits passageId from GET /v1/quiz/questions for other formats", async () => {
    await quizService.fetchQuestions("cloze", 10);

    expect(mockApiClient.get).toHaveBeenCalledWith("/v1/quiz/questions", {
      params: { type: "cloze", count: 10 },
    });
    const [, config] = mockApiClient.get.mock.calls[0] as [
      string,
      { params: Record<string, unknown> },
    ];
    expect(config.params).not.toHaveProperty("passageId");
  });

  it("includes passageId in POST /v1/quiz/attempts when supplied", async () => {
    await quizService.createQuizAttempt(
      "comprehension",
      3,
      { neutralToneTested: false, sandhiQuestions: 0 },
      "passage-1",
    );

    const [, body] = mockApiClient.post.mock.calls[0] as [string, Record<string, unknown>];
    expect(mockApiClient.post.mock.calls[0][0]).toBe("/v1/quiz/attempts");
    expect(body).toMatchObject({
      quizType: "comprehension",
      phase: 3,
      passageId: "passage-1",
    });
  });

  it("omits passageId from POST /v1/quiz/attempts when absent", async () => {
    await quizService.createQuizAttempt("cloze", 3);

    const [, body] = mockApiClient.post.mock.calls[0] as [string, Record<string, unknown>];
    expect(body).toMatchObject({ quizType: "cloze", phase: 3 });
    expect(body).not.toHaveProperty("passageId");
  });
});
