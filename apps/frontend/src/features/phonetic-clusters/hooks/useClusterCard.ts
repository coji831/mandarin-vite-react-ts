/**
 * @file hooks/useClusterCard.ts
 * @description Expand/collapse state and keyboard toggle for ClusterCard. Collapsed by default.
 * Enter and Space toggle, consistent with the collapsible tree pattern in PhoneticFamilyNode.
 */

import { useCallback, useState, type KeyboardEvent } from "react";

export interface UseClusterCardResult {
  isExpanded: boolean;
  toggleExpanded: () => void;
  handleKeyDown: (e: KeyboardEvent) => void;
}

export function useClusterCard(): UseClusterCardResult {
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleExpanded = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleExpanded();
      }
    },
    [toggleExpanded],
  );

  return { isExpanded, toggleExpanded, handleKeyDown };
}
