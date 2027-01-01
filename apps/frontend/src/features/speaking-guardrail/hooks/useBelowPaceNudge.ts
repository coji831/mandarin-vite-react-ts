/**
 * @file hooks/useBelowPaceNudge.ts
 * @description Shows the below-pace nudge once per ISO week. The first time a week is seen
 * below pace it is marked seen and returned; later renders of that week return the same
 * value, and a null week clears it. Epic 37 Story 37-5.
 */

import { useEffect, useState } from "react";
import { hasSeenBelowPaceNudge, markBelowPaceNudgeSeen } from "../stores/nudgeSeenStore";

export function useBelowPaceNudge(belowPaceWeek: string | null): string | null {
  const [shownWeek, setShownWeek] = useState<string | null>(null);

  useEffect(() => {
    if (belowPaceWeek && !hasSeenBelowPaceNudge(belowPaceWeek)) {
      markBelowPaceNudgeSeen(belowPaceWeek);
      setShownWeek(belowPaceWeek);
    }
  }, [belowPaceWeek]);

  return shownWeek;
}
