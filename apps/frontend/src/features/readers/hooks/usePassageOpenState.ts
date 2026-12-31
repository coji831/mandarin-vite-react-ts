/**
 * @file features/readers/hooks/usePassageOpenState.ts
 * @description Per-open reader state: each open of a passage starts with "Show pinyin" and "Show meaning"
 * off, and restores the saved sentence once. Epic 54 / Story 54-3.
 */
import { useEffect, useState } from "react";
import { useReadingStore } from "../stores";

export interface UsePassageOpenStateResult {
  showMeaning: boolean;
  setShowMeaning: (show: boolean) => void;
  restoredSentence: number | null;
}

export function usePassageOpenState(passageId: string | undefined): UsePassageOpenStateResult {
  const [showMeaning, setShowMeaning] = useState(false);
  const [restoredSentence, setRestoredSentence] = useState<number | null>(null);
  const restoreSession = useReadingStore((s) => s.restoreSession);
  const setPinyinVisible = useReadingStore((s) => s.setPinyinVisible);

  useEffect(() => {
    if (!passageId) return;
    setPinyinVisible(false);
    setShowMeaning(false);
    setRestoredSentence(null);
    let cancelled = false;
    void restoreSession(passageId).then(() => {
      if (!cancelled) setRestoredSentence(useReadingStore.getState().currentSentence);
    });
    return () => {
      cancelled = true;
    };
  }, [passageId, restoreSession, setPinyinVisible]);

  return { showMeaning, setShowMeaning, restoredSentence };
}
