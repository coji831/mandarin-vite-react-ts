/**
 * @file useReviewSources.ts
 * @description Hook that checks available review sources and their item counts.
 *
 * Calls the backend API to determine how many items are available under each
 * source filter (due, recent, all) for a given content type. Exposes loading
 * state so UI can prevent interactions until data is ready.
 *
 * Epic 35 / Story 35-3 (D7): the selected type is a canonical `SRS_ITEM_TYPES`
 * value; a legacy alias (`pinyin`, `tones`, `radicals`, `char-radical`) passed
 * as `initialType` normalizes to its canonical member.
 */
import { useEffect, useState } from "react";
import { normalizeReviewItemType } from "@mandarin/shared-constants";
import type { ReviewSource } from "../types";
import { reviewService } from "../services/reviewService";

export interface SourceCounts {
  due: number;
  recent: number;
  all: number; // -1 means "always available"
}

type UseReviewSourcesReturn = {
  /** Source availability counts (keyed by source name) */
  sourceCounts: SourceCounts;
  /** Whether availability is being checked */
  checking: boolean;
  /** The counts could not be read; they are unknown, not zero */
  checkFailed: boolean;
  /** The content type being checked */
  selectedType: string;
  /** Change the content type (triggers re-check) */
  setSelectedType: (type: string) => void;
  /** The currently selected source */
  selectedSource: ReviewSource;
  /** Change the selected source */
  setSelectedSource: (source: ReviewSource) => void;
};

/**
 * Check available review sources for a given content type.
 * "all" is always available (-1). Due and recent are checked via API with limit=1.
 * Automatically switches to "all" if the current source has no items.
 */
export function useReviewSources(initialType?: string): UseReviewSourcesReturn {
  const [selectedType, setSelectedType] = useState(
    () => normalizeReviewItemType(initialType) ?? "pinyin-syllable",
  );
  const [selectedSource, setSelectedSource] = useState<ReviewSource>("due");
  const [sourceCounts, setSourceCounts] = useState<SourceCounts>({
    due: 0,
    recent: 0,
    all: -1,
  });
  const [checking, setChecking] = useState(true);
  const [checkFailed, setCheckFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const checkAvailability = async () => {
      setChecking(true);
      setCheckFailed(false);
      try {
        const [dueResult, recentResult] = await Promise.allSettled([
          reviewService.fetchItems("due", selectedType, 1),
          reviewService.fetchItems("recent", selectedType, 1),
        ]);

        const counts: SourceCounts = {
          due: dueResult.status === "fulfilled" ? dueResult.value.length : 0,
          recent: recentResult.status === "fulfilled" ? recentResult.value.length : 0,
          all: -1,
        };

        if (!cancelled) {
          setCheckFailed(dueResult.status === "rejected" || recentResult.status === "rejected");
          setSourceCounts(counts);
          // Auto-switch if current selection is now unavailable
          setSelectedSource((prev) => {
            if (counts.due === 0 && prev === "due") return "all";
            if (counts.recent === 0 && prev === "recent") return "all";
            return prev;
          });
        }
      } catch {
        if (!cancelled) {
          setSourceCounts({ due: 0, recent: 0, all: -1 });
          setCheckFailed(true);
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    };
    checkAvailability();
    return () => {
      cancelled = true;
    };
  }, [selectedType]);

  return {
    sourceCounts,
    checking,
    checkFailed,
    selectedType,
    setSelectedType,
    selectedSource,
    setSelectedSource,
  };
}
