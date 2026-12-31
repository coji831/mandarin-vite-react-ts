/**
 * @file features/hsk/hooks/useHskPage.ts
 * @description The HSK page's data (Epic 55 / Stories 55-8, 55-9). The goal comes from `useHskGoal` (the server for a
 *   signed-in learner, the device for a guest), the counts from Progress, and "a session is saved" from the saved daily
 *   run. The level picker shows the saved goal; choosing a level saves it through `useHskGoal`.
 */
import { useCallback, useEffect, useState } from "react";
import type { HskGoalLevel, ProgressSummary } from "@mandarin/shared-types";
import { useAuth } from "features/auth";
import { useProgressSummary } from "features/progress";
import { fetchSavedRun } from "features/session";
import { useHskGoal, type GoalSaveStatus } from "./useHskGoal";
import { deriveHskView, type HskView } from "../utils/hskView";

export const DEFAULT_HSK_LEVEL: HskGoalLevel = 1;

/** Whether the learner has a saved daily run today. A failed read counts as none: the resume line is optional. */
function useHasSavedRun(signedIn: boolean): boolean {
  const [has, setHas] = useState(false);
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    fetchSavedRun()
      .then((run) => {
        if (active) setHas(run !== null);
      })
      .catch(() => {
        if (active) setHas(false);
      });
    return () => {
      active = false;
    };
  }, [signedIn]);
  return signedIn && has;
}

export interface UseHskPageResult {
  view: HskView;
  level: HskGoalLevel;
  setLevel: (level: HskGoalLevel) => void;
  saveStatus: GoalSaveStatus;
  retrySave: () => void;
  summary: ProgressSummary | null;
  hasSavedRun: boolean;
  reload: () => void;
}

export function useHskPage(): UseHskPageResult {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const signedIn = isAuthenticated && !authLoading;
  const progress = useProgressSummary(signedIn);
  const goal = useHskGoal(signedIn);
  const hasSavedRun = useHasSavedRun(signedIn);

  const view = deriveHskView({
    authLoading,
    signedIn,
    progressStatus: progress.status,
    goalStatus: goal.status,
    summary: progress.summary,
  });

  const reloadProgress = progress.reload;
  const reloadGoal = goal.reload;
  const reload = useCallback(() => {
    reloadProgress();
    reloadGoal();
  }, [reloadProgress, reloadGoal]);

  return {
    view,
    level: goal.level ?? DEFAULT_HSK_LEVEL,
    setLevel: goal.save,
    saveStatus: goal.saveStatus,
    retrySave: goal.retrySave,
    summary: progress.summary,
    hasSavedRun,
    reload,
  };
}
