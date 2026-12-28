/**
 * @file features/first-visit/services/__tests__/guestSampleCarryService.test.ts
 * @description Story 52-6: the carry of the guest sample rating into an account. The rating is sent once through the review
 *   result endpoint for the word id from the word lookup; the record is cleared on success and kept on failure; a skipped
 *   card sends nothing; a record marked for another account is ignored; a double call sends once.
 *   HTTP goes through MSW.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "src/mocks/server";
import { GUEST_SAMPLE_KEY, readStoredGuestSample } from "../guestSampleStorage";
import { carryGuestSample, isCarryWaiting, resendCarryRating } from "../guestSampleCarryService";
import { GUEST_FOCUS_KEY } from "../../../focus";

const FOCUS_PATTERN = /\/v1\/preferences\/focus$/;

const DONE_AT = "2026-12-28T10:00:00.000Z";
const LOOKUP_PATTERN = /\/v1\/readers\/words\//;
const RESULT_PATTERN = /\/v1\/review\/result$/;

interface Capture {
  reviewBodies: unknown[];
  lookups: number;
}

function useHandlers(options: { resultStatus?: number } = {}): Capture {
  const capture: Capture = { reviewBodies: [], lookups: 0 };
  server.use(
    http.get(LOOKUP_PATTERN, () => {
      capture.lookups += 1;
      return HttpResponse.json({
        success: true,
        data: {
          glyph: "茶",
          wordId: "w_00001",
          pinyin: "chá",
          toneNumbers: [2],
          gloss: "tea",
          saveDimension: null,
        },
      });
    }),
    http.post(RESULT_PATTERN, async ({ request }) => {
      capture.reviewBodies.push(await request.json());
      if (options.resultStatus) {
        return HttpResponse.json(
          { code: "UPDATE_FAILED", message: "Failed to record rating" },
          { status: options.resultStatus },
        );
      }
      return HttpResponse.json({ success: true, data: {} });
    }),
  );
  return capture;
}

function saveRecord(record: Record<string, unknown>): void {
  localStorage.setItem(
    GUEST_SAMPLE_KEY,
    JSON.stringify({ word: "茶", doneAt: DONE_AT, ...record }),
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(() => localStorage.clear());

describe("carryGuestSample", () => {
  it("sends the rating for the looked-up word and clears the record on success", async () => {
    const capture = useHandlers();
    saveRecord({ rating: "good" });

    await carryGuestSample("u-1");

    expect(capture.lookups).toBe(1);
    expect(capture.reviewBodies).toEqual([
      {
        itemType: "word",
        itemId: "w_00001",
        rating: "good",
        skillDimension: "digital_recognition",
      },
    ]);
    expect(localStorage.getItem(GUEST_SAMPLE_KEY)).toBeNull();
  });

  it("keeps the marked record and rejects when the send fails", async () => {
    useHandlers({ resultStatus: 500 });
    saveRecord({ rating: "again" });

    await expect(carryGuestSample("u-1")).rejects.toThrow();

    expect(readStoredGuestSample()).toEqual({
      word: "茶",
      rating: "again",
      doneAt: DONE_AT,
      userId: "u-1",
    });
    expect(isCarryWaiting("u-1")).toBe(true);
  });

  it("sends once: a second call after success sends nothing", async () => {
    const capture = useHandlers();
    saveRecord({ rating: "easy" });

    await carryGuestSample("u-1");
    await carryGuestSample("u-1");

    expect(capture.reviewBodies).toHaveLength(1);
  });

  it("shares one in-flight send when called twice at once", async () => {
    const capture = useHandlers();
    saveRecord({ rating: "good" });

    await Promise.all([carryGuestSample("u-1"), carryGuestSample("u-1")]);

    expect(capture.reviewBodies).toHaveLength(1);
  });

  it("sends nothing for a skipped card and clears the record", async () => {
    const capture = useHandlers();
    saveRecord({ rating: null });

    await carryGuestSample("u-1");

    expect(capture.reviewBodies).toHaveLength(0);
    expect(localStorage.getItem(GUEST_SAMPLE_KEY)).toBeNull();
  });

  it("ignores a record marked for another account", async () => {
    const capture = useHandlers();
    saveRecord({ rating: "good", userId: "u-2" });

    await carryGuestSample("u-1");

    expect(capture.reviewBodies).toHaveLength(0);
    expect(readStoredGuestSample()?.userId).toBe("u-2");
  });

  it("does nothing when no sample is saved", async () => {
    const capture = useHandlers();

    await carryGuestSample("u-1");

    expect(capture.reviewBodies).toHaveLength(0);
  });
});

describe("guest focus carry (first attempt only)", () => {
  function captureFocus(status = 200): { bodies: unknown[] } {
    const captured: { bodies: unknown[] } = { bodies: [] };
    server.use(
      http.put(FOCUS_PATTERN, async ({ request }) => {
        captured.bodies.push(await request.json());
        if (status !== 200) {
          return HttpResponse.json({ code: "UPDATE_FAILED", message: "Failed" }, { status });
        }
        return HttpResponse.json({ success: true, data: { focus: "hsk" } });
      }),
    );
    return captured;
  }

  it("saves the chosen guest focus once, at the first attempt", async () => {
    const focus = captureFocus();
    const review = useHandlers();
    localStorage.setItem(GUEST_FOCUS_KEY, "hsk");
    saveRecord({ rating: "good" });

    await carryGuestSample("u-1");

    expect(focus.bodies).toEqual([{ focus: "hsk" }]);
    expect(review.reviewBodies).toHaveLength(1);
  });

  it("saves no focus when the guest chose none", async () => {
    const focus = captureFocus();
    useHandlers();
    saveRecord({ rating: "good" });

    await carryGuestSample("u-1");

    expect(focus.bodies).toHaveLength(0);
  });

  it("Try again resends the rating only, never the focus", async () => {
    const focus = captureFocus();
    const review = useHandlers({ resultStatus: 500 });
    localStorage.setItem(GUEST_FOCUS_KEY, "hsk");
    saveRecord({ rating: "good" });

    await expect(carryGuestSample("u-1")).rejects.toThrow();
    expect(focus.bodies).toHaveLength(1);

    server.resetHandlers();
    const retried = useHandlers();
    await resendCarryRating("u-1");

    expect(focus.bodies).toHaveLength(1);
    expect(retried.reviewBodies).toHaveLength(1);
    expect(review.reviewBodies).toHaveLength(1);
  });

  it("still sends the rating when the focus save fails", async () => {
    captureFocus(500);
    const review = useHandlers();
    localStorage.setItem(GUEST_FOCUS_KEY, "hsk");
    saveRecord({ rating: "easy" });

    await carryGuestSample("u-1");

    expect(review.reviewBodies).toHaveLength(1);
    expect(localStorage.getItem(GUEST_FOCUS_KEY)).toBe("hsk");
  });
});

describe("isCarryWaiting", () => {
  it("is false for a guest record that no account has marked", () => {
    saveRecord({ rating: "good" });
    expect(isCarryWaiting("u-1")).toBe(false);
  });

  it("is false for a skipped card", () => {
    saveRecord({ rating: null, userId: "u-1" });
    expect(isCarryWaiting("u-1")).toBe(false);
  });
});
