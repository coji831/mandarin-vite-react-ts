// @vitest-environment node
/**
 * @file utils/__tests__/readList.test.ts
 * @description Pure rules of the read list (Epic 54 / Story 54-2): the valid levels, the order
 * of texts, the detail a card shows, and the nearest easier level with texts.
 */
import { describe, it, expect, vi } from "vitest";
import { findEasierLevelWithTexts, isReadLevel, orderReadList, readListDetail } from "../readList";
import type { PassageSummary } from "../../types/api";

const text = (overrides: Partial<PassageSummary>): PassageSummary => ({
  id: "p",
  title: "Title",
  hskLevel: 1,
  knownShare: 0.5,
  completed: false,
  ...overrides,
});

describe("isReadLevel", () => {
  it("accepts integers 1 to 6 only", () => {
    expect([1, 2, 3, 4, 5, 6].every(isReadLevel)).toBe(true);
    for (const bad of [0, 7, 2.5, NaN, "2", null, undefined]) {
      expect(isReadLevel(bad)).toBe(false);
    }
  });
});

describe("orderReadList", () => {
  it("puts unfinished texts before finished ones", () => {
    const ordered = orderReadList([
      text({ id: "done", completed: true, knownShare: 1 }),
      text({ id: "open", completed: false, knownShare: 0.1 }),
    ]);
    expect(ordered.map((p) => p.id)).toEqual(["open", "done"]);
  });

  it("sorts unfinished texts by known share, highest first", () => {
    const ordered = orderReadList([
      text({ id: "low", knownShare: 0.2 }),
      text({ id: "high", knownShare: 0.9 }),
      text({ id: "mid", knownShare: 0.5 }),
    ]);
    expect(ordered.map((p) => p.id)).toEqual(["high", "mid", "low"]);
  });

  it("keeps the server order for a guest, whose share is null", () => {
    const ordered = orderReadList([
      text({ id: "first", knownShare: null }),
      text({ id: "second", knownShare: null }),
    ]);
    expect(ordered.map((p) => p.id)).toEqual(["first", "second"]);
  });

  it("does not mutate its input", () => {
    const input = [text({ id: "a", knownShare: 0.1 }), text({ id: "b", knownShare: 0.9 })];
    orderReadList(input);
    expect(input.map((p) => p.id)).toEqual(["a", "b"]);
  });
});

describe("readListDetail", () => {
  it("is null for a guest, whatever the text", () => {
    expect(readListDetail(text({ knownShare: null }), true)).toBeNull();
    expect(readListDetail(text({ knownShare: 0.9 }), true)).toBeNull();
  });

  it("is the rounded share for a signed-in learner", () => {
    expect(readListDetail(text({ knownShare: 0.955 }), false)).toBe("96% known");
    expect(readListDetail(text({ knownShare: 0 }), false)).toBe("0% known");
  });

  it("says Read for a finished text", () => {
    expect(readListDetail(text({ completed: true, knownShare: 0.9 }), false)).toBe("Read");
  });
});

describe("findEasierLevelWithTexts", () => {
  it("returns the nearest lower level that has a text", async () => {
    const fetchLevel = vi.fn(async (level: number) => (level === 1 ? [text({})] : []));
    await expect(findEasierLevelWithTexts(4, fetchLevel)).resolves.toBe(1);
    expect(fetchLevel.mock.calls.map(([level]) => level)).toEqual([3, 2, 1]);
  });

  it("stops at the first non-empty level above HSK 1", async () => {
    const fetchLevel = vi.fn(async (level: number) => (level === 2 ? [text({})] : []));
    await expect(findEasierLevelWithTexts(3, fetchLevel)).resolves.toBe(2);
    expect(fetchLevel).toHaveBeenCalledTimes(1);
  });

  it("returns null when no lower level has a text, and never asks below HSK 1", async () => {
    const fetchLevel = vi.fn(async () => []);
    await expect(findEasierLevelWithTexts(2, fetchLevel)).resolves.toBeNull();
    expect(fetchLevel).toHaveBeenCalledTimes(1);
    expect(fetchLevel).toHaveBeenCalledWith(1);
  });

  it("asks nothing from HSK 1", async () => {
    const fetchLevel = vi.fn(async () => [text({})]);
    await expect(findEasierLevelWithTexts(1, fetchLevel)).resolves.toBeNull();
    expect(fetchLevel).not.toHaveBeenCalled();
  });
});
