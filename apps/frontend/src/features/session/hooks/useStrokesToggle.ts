/**
 * @file features/session/hooks/useStrokesToggle.ts
 * @description Show/hide state for the daily-run write step's stroke guide.
 */

import { useCallback, useState } from "react";

export type UseStrokesToggleResult = {
  showStrokes: boolean;
  toggleStrokes: () => void;
};

export function useStrokesToggle(): UseStrokesToggleResult {
  const [showStrokes, setShowStrokes] = useState(false);
  const toggleStrokes = useCallback(() => setShowStrokes((open) => !open), []);
  return { showStrokes, toggleStrokes };
}
