/**
 * @file features/hsk/services/hskGoalStorage.ts
 * @description A guest's HSK goal, kept on the device (Epic 55 / Stories 55-8, 55-9, owner decision). No request is sent.
 *   A missing, corrupt or unavailable value reads as no goal. A blocked or full storage does not throw: the write
 *   reports `false` so the page can say the choice was not saved.
 */
import type { HskGoalLevel } from "@mandarin/shared-types";

export const GUEST_HSK_GOAL_KEY = "pinyinpal.hskGoal.v1";
export const HSK_GOAL_LEVEL_CHOICES: readonly HskGoalLevel[] = [1, 2];

/** The device's goal, or null when none is stored or the stored value is not a goal level. */
export function readGuestHskGoal(): HskGoalLevel | null {
  try {
    const stored = Number(localStorage.getItem(GUEST_HSK_GOAL_KEY));
    return stored === 1 || stored === 2 ? stored : null;
  } catch {
    return null;
  }
}

/** Stores the device's goal. Returns `false` when the device refused the write (blocked or full storage). */
export function writeGuestHskGoal(level: HskGoalLevel): boolean {
  try {
    localStorage.setItem(GUEST_HSK_GOAL_KEY, String(level));
    return true;
  } catch {
    return false;
  }
}
