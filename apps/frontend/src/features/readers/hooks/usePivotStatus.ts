/**
 * @file hooks/usePivotStatus.ts
 * @description Reader pivot status for the reading route (Epic 40 / Story 40-6).
 *
 * The server is the only source: `pivoted` (effective now) and the preview gate
 * (`eligible` and not `acknowledged`) come from GET /v1/progression/pivot-status.
 * The hook never derives the reader mode; the passage response still carries it.
 *
 * States: `idle` (disabled: a guest is never asked), `loading`, `ready`, `error`.
 * Only `ready` can report `pivoted` or show the preview, so loading, error and guest
 * all read as pre-pivot. A refresh after acknowledgment is a new attempt: the state
 * goes back to `loading` and the old answer is not trusted until the new one lands.
 * Acknowledgment is a POST, not a status write; it is followed by a status refresh.
 */
import { useCallback, useEffect, useState } from "react";
import type { PivotStatusResponse } from "../types/api";
import {
  acknowledgePivotPreview,
  fetchPivotStatus,
  getLastKnownPivotStatus,
} from "../services/pivotStatusService";

export type PivotStatusState = "idle" | "loading" | "ready" | "error";

export type UsePivotStatusResult = {
  state: PivotStatusState;
  /** True only when ready and the server says the pivot is effective. */
  pivoted: boolean;
  /** True only when ready, eligible, and the preview has not been acknowledged. */
  needsPreview: boolean;
  /** True while the acknowledgment POST is in flight. */
  acknowledging: boolean;
  /**
   * True when the last acknowledgment POST failed. A separate flag from `state`: the
   * status itself loaded fine, so the reader stays pre-pivot with the status intact and
   * the page offers a retry of the acknowledgment (not a status reload).
   */
  acknowledgeFailed: boolean;
  /** Confirms the preview. Resolves true on success, false when the POST failed. */
  acknowledge: () => Promise<boolean>;
  /** Asks the status again (used by the error state's retry). */
  retry: () => void;
  /** The loaded status, only when ready; null in every other state. */
  status: PivotStatusResponse | null;
  /**
   * The last status this page session loaded, only when the state is error (the
   * readiness diagnostic shows it while offline). Null otherwise.
   */
  lastKnown: PivotStatusResponse | null;
};

type StatusResult = {
  attempt: number;
  status: PivotStatusResponse | null;
  failed: boolean;
};

export function usePivotStatus(enabled: boolean): UsePivotStatusResult {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<StatusResult | null>(null);
  const [acknowledging, setAcknowledging] = useState(false);
  const [acknowledgeFailed, setAcknowledgeFailed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const requested = attempt;
    fetchPivotStatus()
      .then((status) => {
        if (!cancelled) setResult({ attempt: requested, status, failed: false });
      })
      .catch(() => {
        if (!cancelled) setResult({ attempt: requested, status: null, failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, attempt]);

  const acknowledge = useCallback(async (): Promise<boolean> => {
    setAcknowledging(true);
    setAcknowledgeFailed(false);
    try {
      await acknowledgePivotPreview();
    } catch {
      // Acknowledgment failure is not a status-load failure: the status result is kept.
      setAcknowledging(false);
      setAcknowledgeFailed(true);
      return false;
    }
    setAcknowledging(false);
    setAttempt((n) => n + 1);
    return true;
  }, []);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // Derived, never stored: a result from an earlier attempt is loading again.
  let state: PivotStatusState;
  if (!enabled) state = "idle";
  else if (result === null || result.attempt !== attempt) state = "loading";
  else if (result.failed) state = "error";
  else state = "ready";

  const status = state === "ready" ? (result?.status ?? null) : null;
  const lastKnown = state === "error" ? getLastKnownPivotStatus() : null;

  return {
    state,
    pivoted: status?.pivoted === true,
    needsPreview: status !== null && status.eligible && !status.acknowledged,
    acknowledging,
    acknowledgeFailed,
    acknowledge,
    retry,
    status,
    lastKnown,
  };
}
