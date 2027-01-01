/**
 * @file hooks/useSuggestionPanel.ts
 * @description Loads the suggested-characters list for SuggestionPanel. Uses the cached stroke
 * data when present, otherwise fetches once. A failed fetch leaves an empty list.
 * Story 18.4: Stroke Order Reference & Animations
 */

import { useEffect, useState, useRef } from "react";
import type { StrokeData } from "../types";
import { loadStrokeData, getCachedStrokeData } from "../utils/strokeDataLoader";

export function useSuggestionPanel(): string[] {
  const [strokeData, setStrokeData] = useState<StrokeData | null>(getCachedStrokeData());
  const fetchAttempted = useRef(false);

  useEffect(() => {
    if (strokeData) return;
    if (fetchAttempted.current) return;
    fetchAttempted.current = true;

    const loadData = async () => {
      try {
        const json = await loadStrokeData();
        setStrokeData(json);
      } catch {
        // [Foundations] Failed to load strokes data for suggestion panel
        // Error is silently handled — component shows empty state
      }
    };
    loadData();
  }, [strokeData]);

  return strokeData?.suggestedCharacters ?? [];
}
