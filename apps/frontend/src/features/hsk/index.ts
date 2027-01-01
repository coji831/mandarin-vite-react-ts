/**
 * @file features/hsk/index.ts
 * @description Barrel for the HSK feature (Epic 55 / Stories 55-8, 55-9). Re-exports only.
 */
export { useHskPage, DEFAULT_HSK_LEVEL } from "./hooks/useHskPage";
export type { UseHskPageResult } from "./hooks/useHskPage";
export { useHskGoal } from "./hooks/useHskGoal";
export type { UseHskGoalResult, GoalSaveStatus, GoalStatus } from "./hooks/useHskGoal";
export { HskPageView } from "./components/HskPageView";
export type { HskPageViewProps } from "./components/HskPageView";
export { deriveHskView, wordsLeft } from "./utils/hskView";
export type { HskView, HskViewFacts } from "./utils/hskView";
export {
  GUEST_HSK_GOAL_KEY,
  readGuestHskGoal,
  writeGuestHskGoal,
  HSK_GOAL_LEVEL_CHOICES,
} from "./services/hskGoalStorage";
