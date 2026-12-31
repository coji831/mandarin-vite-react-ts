/**
 * @file hooks/useTreeRootNode.ts
 * @description Expand/collapse and hub-open handlers for TreeRootNode.
 * Story 19.4: Radical Trees (Phase 3)
 */

import { useCallback, useState } from "react";
import { openHub } from "shared/store";
import type { RadicalData } from "../types";

export interface UseTreeRootNodeResult {
  isExpanded: boolean;
  toggleExpand: () => void;
  handleCollapse: () => void;
  handleRadicalClick: () => void;
}

export function useTreeRootNode(radical: RadicalData): UseTreeRootNodeResult {
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleExpand = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const handleCollapse = useCallback(() => {
    setIsExpanded(false);
  }, []);

  const handleRadicalClick = useCallback(() => {
    openHub({ entityType: "character", entityId: radical.glyph, label: radical.name_pinyin });
  }, [radical]);

  return { isExpanded, toggleExpand, handleCollapse, handleRadicalClick };
}
