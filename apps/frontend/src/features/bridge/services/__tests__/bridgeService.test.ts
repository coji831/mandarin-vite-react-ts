/**
 * @file services/__tests__/bridgeService.test.ts
 * @description Integration tests for the bridge services (Epic 41 / Stories 41-7 and 41-8; service +
 * MSW + real `apiClient`): the carryover read (`GET`), the summary mapping and guest `null`
 * passthrough, the failure rejection, and the confirm POST that carries the Idempotency-Key header.
 */
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { server } from "src/mocks/server";
import {
  completeBridgeItem,
  confirmBridgeTransition,
  fetchBridgeQueue,
  fetchCarryover,
  isBridgeNotFastCasual,
  isBridgeTierLocked,
} from "../bridgeService";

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

const CONFIRM_URL = "http://localhost:3001/api/v1/bridge/confirm";

const TRANSITION = {
  transitionId: "t-1",
  fromTrack: "fast_casual",
  toTrack: "standard_hsk",
  targetHskLevel: 1,
  carriedAudioCount: 3,
  carriedRecognitionCount: 2,
  dailyBridgeCap: 10,
  queueItemCount: 4,
  confirmedAt: null,
};

describe("confirmBridgeTransition", () => {
  it("POSTs with the Idempotency-Key header and returns the transition", async () => {
    let seenKey: string | null = null;
    server.use(
      http.post(CONFIRM_URL, ({ request }) => {
        seenKey = request.headers.get("Idempotency-Key");
        return HttpResponse.json({ transition: TRANSITION, replayed: false });
      }),
    );

    await expect(confirmBridgeTransition("key-123")).resolves.toEqual({
      transition: TRANSITION,
      replayed: false,
    });
    expect(seenKey).toBe("key-123");
  });

  it("returns a null transition for a guest (no write)", async () => {
    server.use(
      http.post(CONFIRM_URL, () => HttpResponse.json({ transition: null, replayed: false })),
    );

    await expect(confirmBridgeTransition("key-guest")).resolves.toEqual({
      transition: null,
      replayed: false,
    });
  });

  it("rejects when the confirm fails", async () => {
    server.use(
      http.post(CONFIRM_URL, () =>
        HttpResponse.json(
          { code: "UPDATE_FAILED", message: "Failed to confirm bridge transition" },
          { status: 500 },
        ),
      ),
    );

    await expect(confirmBridgeTransition("key-fail")).rejects.toBeDefined();
  });

  it("classifies a 409 BRIDGE_NOT_FAST_CASUAL refusal as a terminal refusal", async () => {
    server.use(
      http.post(CONFIRM_URL, () =>
        HttpResponse.json(
          { code: "BRIDGE_NOT_FAST_CASUAL", message: "Failed to confirm bridge transition" },
          { status: 409 },
        ),
      ),
    );

    const error = await confirmBridgeTransition("key-refused").catch((caught: unknown) => caught);

    expect(isBridgeNotFastCasual(error)).toBe(true);
  });

  it("keeps a 5xx confirm failure retryable (not a refusal)", async () => {
    server.use(
      http.post(CONFIRM_URL, () =>
        HttpResponse.json(
          { code: "UPDATE_FAILED", message: "Failed to confirm bridge transition" },
          { status: 500 },
        ),
      ),
    );

    const error = await confirmBridgeTransition("key-5xx").catch((caught: unknown) => caught);

    expect(isBridgeNotFastCasual(error)).toBe(false);
  });

  it("keeps a network failure retryable (not a refusal)", async () => {
    server.use(http.post(CONFIRM_URL, () => HttpResponse.error()));

    const error = await confirmBridgeTransition("key-offline").catch((caught: unknown) => caught);

    expect(isBridgeNotFastCasual(error)).toBe(false);
  });

  it("does not classify a 409 with another code as a Fast Casual refusal", async () => {
    server.use(
      http.post(CONFIRM_URL, () =>
        HttpResponse.json({ code: "BRIDGE_TIER_LOCKED", message: "x" }, { status: 409 }),
      ),
    );

    const error = await confirmBridgeTransition("key-other").catch((caught: unknown) => caught);

    expect(isBridgeNotFastCasual(error)).toBe(false);
    expect(isBridgeNotFastCasual(undefined)).toBe(false);
  });
});

const QUEUE_URL = "http://localhost:3001/api/v1/bridge/queue";
const COMPLETE_URL = "http://localhost:3001/api/v1/bridge/items/b-1/complete";

const QUEUE = {
  dailyBridgeCap: 10,
  items: [
    {
      bridgeItemId: "b-1",
      tier: "tier_1_recognition",
      unlockStatus: "active",
      languageItemId: "li-1",
      grammarPatternId: null,
      scheduledDayOffset: 0,
    },
  ],
};

describe("fetchBridgeQueue", () => {
  it("returns the queue rows and cap for a registered learner", async () => {
    server.use(http.get(QUEUE_URL, () => HttpResponse.json({ queue: QUEUE })));

    await expect(fetchBridgeQueue()).resolves.toEqual(QUEUE);
  });

  it("returns an empty items array for a learner with no queue", async () => {
    server.use(
      http.get(QUEUE_URL, () => HttpResponse.json({ queue: { items: [], dailyBridgeCap: 10 } })),
    );

    await expect(fetchBridgeQueue()).resolves.toEqual({ items: [], dailyBridgeCap: 10 });
  });

  it("returns null for a guest (no read)", async () => {
    server.use(http.get(QUEUE_URL, () => HttpResponse.json({ queue: null })));

    await expect(fetchBridgeQueue()).resolves.toBeNull();
  });
});

describe("completeBridgeItem", () => {
  it("POSTs the item id into the complete route and returns the completed row", async () => {
    server.use(
      http.post(COMPLETE_URL, () =>
        HttpResponse.json({ item: { ...QUEUE.items[0], unlockStatus: "completed" } }),
      ),
    );

    await expect(completeBridgeItem("b-1")).resolves.toEqual({
      ...QUEUE.items[0],
      unlockStatus: "completed",
    });
  });

  it("rejects with a 409 BRIDGE_TIER_LOCKED that the classifier recognises", async () => {
    server.use(
      http.post(COMPLETE_URL, () =>
        HttpResponse.json(
          { code: "BRIDGE_TIER_LOCKED", message: "Failed to complete bridge item" },
          { status: 409 },
        ),
      ),
    );

    const error = await completeBridgeItem("b-1").catch((caught: unknown) => caught);

    expect(isBridgeTierLocked(error)).toBe(true);
  });

  it("does not classify a generic failure as a tier lock", async () => {
    server.use(
      http.post(COMPLETE_URL, () =>
        HttpResponse.json({ code: "UPDATE_FAILED", message: "x" }, { status: 500 }),
      ),
    );

    const error = await completeBridgeItem("b-1").catch((caught: unknown) => caught);

    expect(isBridgeTierLocked(error)).toBe(false);
    expect(isBridgeTierLocked(undefined)).toBe(false);
  });
});
