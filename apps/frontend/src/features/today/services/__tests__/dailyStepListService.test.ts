/**
 * @file services/__tests__/dailyStepListService.test.ts
 * @description Integration test for the daily step list service against an MSW handler (Epic 51 / Story 51-4).
 */
import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "src/mocks/server";
import { fetchDailyStepList, localTzOffsetMinutes } from "../dailyStepListService";

const DAILY_STEPS_URL = "http://localhost:3001/api/v1/assistant/daily-steps";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("fetchDailyStepList", () => {
  it("returns the step list from the envelope's data", async () => {
    server.use(
      http.get(DAILY_STEPS_URL, () =>
        HttpResponse.json({
          success: true,
          data: {
            steps: [
              { kind: "review_due", count: 14, estimateMinutes: 8 },
              { kind: "new_words", count: 4, estimateMinutes: 4 },
            ],
            totalEstimateMinutes: 12,
          },
        }),
      ),
    );

    const stepList = await fetchDailyStepList();

    expect(stepList.totalEstimateMinutes).toBe(12);
    expect(stepList.steps).toHaveLength(2);
    expect(stepList.steps[0]).toEqual({ kind: "review_due", count: 14, estimateMinutes: 8 });
  });

  it("sends the device's offset as tzOffsetMinutes (Story 54-6)", async () => {
    let offset: string | null = null;
    server.use(
      http.get(DAILY_STEPS_URL, ({ request }) => {
        offset = new URL(request.url).searchParams.get("tzOffsetMinutes");
        return HttpResponse.json({
          success: true,
          data: { steps: [], totalEstimateMinutes: 0 },
        });
      }),
    );

    await fetchDailyStepList();

    expect(offset).toBe(String(localTzOffsetMinutes()));
  });

  it("rejects when the server responds with an error", async () => {
    server.use(
      http.get(DAILY_STEPS_URL, () =>
        HttpResponse.json(
          { code: "LOAD_ERROR", message: "Failed to load daily step list" },
          { status: 500 },
        ),
      ),
    );

    await expect(fetchDailyStepList()).rejects.toBeDefined();
  });
});
