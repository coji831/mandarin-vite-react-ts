/**
 * @file features/progress/hooks/useProgressSummary.ts
 * @description The Progress page's data (Epic 53 / Story 53-3). Reads the summary only for a signed-in learner, so a
 *   guest sends no request. `failed` means the read did not succeed and no count is shown; `reload` tries again. The
 *   hook calls the service; it never touches `apiClient`.
 */
import { useCallback, useEffect, useState } from "react";
import type { HskGoalLevel, ProgressSummary } from "@mandarin/shared-types";
import { fetchProgressSummary, localTzOffsetMinutes } from "../services/progressSummaryService";

export type ProgressSummaryStatus = "loading" | "ready" | "failed";

export interface UseProgressSummaryResult {
  status: ProgressSummaryStatus;
  summary: ProgressSummary | null;
  reload: () => void;
}

export function useProgressSummary(
  enabled: boolean,
  level: HskGoalLevel = 1,
): UseProgressSummaryResult {
  const [state, setState] = useState<{
    status: ProgressSummaryStatus;
    summary: ProgressSummary | null;
  }>({ status: "loading", summary: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    // Counts already on screen stay until the new ones arrive, so the level picker keeps focus.
    setState((current) =>
      current.status === "ready" ? current : { status: "loading", summary: null },
    );
    fetchProgressSummary(localTzOffsetMinutes(), level)
      .then((summary) => {
        if (active) setState({ status: "ready", summary });
      })
      .catch(() => {
        if (active) setState({ status: "failed", summary: null });
      });
    return () => {
      active = false;
    };
  }, [enabled, level, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  return { status: state.status, summary: state.summary, reload };
}
