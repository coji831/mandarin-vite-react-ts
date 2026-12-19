/**
 * @file apps/backend/src/modules/readers/services/__tests__/mapWithConcurrency.test.ts
 * @description Unit tests for the bounded-concurrency mapper used by the recommendation
 * scorer (Epic 39 / Story 39-6): results keep the input order, at most `limit` calls are
 * in flight, and an empty input makes no call.
 */
import { describe, it, expect } from "vitest";
import { mapWithConcurrency } from "../recommendations.js";

describe("mapWithConcurrency (Epic 39 / Story 39-6)", () => {
  it("keeps the input order even when later items finish first", async () => {
    const items = [30, 5, 20, 1].map((delay, index) => ({ delay, index }));

    const result = await mapWithConcurrency(items, 4, async ({ delay, index }) => {
      await new Promise((resolve) => setTimeout(resolve, delay));
      return `item-${index}`;
    });

    expect(result).toEqual(["item-0", "item-1", "item-2", "item-3"]);
  });

  it("never has more calls in flight than the limit", async () => {
    let inFlight = 0;
    let maxInFlight = 0;

    await mapWithConcurrency(
      Array.from({ length: 9 }, (_, i) => i),
      3,
      async () => {
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((resolve) => setTimeout(resolve, 2));
        inFlight -= 1;
      },
    );

    expect(maxInFlight).toBe(3);
  });

  it("makes no call for an empty input", async () => {
    let calls = 0;

    const result = await mapWithConcurrency([], 4, async () => {
      calls += 1;
      return 0;
    });

    expect(result).toEqual([]);
    expect(calls).toBe(0);
  });

  it("runs sequentially when the limit is below one", async () => {
    let inFlight = 0;
    let maxInFlight = 0;

    const result = await mapWithConcurrency([1, 2, 3], 0, async (value) => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 1));
      inFlight -= 1;
      return value * 10;
    });

    expect(result).toEqual([10, 20, 30]);
    expect(maxInFlight).toBe(1);
  });
});
