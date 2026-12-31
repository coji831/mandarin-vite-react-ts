/**
 * @file hooks/usePhoneticFamilyNode.ts
 * @description Expand state, lazy member enrichment and open-hub handlers for PhoneticFamilyNode.
 * Story 21.19: Radical Trees — Phonetic Tree Toggle
 */

import { useState, useCallback, useEffect, useRef } from "react";
import { openHub } from "shared/store";
import {
  enrichFamilyMembers,
  type PhoneticFamily,
  type PhoneticFamilyMember,
} from "../services/phoneticTreeService";

export interface UsePhoneticFamilyNodeResult {
  isExpanded: boolean;
  displayFamily: PhoneticFamily;
  toggleExpanded: () => void;
  handleKeyDown: (e: React.KeyboardEvent) => void;
  handleMemberClick: (member: PhoneticFamilyMember) => void;
}

export function usePhoneticFamilyNode(family: PhoneticFamily): UsePhoneticFamilyNodeResult {
  const [isExpanded, setIsExpanded] = useState(false);
  const [enrichedFamily, setEnrichedFamily] = useState<PhoneticFamily | null>(null);
  const enrichmentRef = useRef(false);

  const toggleExpanded = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleExpanded();
      }
    },
    [toggleExpanded],
  );

  const handleMemberClick = useCallback((member: PhoneticFamilyMember) => {
    openHub({ entityType: "character", entityId: member.glyph, label: member.pinyin });
  }, []);

  // Enrich members with classification data when expanded for the first time
  useEffect(() => {
    if (isExpanded && !enrichmentRef.current) {
      enrichmentRef.current = true;
      enrichFamilyMembers(family)
        .then(setEnrichedFamily)
        .catch(() => {
          // Silently fail — classification badges simply won't show
          setEnrichedFamily(family);
        });
    }
  }, [isExpanded, family]);

  return {
    isExpanded,
    displayFamily: enrichedFamily ?? family,
    toggleExpanded,
    handleKeyDown,
    handleMemberClick,
  };
}
