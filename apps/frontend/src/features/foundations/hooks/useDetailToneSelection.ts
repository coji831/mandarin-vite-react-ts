/**
 * @file hooks/useDetailToneSelection.ts
 * @description Active tone for the pinyin DetailPanel; starts on the first available tone.
 */

import { useState } from "react";

export interface UseDetailToneSelectionResult {
  activeTone: string;
  setActiveTone: (tone: string) => void;
}

export function useDetailToneSelection(defaultTone: string): UseDetailToneSelectionResult {
  const [activeTone, setActiveTone] = useState(defaultTone);
  return { activeTone, setActiveTone };
}
