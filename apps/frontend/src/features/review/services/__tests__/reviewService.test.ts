/**
 * @file features/review/services/__tests__/reviewService.test.ts
 * @description Epic 35 / Story 35-3 (F2) — `recordRating` carries the item's
 * `skillDimension` in the `POST /v1/review/result` body so dimensioned rows
 * (`word` → `digital_recognition`, `audio_spoken` mastery) are written on the
 * row the read came from; legacy/null-dimension items keep the unchanged body.
 */
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { server } from "src/mocks/server";
import { reviewService } from "../reviewService";

const REVIEW_RESULT_URL = "http://localhost:3001/api/v1/review/result";

type RecordedBody = Record<string, unknown>;

let lastBody: RecordedBody | null = null;

function stubReviewResult() {
  lastBody = null;
  server.use(
    http.post(REVIEW_RESULT_URL, async ({ request }) => {
      lastBody = (await request.json()) as RecordedBody;
      return HttpResponse.json({
        nextReview: "2026-12-19T00:00:00Z",
        intervalDays: 1,
        studyCount: 1,
      });
    }),
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  lastBody = null;
});
afterAll(() => server.close());

describe("reviewService.recordRating — skillDimension write path (Story 35-3, F2)", () => {
  it("sends skillDimension for a word (digital_recognition) item", async () => {
    stubReviewResult();

    const result = await reviewService.recordRating(
      "word",
      "word-1",
      "good",
      "digital_recognition",
    );

    expect(lastBody).toEqual({
      itemType: "word",
      itemId: "word-1",
      rating: "good",
      skillDimension: "digital_recognition",
    });
    expect(result).toEqual({
      nextReview: "2026-12-19T00:00:00Z",
      intervalDays: 1,
      studyCount: 1,
    });
  });

  it("forwards an audio_spoken dimension unchanged", async () => {
    stubReviewResult();

    await reviewService.recordRating("word", "word-2", "again", "audio_spoken");

    expect(lastBody?.skillDimension).toBe("audio_spoken");
  });

  it("keeps the legacy body valid for a null-dimension item (no skillDimension key)", async () => {
    stubReviewResult();

    await reviewService.recordRating("pinyin-syllable", "ch_1", "easy", null);

    expect(lastBody).toEqual({
      itemType: "pinyin-syllable",
      itemId: "ch_1",
      rating: "easy",
    });
    expect(lastBody).not.toHaveProperty("skillDimension");
  });

  it("keeps the legacy body valid when the item carries no dimension arg", async () => {
    stubReviewResult();

    await reviewService.recordRating("radical", "rad_1", "good");

    expect(lastBody).toEqual({ itemType: "radical", itemId: "rad_1", rating: "good" });
    expect(lastBody).not.toHaveProperty("skillDimension");
  });
});
