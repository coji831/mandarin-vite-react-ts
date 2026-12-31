/**
 * @file features/hsk/hooks/useHskPage.ts
 * @description The HSK page's data (Epic 55 / Story 55-8). A signed-in learner's goal comes from `GET /v1/hsk/goal`,
 *   the counts from Progress, and "a session is saved" from the saved daily run. A guest reads the goal from the device
 *   and sends no request. The level picker is local to the page until the goal set flow (55-9) persists it.
 */
import { useCallback, useEffect, useState } from "react";
import type { HskGoalLevel, ProgressSummary } from "@mandarin/shared-types";
import { useAuth } from "features/auth";
import { useProgressSummary } from "features/progress";
import { fetchSavedRun } from "features/session";
import { fetchHskGoal } from "../services/hskGoalService";
import { readGuestHskGoal } from "../services/hskGoalStorage";
import { deriveHskView, type HskView } from "../utils/hskView";

export const DEFAULT_HSK_LEVEL: HskGoalLevel = 1;

type GoalStatus = "loading" | "ready" | "failed";

/** The goal for this visitor: the device for a guest, the server for a signed-in learner. */
function useHskGoal(signedIn: boolean): {
  status: GoalStatus;
  level: HskGoalLevel | null;
  reload: () => void;
} {
  const [state, setState] = useState<{ status: GoalStatus; level: HskGoalLevel | null }>(() =>
    signedIn ? { status: "loading", level: null } : { status: "ready", level: readGuestHskGoal() },
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!signedIn) {
      setState({ status: "ready", level: readGuestHskGoal() });
      return;
    }
    let active = true;
    setState({ status: "loading", level: null });
    fetchHskGoal()
      .then((level) => {
        if (active) setState({ status: "ready", level });
      })
      .catch(() => {
        if (active) setState({ status: "failed", level: null });
      });
    return () => {
      active = false;
    };
  }, [signedIn, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  return { status: state.status, level: state.level, reload };
}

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
  const [picked, setPicked] = useState<HskGoalLevel | null>(null);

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
    level: picked ?? goal.level ?? DEFAULT_HSK_LEVEL,
    setLevel: setPicked,
    summary: progress.summary,
    hasSavedRun,
    reload,
  };
}
