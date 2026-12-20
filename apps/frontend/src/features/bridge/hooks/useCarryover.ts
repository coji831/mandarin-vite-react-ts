/**
 * @file hooks/useCarryover.ts
 * @description Carryover summary state machine (Epic 41 / Story 41-7).
 *
 * Maps `fetchCarryover()` onto `CarryoverStatus`:
 *   - request in flight → `loading`;
 *   - `carryover: null` (guest) → `guest`;
 *   - summary → `ready`;
 *   - any failure → `error` with a stated reason (never silent; the learner falls back to manual
 *     level placement).
 *
 * The hook owns no HTTP; it calls `bridgeService` only. `retry()` re-runs the read from `error`.
 */
import { useCallback, useEffect, useState } from "react";
import { CARRYOVER_ERROR_REASON } from "../constants";
import { fetchCarryover } from "../services";
import type { CarryoverStatus, CarryoverSummary } from "../types";

export interface UseCarryoverResult {
  status: CarryoverStatus;
  summary: CarryoverSummary | null;
  /** Stated reason when `status` is `error`; `null` otherwise. */
  reason: string | null;
  /** Re-runs the read (used from the error state). */
  retry: () => void;
}

export function useCarryover(): UseCarryoverResult {
  const [status, setStatus] = useState<CarryoverStatus>("loading");
  const [summary, setSummary] = useState<CarryoverSummary | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setReason(null);

    fetchCarryover().then(
      (result) => {
        if (cancelled) return;
        if (result === null) {
          setSummary(null);
          setStatus("guest");
          return;
        }
        setSummary(result);
        setStatus("ready");
      },
      () => {
        if (cancelled) return;
        setSummary(null);
        setReason(CARRYOVER_ERROR_REASON);
        setStatus("error");
      },
    );

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return { status, summary, reason, retry };
}
