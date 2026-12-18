/**
 * @file hooks/useDailyPlan.ts
 * @description Dashboard daily-plan state machine (Epic 35 / Story 35-8, D14).
 *
 * Maps `GET /v1/study/queue` onto the closed `DailyPlanState` vocabulary:
 *   - guest or `fast_casual` track → `hidden` (no queue request is issued);
 *   - in-flight gate / queue → `loading`;
 *   - `activeTrack: null` → `no-track` (honest empty + goal-router CTA);
 *   - 403 `TONE_GATE_REQUIRED` → `gated` (tone-gate CTA);
 *   - any other failure → `error` (Alert + retry);
 *   - `standard_hsk` → `populated` with the server `degraded` flag exposed.
 *
 * The hook owns the fetch through `studyQueueService` (never `apiClient`).
 * `retry()` re-runs the request from the error state.
 */
import { useCallback, useEffect, useState } from "react";
import type { StudyQueueResponse } from "@mandarin/shared-types";
import { useAuth } from "features/auth";
import { toNormalizedError } from "shared/api";
import { usePhaseGate } from "shared/hooks";
import { ERROR_FALLBACK } from "../constants";
import { StudyQueueGatedError, fetchStudyQueue, isToneGateRequiredError } from "../services";
import type { DailyPlanState } from "../types";

export type UseDailyPlanResult = {
  status: DailyPlanState;
  plan: StudyQueueResponse | null;
  /** Server `degraded` flag — band shortfall, rendered as a text note. */
  degraded: boolean;
  errorMessage: string | null;
  retry: () => void;
};

type DailyPlanSnapshot = {
  status: DailyPlanState;
  plan: StudyQueueResponse | null;
  errorMessage: string | null;
};

const LOADING_SNAPSHOT: DailyPlanSnapshot = {
  status: "loading",
  plan: null,
  errorMessage: null,
};

const HIDDEN_SNAPSHOT: DailyPlanSnapshot = {
  status: "hidden",
  plan: null,
  errorMessage: null,
};

/**
 * Prefer the server's message when it responded; fall back to a stable
 * sentence for network/timeout failures (no HTTP status).
 */
function resolveErrorMessage(error: unknown): string {
  const normalized = toNormalizedError(error, ERROR_FALLBACK);
  if (!normalized.status) return ERROR_FALLBACK;
  const message = typeof normalized.message === "string" ? normalized.message.trim() : "";
  return message || ERROR_FALLBACK;
}

export function useDailyPlan(): UseDailyPlanResult {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { phaseGate, isLoading: phaseLoading } = usePhaseGate();
  const [reloadCount, setReloadCount] = useState(0);
  const [snapshot, setSnapshot] = useState<DailyPlanSnapshot>(LOADING_SNAPSHOT);

  const retry = useCallback(() => setReloadCount((count) => count + 1), []);

  const track = phaseGate?.track ?? null;

  useEffect(() => {
    // Guests never see the strip — hide as soon as the identity is known.
    if (!authLoading && !isAuthenticated) {
      setSnapshot((prev) => (prev.status === "hidden" ? prev : HIDDEN_SNAPSHOT));
      return;
    }

    // Identity or track still resolving — keep the loading skeleton.
    if (authLoading || phaseLoading) {
      setSnapshot((prev) => (prev.status === "loading" ? prev : LOADING_SNAPSHOT));
      return;
    }

    // `fast_casual` has no standard plan strip (D14) — never issue the request.
    if (track === "fast_casual") {
      setSnapshot((prev) => (prev.status === "hidden" ? prev : HIDDEN_SNAPSHOT));
      return;
    }

    let cancelled = false;
    setSnapshot((prev) => (prev.status === "loading" ? prev : LOADING_SNAPSHOT));

    fetchStudyQueue()
      .then((plan) => {
        if (cancelled) return;
        if (plan.activeTrack === "fast_casual") {
          setSnapshot(HIDDEN_SNAPSHOT);
          return;
        }
        if (plan.activeTrack === null) {
          setSnapshot({ status: "no-track", plan, errorMessage: null });
          return;
        }
        setSnapshot({ status: "populated", plan, errorMessage: null });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof StudyQueueGatedError || isToneGateRequiredError(error)) {
          setSnapshot({ status: "gated", plan: null, errorMessage: null });
          return;
        }
        setSnapshot({ status: "error", plan: null, errorMessage: resolveErrorMessage(error) });
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, phaseLoading, track, reloadCount]);

  return {
    status: snapshot.status,
    plan: snapshot.plan,
    degraded: snapshot.plan?.degraded === true,
    errorMessage: snapshot.errorMessage,
    retry,
  };
}
