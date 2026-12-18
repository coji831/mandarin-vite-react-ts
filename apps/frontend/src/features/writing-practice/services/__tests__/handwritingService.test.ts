/**
 * @file handwritingService.test.ts
 * @description Integration test (service + MSW + real apiClient) for the grade call (Story 36-3).
 */
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { server } from "src/mocks/server";
import { describeRatingError, rateHandwriting } from "../handwritingService";

const RATE_URL = "http://localhost:3001/api/v1/study/handwriting/rate";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("rateHandwriting", () => {
  it("POSTs the exact rating body to the rating route", async () => {
    let received: unknown;
    server.use(
      http.post(RATE_URL, async ({ request }) => {
        received = await request.json();
        return HttpResponse.json({ ok: true });
      }),
    );
    await rateHandwriting({
      itemType: "character",
      itemId: "我",
      mode: "guided_trace",
      self_grade: "got_it",
    });
    expect(received).toEqual({
      itemType: "character",
      itemId: "我",
      mode: "guided_trace",
      self_grade: "got_it",
    });
  });

  it("maps 403, 422, 401 and other failures to learner copy", () => {
    expect(describeRatingError({ status: 403 })).toMatch(/switched off/);
    expect(describeRatingError({ status: 422 })).toMatch(/writing subset/);
    expect(describeRatingError({ status: 401 })).toMatch(/Sign in/);
    expect(describeRatingError(new Error("x"))).toMatch(/Try again/);
  });
});
