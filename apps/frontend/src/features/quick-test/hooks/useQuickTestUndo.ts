/**
 * @file features/quick-test/hooks/useQuickTestUndo.ts
 * @description The undo the quick test result promises "in Progress": how many words the last test marked, and the
 * action that unmarks them. A failed read shows nothing; a failed undo keeps the button.
 */
import { useCallback, useEffect, useState } from "react";
import { fetchLastQuickTest, undoQuickTest } from "../services";

export type QuickTestUndoStatus = "idle" | "undoing" | "undone" | "failed";

export interface UseQuickTestUndoResult {
  /** Words that can be unmarked, or that were just unmarked; 0 draws nothing. */
  count: number;
  status: QuickTestUndoStatus;
  undo: () => Promise<void>;
}

export function useQuickTestUndo(enabled: boolean, onUndone: () => void): UseQuickTestUndoResult {
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState<QuickTestUndoStatus>("idle");

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchLastQuickTest()
      .then((marked) => {
        if (active) setCount(marked);
      })
      .catch(() => {
        if (active) setCount(0);
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  const undo = useCallback(async () => {
    setStatus("undoing");
    try {
      setCount(await undoQuickTest());
      setStatus("undone");
      onUndone();
    } catch {
      setStatus("failed");
    }
  }, [onUndone]);

  return { count, status, undo };
}
