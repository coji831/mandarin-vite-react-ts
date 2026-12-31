/**
 * @file hooks/usePassages.ts
 * @description Hook for fetching and managing the passage library.
 * Story 21.4: Reading UI + LexicalHub Phase 1
 *
 * Covers loading, error, retry, and empty states.
 */
import { useState, useEffect, useCallback } from "react";
import { fetchPassages } from "../services/passageService";
import type { PassageSummary } from "../types";

export function usePassages(hskLevel?: number) {
  const [passages, setPassages] = useState<PassageSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  // The level the list on screen belongs to. Until it is the chosen one, the list is loading: without
  // this, one render showed the previous level's result under the new level.
  const [loadedFor, setLoadedFor] = useState<number | undefined | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      const data = await fetchPassages(hskLevel);
      setPassages(data);
    } catch {
      setHasError(true);
    } finally {
      setLoadedFor(hskLevel);
      setIsLoading(false);
    }
  }, [hskLevel]);

  useEffect(() => {
    load();
  }, [load]);

  const pending = isLoading || loadedFor !== hskLevel;

  return {
    passages,
    isLoading: pending,
    hasError,
    /** True only when loading is complete, no error occurred, and passages array is empty. */
    isEmpty: !pending && !hasError && passages.length === 0,
    retry: load,
  };
}
