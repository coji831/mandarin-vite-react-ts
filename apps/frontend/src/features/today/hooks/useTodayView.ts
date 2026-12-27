/**
 * @file features/today/hooks/useTodayView.ts
 * @description The Today screen's data (Epic 51 / Story 51-4, extended in 51-5). Reads the learner's focus through
 *   `useFocus` (a signed-in learner, so the focus is the stored one), the daily step list through
 *   `fetchDailyStepList`, and the device's online state through `useOnlineStatus`. The hook calls the services; it
 *   never touches `apiClient`.
 *
 * `stepList` is null until the list loads. A failed load sets `stepListStatus` to `failed`; `reloadStepList` sets it
 * back to `loading` and fetches again (the "Try again" action on the error screen).
 */
import { useCallback, useEffect, useState } from "react";
import type { DailyStepList, Focus } from "@mandarin/shared-types";
import { useOnlineStatus } from "features/audio-first";
import { useFocus } from "features/focus";
import { fetchDailyStepList } from "../services/dailyStepListService";

export type TodayStepListStatus = "loading" | "ready" | "failed";

export interface UseTodayViewResult {
  focus: Focus;
  setFocus: (next: Focus) => Promise<void>;
  stepList: DailyStepList | null;
  stepListStatus: TodayStepListStatus;
  online: boolean;
  reloadStepList: () => void;
}

type StepListSnapshot = {
  status: TodayStepListStatus;
  stepList: DailyStepList | null;
};

const LOADING_SNAPSHOT: StepListSnapshot = { status: "loading", stepList: null };

export function useTodayView(): UseTodayViewResult {
  const { focus, setFocus } = useFocus(false);
  const online = useOnlineStatus();
  const [snapshot, setSnapshot] = useState<StepListSnapshot>(LOADING_SNAPSHOT);
  const [attempt, setAttempt] = useState(0);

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

  const reloadStepList = useCallback(() => {
    setSnapshot(LOADING_SNAPSHOT);
    setAttempt((n) => n + 1);
  }, []);

  return {
    focus,
    setFocus,
    stepList: snapshot.stepList,
    stepListStatus: snapshot.status,
    online,
    reloadStepList,
  };
}
