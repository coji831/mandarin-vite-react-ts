/**
 * @file features/content-plan/hooks/useContentPlan.ts
 * @description Dashboard ContentPlanStrip state machine (Epic 44 / Story 44-07).
 *
 * Maps `GET /v1/assistant/daily-plan` onto the closed `ContentPlanState` vocabulary:
 *   - guest → `hidden` (no request is issued);
 *   - browser offline → `offline` (no request is issued);
 *   - in-flight request → `loading`;
 *   - no available task → `empty` (the cold start: study first);
 *   - any available task → `populated` (the summary line is optional and shown only when the server sent one);
 *   - request failure → `error`, with `retry()` to re-run the request.
 *
 * The hook owns the fetch through `contentPlanService` (never `apiClient`).
 */
import { useCallback, useEffect, useState } from "react";
import type { ContentDailyPlanSummary } from "@mandarin/shared-types";
import { useAuth } from "features/auth";
import { useOnlineStatus } from "features/audio-first";
import { fetchContentDailyPlan } from "../services";
import type { ContentPlanState } from "../types";

export interface UseContentPlanResult {
  status: ContentPlanState;
  summary: ContentDailyPlanSummary | null;
  retry: () => void;
}

interface ContentPlanSnapshot {
  status: ContentPlanState;
  summary: ContentDailyPlanSummary | null;
}

const LOADING_SNAPSHOT: ContentPlanSnapshot = { status: "loading", summary: null };
const HIDDEN_SNAPSHOT: ContentPlanSnapshot = { status: "hidden", summary: null };
const OFFLINE_SNAPSHOT: ContentPlanSnapshot = { status: "offline", summary: null };
const ERROR_SNAPSHOT: ContentPlanSnapshot = { status: "error", summary: null };

/** True when the plan has at least one task the learner can start. A plan with none is the cold start. */
export function hasAvailableTask(summary: ContentDailyPlanSummary): boolean {
  return summary.tasks.some((task) => task.available);
}

export function useContentPlan(): UseContentPlanResult {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const online = useOnlineStatus();
  const [reloadCount, setReloadCount] = useState(0);
  const [snapshot, setSnapshot] = useState<ContentPlanSnapshot>(LOADING_SNAPSHOT);

  const retry = useCallback(() => setReloadCount((count) => count + 1), []);

  useEffect(() => {
    if (authLoading) return;
    // Guests never see the strip: hide before any request.
    if (!isAuthenticated) {
      setSnapshot(HIDDEN_SNAPSHOT);
      return;
    }
    if (!online) {
      setSnapshot(OFFLINE_SNAPSHOT);
      return;
    }

    let cancelled = false;
    setSnapshot(LOADING_SNAPSHOT);
    fetchContentDailyPlan().then(
      (summary) => {
        if (cancelled) return;
        setSnapshot({ status: hasAvailableTask(summary) ? "populated" : "empty", summary });
      },
      () => {
        if (!cancelled) setSnapshot(ERROR_SNAPSHOT);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, online, reloadCount]);

  return { status: snapshot.status, summary: snapshot.summary, retry };
}
