/**
 * @file features/hsk/hooks/useLevelTotals.ts
 * @description The size of an HSK level for a guest, who has no Progress summary (Epic 55 / Story 55-8). A failed read
 *   leaves the totals null, and the frame then draws no count.
 */
import { useEffect, useState } from "react";
import type { HskGoalLevel, HskLevelTotals } from "@mandarin/shared-types";
import { fetchLevelTotals } from "features/progress";

export function useLevelTotals(enabled: boolean, level: HskGoalLevel): HskLevelTotals | null {
  const [totals, setTotals] = useState<HskLevelTotals | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchLevelTotals(level)
      .then((found) => {
        if (active) setTotals(found);
      })
      .catch(() => {
        if (active) setTotals(null);
      });
    return () => {
      active = false;
    };
  }, [enabled, level]);

  return totals?.level === level ? totals : null;
}
