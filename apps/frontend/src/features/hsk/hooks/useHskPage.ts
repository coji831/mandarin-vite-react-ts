/**
 * @file features/hsk/hooks/useHskPage.ts
 * @description The HSK page's data (Epic 55 / Stories 55-8, 55-9). The goal comes from `useHskGoal` (the server for a
 *   signed-in learner, the device for a guest), the counts from Progress, and "a session is saved" from the saved daily
 *   run. The level picker shows the saved goal; choosing a level saves it through `useHskGoal`.
 */
import { useCallback, useState } from "react";
import type { HskGoalLevel, HskLevelTotals, ProgressSummary } from "@mandarin/shared-types";
import { useAuth } from "features/auth";
import { useProgressSummary } from "features/progress";
import { useHasSavedRun } from "features/session";
import { useHskGoal, type GoalSaveStatus } from "./useHskGoal";
import { useLevelTotals } from "./useLevelTotals";
import { deriveHskView, type HskView } from "../utils/hskView";

export const DEFAULT_HSK_LEVEL: HskGoalLevel = 1;

export interface UseHskPageResult {
  view: HskView;
  level: HskGoalLevel;
  setLevel: (level: HskGoalLevel) => void;
  saveStatus: GoalSaveStatus;
  retrySave: () => void;
  summary: ProgressSummary | null;
  totals: HskLevelTotals | null;
  backToLevel: () => void;
  reload: () => void;
}

export function useHskPage(): UseHskPageResult {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const signedIn = isAuthenticated && !authLoading;
  const goal = useHskGoal(signedIn);
  const level = goal.level ?? DEFAULT_HSK_LEVEL;
  const progress = useProgressSummary(signedIn && goal.status === "ready", level);
  const totals = useLevelTotals(!authLoading && !isAuthenticated, level);
  const [leftResume, setLeftResume] = useState(false);
  const hasSavedRun = useHasSavedRun(signedIn);

  const view = deriveHskView({
    authLoading,
    signedIn,
    progressStatus: progress.status,
    goalStatus: goal.status,
    summary: progress.summary,
    resume: hasSavedRun && !leftResume,
  });

  const reloadProgress = progress.reload;
  const reloadGoal = goal.reload;
  const goalFailed = goal.status === "failed";
  const reload = useCallback(() => {
    // The counts are read once the goal is known, so reloading a failed goal reads them too.
    if (goalFailed) reloadGoal();
    else reloadProgress();
  }, [goalFailed, reloadProgress, reloadGoal]);

  return {
    view,
    level,
    setLevel: goal.save,
    saveStatus: goal.saveStatus,
    retrySave: goal.retrySave,
    summary: progress.summary,
    totals,
    backToLevel: useCallback(() => setLeftResume(true), []),
    reload,
  };
}
