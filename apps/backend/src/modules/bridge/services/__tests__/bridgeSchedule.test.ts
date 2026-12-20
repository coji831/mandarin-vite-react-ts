/**
 * @file apps/backend/src/modules/bridge/services/__tests__/bridgeSchedule.test.ts
 * @description Epic 41 / Story 41-6: multi-day gap queue scheduling.
 *   - entry i is due on offset floor(i / cap);
 *   - AC4: no offset carries more than the daily cap, and day one holds at most the cap;
 *   - invalid caps fail fast.
 */
import { describe, it, expect } from "vitest";
import { BRIDGE_DAILY_CAP, type GapQueueEntry } from "../gapQueueBuilder.js";
import { scheduleGapQueue } from "../bridgeSchedule.js";

function entries(count: number): GapQueueEntry[] {
  return Array.from({ length: count }, (_, i) => ({
    tier: "tier_4_unseen_hsk" as const,
    languageItemType: "word" as const,
    languageItemId: `w${i}`,
    grammarPatternId: null,
    unlockStatus: "active" as const,
    scheduledDayOffset: 0 as const,
  }));
}

describe("scheduleGapQueue", () => {
  it("assigns offsets 0, 1, 2 in builder order at the default cap of 10", () => {
    const scheduled = scheduleGapQueue(entries(25));
    expect(BRIDGE_DAILY_CAP).toBe(10);
    expect(scheduled.map((e) => e.scheduledDayOffset)).toEqual([
      ...Array(10).fill(0),
      ...Array(10).fill(1),
      ...Array(5).fill(2),
    ]);
    expect(scheduled[10].languageItemId).toBe("w10");
  });

  it("AC4: no day carries more than the cap across a simulated week", () => {
    const scheduled = scheduleGapQueue(entries(70), BRIDGE_DAILY_CAP);
    const perDay = new Map<number, number>();
    for (const entry of scheduled) {
      perDay.set(entry.scheduledDayOffset, (perDay.get(entry.scheduledDayOffset) ?? 0) + 1);
    }
    expect(Math.max(...perDay.values())).toBeLessThanOrEqual(BRIDGE_DAILY_CAP);
    expect(perDay.get(0)).toBe(BRIDGE_DAILY_CAP);
    expect(Math.max(...perDay.keys())).toBe(6);
  });

  it("returns an empty queue unchanged and does not mutate the input", () => {
    const input = entries(3);
    expect(scheduleGapQueue([])).toEqual([]);
    scheduleGapQueue(input, 2);
    expect(input.every((e) => e.scheduledDayOffset === 0)).toBe(true);
  });

  it("fails fast on a non-positive or non-integer cap", () => {
    const message = "Failed to schedule gap queue: daily cap must be a positive integer";
    expect(() => scheduleGapQueue(entries(1), 0)).toThrow(message);
    expect(() => scheduleGapQueue(entries(1), 1.5)).toThrow(message);
  });
});
