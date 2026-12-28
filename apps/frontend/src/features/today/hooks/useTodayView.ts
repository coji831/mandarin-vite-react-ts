/**
 * @file features/today/hooks/useTodayView.ts
 * @description The Today screen's data (Epic 51 / Story 51-4, extended in 51-5). Reads the learner's focus through
 *   `useFocus` (a signed-in learner, so the focus is the stored one), the daily step list through
 *   `fetchDailyStepList`, and the device's online state through `useOnlineStatus`. The hook calls the services; it
 *   never touches `apiClient`.
 *
 * `stepList` is null until the list loads. A failed load sets `stepListStatus` to `failed`; `reloadStepList` sets it
 * back to `loading` and fetches again (the "Try again" action on the error screen).
 *
 * `savedRun` is the learner's saved daily run (story 51-9), or null. A failed read is treated as no saved run, so Today
 * still shows the plan.
 *
 * `firstRun` is the learner's skipped first-visit steps (Epic 52 / Story 52-7), or null when they cannot be read. It is
 * read again after `setFocus`, since saving a focus clears the skips on the server.
 */
import { useCallback, useEffect, useState } from "react";
import type {
  DailyStepList,
  Focus,
  FirstRunState,
  SessionRunSnapshot,
} from "@mandarin/shared-types";
import { useOnlineStatus } from "features/audio-first";
import { useFocus } from "features/focus";
import { fetchFirstRunState } from "features/first-visit";
import { fetchRunQueue, fetchSavedRun, countWriteWords } from "features/session";
import { fetchDailyStepList } from "../services/dailyStepListService";

export type TodayStepListStatus = "loading" | "ready" | "failed";

export interface UseTodayViewResult {
  focus: Focus;
  setFocus: (next: Focus) => Promise<void>;
  stepList: DailyStepList | null;
  stepListStatus: TodayStepListStatus;
  online: boolean;
  reloadStepList: () => void;
  savedRun: SessionRunSnapshot | null;
  savedRunStatus: TodayStepListStatus;
  /** The characters the run will ask to write, for the HSK card; 0 until known. */
  writeCount: number;
  /** The learner's skipped steps (Story 52-7), or null when they could not be read: Today then shows no note. */
  firstRun: FirstRunState | null;
}

type StepListSnapshot = {
  status: TodayStepListStatus;
  stepList: DailyStepList | null;
};

type SavedRunSnapshot = {
  status: TodayStepListStatus;
  run: SessionRunSnapshot | null;
};

const LOADING_SNAPSHOT: StepListSnapshot = { status: "loading", stepList: null };
const LOADING_RUN: SavedRunSnapshot = { status: "loading", run: null };

export function useTodayView(): UseTodayViewResult {
  const { focus, setFocus } = useFocus(false);
  const online = useOnlineStatus();
  const [snapshot, setSnapshot] = useState<StepListSnapshot>(LOADING_SNAPSHOT);
  const [attempt, setAttempt] = useState(0);
  const [savedSnapshot, setSavedSnapshot] = useState<SavedRunSnapshot>(LOADING_RUN);

  useEffect(() => {
    let active = true;
    fetchSavedRun()
      .then((run) => {
        if (active) setSavedSnapshot({ status: "ready", run });
      })
      .catch(() => {
        if (active) setSavedSnapshot({ status: "ready", run: null });
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  useEffect(() => {
    let active = true;
    fetchDailyStepList()
      .then((stepList) => {
        if (active) setSnapshot({ status: "ready", stepList });
      })
      .catch(() => {
        if (active) setSnapshot({ status: "failed", stepList: null });
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const [writeCount, setWriteCount] = useState(0);
  useEffect(() => {
    if (focus !== "hsk") return;
    let active = true;
    fetchRunQueue(true, false)
      .then((queue) => {
        if (active) setWriteCount(countWriteWords(queue.items));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [focus, attempt]);

  const [firstRun, setFirstRun] = useState<FirstRunState | null>(null);
  useEffect(() => {
    let active = true;
    fetchFirstRunState()
      .then((state) => {
        if (active) setFirstRun(state);
      })
      .catch(() => {
        if (active) setFirstRun(null);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  // Saving a focus clears the learner's skipped steps on the server (story 52-2), so the notes are read again after it.
  const setFocusAndRefreshNotes = useCallback(
    async (next: Focus) => {
      await setFocus(next);
      setFirstRun(await fetchFirstRunState().catch(() => null));
    },
    [setFocus],
  );

  const reloadStepList = useCallback(() => {
    setSnapshot(LOADING_SNAPSHOT);
    setSavedSnapshot(LOADING_RUN);
    setAttempt((n) => n + 1);
  }, []);

  return {
    writeCount,
    firstRun,
    focus,
    setFocus: setFocusAndRefreshNotes,
    stepList: snapshot.stepList,
    stepListStatus: snapshot.status,
    online,
    reloadStepList,
    savedRun: savedSnapshot.run,
    savedRunStatus: savedSnapshot.status,
  };
}
