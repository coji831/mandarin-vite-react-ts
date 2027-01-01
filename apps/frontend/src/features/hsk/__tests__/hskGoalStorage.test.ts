/**
 * hskGoalStorage.test.ts — Epic 55 / Story 55-8. A guest's HSK goal lives on the device: a stored level reads back, and
 * anything that is not a goal level reads as no goal.
 */
import { describe, it, expect, beforeEach } from "vitest";
import {
  GUEST_HSK_GOAL_KEY,
  readGuestHskGoal,
  writeGuestHskGoal,
} from "../services/hskGoalStorage";

beforeEach(() => {
  localStorage.clear();
});

describe("guest HSK goal storage", () => {
  it("reads no goal when nothing is stored", () => {
    expect(readGuestHskGoal()).toBeNull();
  });

  it("reads back the level written to the device", () => {
    writeGuestHskGoal(2);
    expect(localStorage.getItem(GUEST_HSK_GOAL_KEY)).toBe("2");
    expect(readGuestHskGoal()).toBe(2);
  });

  it("reads no goal for a value that is not a goal level", () => {
    localStorage.setItem(GUEST_HSK_GOAL_KEY, "3");
    expect(readGuestHskGoal()).toBeNull();
    localStorage.setItem(GUEST_HSK_GOAL_KEY, "level two");
    expect(readGuestHskGoal()).toBeNull();
  });
});
