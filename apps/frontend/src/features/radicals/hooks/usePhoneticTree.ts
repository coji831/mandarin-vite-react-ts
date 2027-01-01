/**
 * @file hooks/usePhoneticTree.ts
 * @description Family list loading, retry and phase-gated display for PhoneticTreeView.
 * Story 21.19: Radical Trees — Phonetic Tree Toggle
 */

import { useState, useEffect, useCallback } from "react";
import { getPhoneticFamilies, type PhoneticFamily } from "../services/phoneticTreeService";

/** Number of families shown in Phase 2 preview. */
export const PHASE2_PREVIEW_COUNT = 10;

export interface UsePhoneticTreeResult {
  families: PhoneticFamily[];
  displayFamilies: PhoneticFamily[];
  totalFamilyCount: number;
  isLoading: boolean;
  error: string | null;
  handleRetry: () => void;
}

export function usePhoneticTree(isPhase3: boolean): UsePhoneticTreeResult {
  const [families, setFamilies] = useState<PhoneticFamily[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFamilies = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getPhoneticFamilies();
      setFamilies(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load phonetic families";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFamilies();
  }, [fetchFamilies]);

  const handleRetry = useCallback(() => {
    fetchFamilies();
  }, [fetchFamilies]);

  return {
    families,
    displayFamilies: isPhase3 ? families : families.slice(0, PHASE2_PREVIEW_COUNT),
    totalFamilyCount: families.length,
    isLoading,
    error,
    handleRetry,
  };
}
