/**
 * @file apps/backend/src/modules/hsk-goal/types/hsk-goal.ts
 * @description HSK goal levels and the store seam (Epic 55 / Story 55-2). A signed-in learner's goal is a `HskGoal` row;
 *   a guest keeps the goal in device storage and sends nothing.
 */
import type { HskGoalLevel } from "@mandarin/shared-types";

export const HSK_GOAL_LEVELS: readonly HskGoalLevel[] = [1, 2];

export function isHskGoalLevel(value: unknown): value is HskGoalLevel {
  return HSK_GOAL_LEVELS.includes(value as HskGoalLevel);
}

export interface HskGoalStore {
  /** The stored level; null when no goal is set for the learner. */
  find(userId: string): Promise<HskGoalLevel | null>;
  /** Creates or replaces the learner's goal. */
  save(userId: string, level: HskGoalLevel): Promise<void>;
}
