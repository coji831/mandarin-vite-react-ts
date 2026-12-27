/**
 * @file features/today/hooks/useTodayView.ts
 * @description The Today screen's data (Epic 51 / Story 51-4). Reads the learner's focus through `useFocus` (a signed-in
 *   learner, so the focus is the stored one) and the daily step list through `fetchDailyStepList`. The hook calls the
 *   services; it never touches `apiClient`.
 *
 * `stepList` is null until the list loads. A failed load sets `stepListStatus` to `failed`; the loading and error
 * screens are story 51-5.
 */
import { useEffect, useState } from "react";
import type { DailyStepList, Focus } from "@mandarin/shared-types";
import { useFocus } from "features/focus";
import { fetchDailyStepList } from "../services/dailyStepListService";

export type TodayStepListStatus = "loading" | "ready" | "failed";

export interface UseTodayViewResult {
  focus: Focus;
  setFocus: (next: Focus) => Promise<void>;
  stepList: DailyStepList | null;
  stepListStatus: TodayStepListStatus;
}

type StepListSnapshot = {
  status: TodayStepListStatus;
  stepList: DailyStepList | null;
};

const LOADING_SNAPSHOT: StepListSnapshot = { status: "loading", stepList: null };

export function useTodayView(): UseTodayViewResult {
  const { focus, setFocus } = useFocus(false);
  const [snapshot, setSnapshot] = useState<StepListSnapshot>(LOADING_SNAPSHOT);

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
  }, []);

  return {
    focus,
    setFocus,
    stepList: snapshot.stepList,
    stepListStatus: snapshot.status,
  };
}
