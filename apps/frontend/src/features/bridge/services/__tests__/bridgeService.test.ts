/**
 * @file services/__tests__/bridgeService.test.ts
 * @description Integration tests for the carryover read service (Epic 41 / Story 41-7; service +
 * MSW + real `apiClient`): the `GET ROUTE_PATTERNS.bridgeCarryover` request, the summary mapping
 * and the guest `null` passthrough, and the failure rejection.
 */
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { server } from "src/mocks/server";
import { fetchCarryover } from "../bridgeService";

const CARRYOVER_URL = "http://localhost:3001/api/v1/bridge/carryover";

const SUMMARY = {
  carriedAudioCount: 3,
  carriedRecognitionCount: 2,
  residualByTier: {
    tier_1_recognition: 1,
    tier_2_handwriting: 0,
    tier_3_grammar: 4,
    tier_4_unseen_hsk: 7,
  },
};

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("fetchCarryover", () => {
  it("returns the carryover summary for a registered learner", async () => {
    server.use(http.get(CARRYOVER_URL, () => HttpResponse.json({ carryover: SUMMARY })));

    await expect(fetchCarryover()).resolves.toEqual(SUMMARY);
  });

  it("returns null for a guest (no read)", async () => {
    server.use(http.get(CARRYOVER_URL, () => HttpResponse.json({ carryover: null })));

    await expect(fetchCarryover()).resolves.toBeNull();
  });

  it("rejects when the read fails", async () => {
    server.use(
      http.get(CARRYOVER_URL, () =>
        HttpResponse.json(
          { code: "LOAD_FAILED", message: "Failed to load bridge carryover" },
          {
            status: 500,
          },
        ),
      ),
    );

    await expect(fetchCarryover()).rejects.toBeDefined();
  });
});
