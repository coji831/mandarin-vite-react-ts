/**
 * @file hooks/usePhase3Tree.ts
 * @description Loads the character list for the active radical in the Phase 3 tree view.
 * Story 19.4: Radical Trees (Phase 3)
 */

import { useState, useEffect } from "react";
import type { RadicalData } from "../types";

export type TreeCharacter = { glyph: string; pinyin: string; meaning: string };

export function usePhase3Tree(
  activeRadical: RadicalData | null,
  getCharactersForRadical: (radical: RadicalData) => Promise<TreeCharacter[]>,
): TreeCharacter[] {
  const [treeCharacters, setTreeCharacters] = useState<TreeCharacter[]>([]);

  // Fetch characters when activeRadical changes
  useEffect(() => {
    if (!activeRadical) {
      setTreeCharacters([]);
      return;
    }
    let cancelled = false;
    getCharactersForRadical(activeRadical).then((chars) => {
      if (!cancelled) {
        setTreeCharacters(chars);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeRadical, getCharactersForRadical]);

  return treeCharacters;
}
