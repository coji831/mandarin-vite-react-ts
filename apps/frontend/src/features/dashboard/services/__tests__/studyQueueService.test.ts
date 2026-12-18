/**
 * @file services/__tests__/studyQueueService.test.ts
 * @description Integration tests for the daily-plan service (Epic 35 / Story
 * 35-8; service + MSW + real `apiClient`): the `GET ROUTE_PATTERNS.studyQueue`
 * request, optional limit, the typed 403 `TONE_GATE_REQUIRED` mapping and the
 * generic failure pass-through.
 */
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { server } from "src/mocks/server";
import {
  StudyQueueGatedError,
  fetchStudyQueue,
  isToneGateRequiredError,
  TONE_GATE_REQUIRED_CODE,
} from "../studyQueueService";
import { makeStandardPlan } from "../../__tests__/dailyPlanFixtures";

const STUDY_QUEUE_URL = "http://localhost:3001/api/v1/study/queue";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("fetchStudyQueue", () => {
  it("GETs ROUTE_PATTERNS.studyQueue and returns the typed queue response", async () => {
    const plan = makeStandardPlan();
    let seenUrl = "";
    server.use(
      http.get(STUDY_QUEUE_URL, ({ request }) => {
        seenUrl = request.url;
        return HttpResponse.json(plan);
      }),
    );

    const result = await fetchStudyQueue();

    expect(result).toEqual(plan);
    expect(seenUrl).toBe(STUDY_QUEUE_URL);
  });

  it("forwards an explicit limit as a query param", async () => {
    let seenLimit: string | null = null;
    server.use(
      http.get(STUDY_QUEUE_URL, ({ request }) => {
        const url = new URL(request.url);
        seenLimit = url.searchParams.get("limit");
        return HttpResponse.json(makeStandardPlan());
      }),
    );

    await fetchStudyQueue(15);

    expect(seenLimit).toBe("15");
  });

  it("maps 403 TONE_GATE_REQUIRED to StudyQueueGatedError", async () => {
    server.use(
      http.get(STUDY_QUEUE_URL, () =>
        HttpResponse.json(
          {
            code: TONE_GATE_REQUIRED_CODE,
            message: "Failed to access gated study queue",
            requestId: "req-gated",
          },
          { status: 403 },
        ),
      ),
    );

    const error = await fetchStudyQueue().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(StudyQueueGatedError);
    expect(isToneGateRequiredError(error)).toBe(true);
  });

  it("propagates other failures unchanged (not gated)", async () => {
    server.use(
      http.get(STUDY_QUEUE_URL, () =>
        HttpResponse.json(
          { code: "LOAD_FAILED", message: "Failed to load study queue", requestId: "req-500" },
          { status: 500 },
        ),
      ),
    );

    const error = await fetchStudyQueue().catch((caught: unknown) => caught);

    expect(error).not.toBeInstanceOf(StudyQueueGatedError);
    expect(isToneGateRequiredError(error)).toBe(false);
    expect((error as { status?: number }).status).toBe(500);
  });
});

describe("isToneGateRequiredError", () => {
  it("is false for a 403 with a different server code", async () => {
    server.use(
      http.get(STUDY_QUEUE_URL, () =>
        HttpResponse.json(
          { code: "FORBIDDEN", message: "Nope", requestId: "req-other" },
          { status: 403 },
        ),
      ),
    );

    const error = await fetchStudyQueue().catch((caught: unknown) => caught);

    expect(isToneGateRequiredError(error)).toBe(false);
  });

  it("is false for non-object inputs", () => {
    expect(isToneGateRequiredError(null)).toBe(false);
    expect(isToneGateRequiredError("TONE_GATE_REQUIRED")).toBe(false);
  });
});
