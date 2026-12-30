/**
 * @file hooks/useReadList.ts
 * @description The read list's data and choices (Epic 54 / Story 54-2): the remembered HSK
 * level, the texts at that level in list order, and "Show an easier level" for an empty
 * level. Loading, error and empty come from `usePassages`; the API is reached only through
 * the passage service.
 */
import { useCallback, useMemo } from "react";
import { fetchPassages } from "../services/passageService";
import { useReadLevelStore } from "../stores/readLevelStore";
import { findEasierLevelWithTexts, orderReadList } from "../utils/readList";
import { usePassages } from "./usePassages";

export function useReadList() {
  const level = useReadLevelStore((s) => s.level);
  const setLevel = useReadLevelStore((s) => s.setLevel);
  const list = usePassages(level);

  const passages = useMemo(() => orderReadList(list.passages), [list.passages]);

  /** Move to the nearest lower level that has texts. Stays put when none does. */
  const showEasierLevel = useCallback(async () => {
    const easier = await findEasierLevelWithTexts(level, fetchPassages);
    if (easier !== null) setLevel(easier);
  }, [level, setLevel]);

  return {
    level,
    setLevel,
    passages,
    isLoading: list.isLoading,
    hasError: list.hasError,
    isEmpty: list.isEmpty,
    retry: list.retry,
    showEasierLevel,
  };
}
