/**
 * @file features/hsk/hooks/useHskGoal.ts
 * @description The HSK goal for this visitor, its load and its save (Epic 55 / Stories 55-8, 55-9). A signed-in learner's
 *   goal is read with `GET /v1/hsk/goal` and saved with `PUT /v1/hsk/goal`; a guest's goal is read from and saved to the
 *   device and sends no request. A failed save (server error, offline, or device storage refused) keeps the previous goal
 *   and sets `saveStatus` to `failed`; `retrySave` sends the last choice again.
 */
import { useCallback, useEffect, useState } from "react";
import type { HskGoalLevel } from "@mandarin/shared-types";
import { fetchHskGoal, putHskGoal } from "../services/hskGoalService";
import { readGuestHskGoal, writeGuestHskGoal } from "../services/hskGoalStorage";

export type GoalStatus = "loading" | "ready" | "failed";
export type GoalSaveStatus = "idle" | "saving" | "failed";

export interface UseHskGoalResult {
  status: GoalStatus;
  /** The saved goal, or null when none is set. */
  level: HskGoalLevel | null;
  saveStatus: GoalSaveStatus;
  /** Saves a level as the goal. The previous goal stays until the save succeeds. */
  save: (level: HskGoalLevel) => void;
  /** Sends the last attempted choice again. */
  retrySave: () => void;
  /** Reads the goal again (signed-in learners only fetch; a guest re-reads the device). */
  reload: () => void;
}

/** A save is refused without a request while the browser reports no connection. */
function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export function useHskGoal(signedIn: boolean): UseHskGoalResult {
  const [state, setState] = useState<{ status: GoalStatus; level: HskGoalLevel | null }>(() =>
    signedIn ? { status: "loading", level: null } : { status: "ready", level: readGuestHskGoal() },
  );
  const [attempt, setAttempt] = useState(0);
  const [saveStatus, setSaveStatus] = useState<GoalSaveStatus>("idle");
  const [lastChoice, setLastChoice] = useState<HskGoalLevel | null>(null);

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

  const save = useCallback(
    (level: HskGoalLevel) => {
      setLastChoice(level);
      if (!signedIn) {
        if (writeGuestHskGoal(level)) {
          setState({ status: "ready", level });
          setSaveStatus("idle");
        } else {
          setSaveStatus("failed");
        }
        return;
      }
      if (isOffline()) {
        setSaveStatus("failed");
        return;
      }
      setSaveStatus("saving");
      putHskGoal(level)
        .then((saved) => {
          setState({ status: "ready", level: saved });
          setSaveStatus("idle");
        })
        .catch(() => setSaveStatus("failed"));
    },
    [signedIn],
  );

  const retrySave = useCallback(() => {
    if (lastChoice !== null) save(lastChoice);
  }, [lastChoice, save]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  return {
    status: state.status,
    level: state.level,
    saveStatus,
    save,
    retrySave,
    reload,
  };
}
