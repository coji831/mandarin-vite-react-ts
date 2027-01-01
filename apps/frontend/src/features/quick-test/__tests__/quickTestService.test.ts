// @vitest-environment node
/**
 * quickTestService.test.ts — Epic 55 / Story 55-14. The service calls the ROUTE_PATTERNS routes, unwraps `data`, and
 * builds the submit body one answer per answered question, in question order.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { answersFor, fetchQuickTestQuestions, submitQuickTest } from "../services/quickTestService";

const post = vi.fn();
const get = vi.fn();
vi.mock("shared/api", () => ({
  apiClient: { post: (...a: unknown[]) => post(...a), get: (...a: unknown[]) => get(...a) },
}));

const QUESTIONS = [
  { id: "q1", position: 1, chinese: "茶", pinyin: "chá", options: [{ id: "a", meaning: "tea" }] },
  {
    id: "q2",
    position: 2,
    chinese: "水",
    pinyin: "shuǐ",
    options: [{ id: "b", meaning: "water" }],
  },
];

beforeEach(() => {
  post.mockReset();
  get.mockReset();
});

describe("quickTestService", () => {
  it("fetches the questions from the public route and unwraps them", async () => {
    get.mockResolvedValue({ data: { success: true, data: { questions: QUESTIONS } } });
    await expect(fetchQuickTestQuestions()).resolves.toEqual(QUESTIONS);
    expect(get).toHaveBeenCalledWith(ROUTE_PATTERNS.quickTestQuestions);
  });

  it("posts the answers and unwraps the submit result", async () => {
    const data = { submitId: "s1", total: 10, markedWordIds: ["w1"] };
    post.mockResolvedValue({ data: { success: true, data } });
    const answers = [{ questionId: "q1", optionId: "a" }];
    await expect(submitQuickTest(answers)).resolves.toEqual(data);
    expect(post).toHaveBeenCalledWith(ROUTE_PATTERNS.quickTestSubmit, { answers });
  });

  it("builds answers in question order and skips unanswered questions", () => {
    expect(answersFor(QUESTIONS, { q2: "b", q1: "a" })).toEqual([
      { questionId: "q1", optionId: "a" },
      { questionId: "q2", optionId: "b" },
    ]);
    expect(answersFor(QUESTIONS, { q2: "b" })).toEqual([{ questionId: "q2", optionId: "b" }]);
  });
});
