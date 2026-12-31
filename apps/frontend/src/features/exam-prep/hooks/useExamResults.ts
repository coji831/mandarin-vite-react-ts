/**
 * @file features/exam-prep/hooks/useExamResults.ts
 * @description Results state (Epic 46 / Story 46-7; past sitting Epic 55 / Story 55-13). One hook feeds the results
 * view, from one of two sources:
 *   - No sitting id: the mock just scored in the session (the session store). Misses come from the scored items.
 *   - A sitting id: a past exam read as a whole mock (`GET attempts/:sittingId`). Signed-in learners only.
 * A guest never calls the sitting route; with no sitting id and no score the results are `null` (the empty state).
 * Offline sends no request and `offline` is true. `retry` reloads a past sitting after an error.
 */
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "features/auth";
import { useOnlineStatus } from "features/audio-first";
import { resultsFromScore, resultsFromSitting } from "../components/examLogic";
import { fetchSitting } from "../services";
import { useExamSessionStore } from "../stores";
import type { ExamLoadStatus, MockResultsData } from "../types";

export interface UseExamResultsResult {
  results: MockResultsData | null;
  status: ExamLoadStatus;
  isGuest: boolean;
  offline: boolean;
  retry: () => void;
}

export function useExamResults(sittingId?: string): UseExamResultsResult {
  const { isAuthenticated } = useAuth();
  const online = useOnlineStatus();
  const score = useExamSessionStore((s) => s.score);
  const [sitting, setSitting] = useState<MockResultsData | null>(null);
  const [status, setStatus] = useState<ExamLoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  const loadsSitting = sittingId !== undefined && isAuthenticated;

  useEffect(() => {
    if (!loadsSitting || sittingId === undefined || !online) return;
    let cancelled = false;
    setStatus("loading");
    fetchSitting(sittingId)
      .then((data) => {
        if (cancelled) return;
        setSitting(resultsFromSitting(data));
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [loadsSitting, sittingId, online, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (sittingId !== undefined) {
    return {
      results: loadsSitting ? sitting : null,
      status: loadsSitting ? status : "ready",
      isGuest: !isAuthenticated,
      offline: !online,
      retry,
    };
  }
  return {
    results: score ? resultsFromScore(score) : null,
    status: "ready",
    isGuest: !isAuthenticated,
    offline: !online,
    retry,
  };
}
