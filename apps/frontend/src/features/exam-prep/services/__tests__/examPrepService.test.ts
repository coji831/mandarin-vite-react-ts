// @vitest-environment node
/**
 * examPrepService.test.ts — Epic 46 / Story 46-7; whole-mock contract Epic 55 / Story 55-12. Each call posts or gets
 * the ROUTE_PATTERNS route, unwraps `response.data.data`, and `isNotFound` reads the 404 empty state without throwing
 * on odd shapes. The start and submit calls carry the whole mock: no part is sent.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { MOCK, SCORE, HISTORY, PREDICTION, SITTING } from "../../__fixtures__/examFixtures";
import {
  fetchAttempts,
  fetchPrediction,
  fetchSitting,
  fetchSummary,
  isNotFound,
  startMock,
  submitMock,
} from "../examPrepService";

const post = vi.fn();
const get = vi.fn();
vi.mock("shared/api", () => ({
  apiClient: { post: (...a: unknown[]) => post(...a), get: (...a: unknown[]) => get(...a) },
}));

beforeEach(() => {
  post.mockReset();
  get.mockReset();
});

describe("examPrepService", () => {
  it("startMock posts the level only, with a seed only when given", async () => {
    post.mockResolvedValue({ data: { data: MOCK } });
    expect(await startMock(1)).toEqual(MOCK);
    expect(post).toHaveBeenCalledWith(ROUTE_PATTERNS.examPrepMockStart, { level: 1 });
    await startMock(1, 7);
    expect(post).toHaveBeenLastCalledWith(ROUTE_PATTERNS.examPrepMockStart, { level: 1, seed: 7 });
  });

  it("submitMock posts the mock reference and answers", async () => {
    post.mockResolvedValue({ data: { data: SCORE } });
    const answers = [{ itemId: "i-1", optionId: "a" }];
    expect(await submitMock({ level: 1, seed: 7 }, answers)).toEqual(SCORE);
    expect(post).toHaveBeenCalledWith(ROUTE_PATTERNS.examPrepMockSubmit, {
      level: 1,
      seed: 7,
      answers,
    });
  });

  it("fetchAttempts gets the history route", async () => {
    get.mockResolvedValue({ data: { data: HISTORY } });
    expect(await fetchAttempts()).toEqual(HISTORY);
    expect(get).toHaveBeenCalledWith(ROUTE_PATTERNS.examPrepAttempts);
  });

  it("fetchSitting gets one sitting by id, with the id filled into the route", async () => {
    get.mockResolvedValue({ data: { data: SITTING } });
    expect(await fetchSitting("s-1")).toEqual(SITTING);
    expect(get).toHaveBeenCalledWith("/v1/exam-prep/attempts/s-1");
  });

  it("fetchPrediction sends guest attempts only when given", async () => {
    post.mockResolvedValue({ data: { data: PREDICTION } });
    await fetchPrediction(1);
    expect(post).toHaveBeenLastCalledWith(ROUTE_PATTERNS.examPrepPredictions, { level: 1 });
    const attempts = [
      { part: "reading" as const, score: 1, total: 2, completedAt: "2026-12-22T00:00:00Z" },
    ];
    await fetchPrediction(1, attempts);
    expect(post).toHaveBeenLastCalledWith(ROUTE_PATTERNS.examPrepPredictions, {
      level: 1,
      attempts,
    });
  });

  it("fetchSummary posts to the summaries route", async () => {
    const summary = { text: "ok", source: "deterministic", quotaExhausted: false, resetAt: null };
    post.mockResolvedValue({ data: { data: summary } });
    expect(await fetchSummary({ level: 1, seed: 7 }, [])).toEqual(summary);
    expect(post).toHaveBeenCalledWith(ROUTE_PATTERNS.examPrepSummaries, {
      level: 1,
      seed: 7,
      answers: [],
    });
  });

  it("isNotFound is true only for a 404 status", () => {
    expect(isNotFound({ status: 404 })).toBe(true);
    expect(isNotFound({ status: 500 })).toBe(false);
    expect(isNotFound(null)).toBe(false);
    expect(isNotFound("x")).toBe(false);
  });
});
