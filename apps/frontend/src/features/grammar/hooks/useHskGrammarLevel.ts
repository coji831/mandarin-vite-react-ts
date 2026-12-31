/**
 * @file features/grammar/hooks/useHskGrammarLevel.ts
 * @description The HSK level the grammar-by-level page shows (Epic 55 / Story 55-10). It starts from the HSK goal (the
 *   server for a signed-in learner, the device for a guest; HSK 1 when none is set) and holds the level the learner
 *   picked on the page, which wins over the goal.
 */
import { useState } from "react";
import type { HskGoalLevel } from "@mandarin/shared-types";
import { DEFAULT_HSK_LEVEL, useHskGoal } from "features/hsk";

export interface UseHskGrammarLevelResult {
  level: HskGoalLevel;
  /** Shows the given level instead of the goal's level. */
  pickLevel: (level: HskGoalLevel) => void;
}

export function useHskGrammarLevel(signedIn: boolean): UseHskGrammarLevelResult {
  const goal = useHskGoal(signedIn);
  const [picked, setPicked] = useState<HskGoalLevel | null>(null);
  const level: HskGoalLevel = picked ?? goal.level ?? DEFAULT_HSK_LEVEL;
  return { level, pickLevel: setPicked };
}
