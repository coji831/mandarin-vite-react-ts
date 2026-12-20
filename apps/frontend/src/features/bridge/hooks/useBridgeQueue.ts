/**
 * @file hooks/useBridgeQueue.ts
 * @description Gap queue state (Epic 41 / Story 41-8 AC7).
 *
 * Maps `fetchBridgeQueue()` onto `BridgeQueueStatus` (loading, ready, guest, error) and keeps the
 * per-row complete state:
 *   - `complete(id)` calls `completeBridgeItem`; success marks the row completed;
 *   - a 409 `BRIDGE_TIER_LOCKED` marks the row locked (its locked state is shown as text, not an
 *     error page);
 *   - any other failure marks the row failed, and the learner retries by hand (no automatic retry).
 *
 * The hook owns no HTTP; it calls `bridgeService` only. `retry()` re-runs the read from `error`.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { QUEUE_ERROR_REASON } from "../constants";
import { completeBridgeItem, fetchBridgeQueue, isBridgeTierLocked } from "../services";
import type { BridgeQueueItem, BridgeQueueStatus, RowCompleteStatus } from "../types";

/** One gap-queue row with its derived lock and complete state. */
export interface QueueRow {
  item: BridgeQueueItem;
  /** True while the row is locked: by the server status, or by a 409 this session. */
  isLocked: boolean;
  completeStatus: RowCompleteStatus;
}

export interface UseBridgeQueueResult {
  status: BridgeQueueStatus;
  rows: QueueRow[];
  /** Daily cap from the queue response; `null` until the queue has loaded. */
  dailyBridgeCap: number | null;
  /** Stated reason when `status` is `error`; `null` otherwise. */
  reason: string | null;
  /** Re-runs the read (used from the error state). */
  retry: () => void;
  /** Marks one row complete. */
  complete: (bridgeItemId: string) => void;
}

export function useBridgeQueue(): UseBridgeQueueResult {
  const [status, setStatus] = useState<BridgeQueueStatus>("loading");
  const [items, setItems] = useState<BridgeQueueItem[]>([]);
  const [dailyBridgeCap, setDailyBridgeCap] = useState<number | null>(null);
  const [rowStatus, setRowStatus] = useState<Record<string, RowCompleteStatus>>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setRowStatus({});

    fetchBridgeQueue().then(
      (queue) => {
        if (cancelled) return;
        if (queue === null) {
          setItems([]);
          setDailyBridgeCap(null);
          setStatus("guest");
          return;
        }
        setItems(queue.items);
        setDailyBridgeCap(queue.dailyBridgeCap);
        setStatus("ready");
      },
      () => {
        if (cancelled) return;
        setItems([]);
        setDailyBridgeCap(null);
        setStatus("error");
      },
    );

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const complete = useCallback((bridgeItemId: string) => {
    setRowStatus((previous) => ({ ...previous, [bridgeItemId]: "submitting" }));
    completeBridgeItem(bridgeItemId).then(
      () => {
        setItems((previous) =>
          previous.map((item) =>
            item.bridgeItemId === bridgeItemId ? { ...item, unlockStatus: "completed" } : item,
          ),
        );
        setRowStatus((previous) => ({ ...previous, [bridgeItemId]: "completed" }));
      },
      (error: unknown) => {
        const next: RowCompleteStatus = isBridgeTierLocked(error) ? "locked" : "failed";
        setRowStatus((previous) => ({ ...previous, [bridgeItemId]: next }));
      },
    );
  }, []);

  const rows = useMemo<QueueRow[]>(
    () =>
      items.map((item) => {
        const completeStatus = rowStatus[item.bridgeItemId] ?? "idle";
        return {
          item,
          isLocked:
            item.unlockStatus === "locked_pending_recognition" || completeStatus === "locked",
          completeStatus,
        };
      }),
    [items, rowStatus],
  );

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return {
    status,
    rows,
    dailyBridgeCap,
    reason: status === "error" ? QUEUE_ERROR_REASON : null,
    retry,
    complete,
  };
}
