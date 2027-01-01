/**
 * @file hooks/useExampleCharGrid.ts
 * @description "Show more" pagination for ExampleCharGrid. Resets only when the radical
 * changes (tracked by its first glyph), so a reveal survives re-renders.
 * VisFix W6a: Long lists are paginated.
 */

import { useEffect, useRef, useState } from "react";

/** Number of example characters shown before the "Show more" reveal. */
export const EXAMPLE_CHAR_PAGE_SIZE = 24;

export interface UseExampleCharGridResult<T> {
  visibleCharacters: T[];
  hiddenCount: number;
  canShowMore: boolean;
  showMore: () => void;
}

export function useExampleCharGrid<T extends { glyph: string }>(
  characters: T[],
): UseExampleCharGridResult<T> {
  const [showAll, setShowAll] = useState(false);
  const hasMore = characters.length > EXAMPLE_CHAR_PAGE_SIZE;

  // Reset pagination only when the radical actually changes (tracked by its first
  // glyph) — not on every re-render, which would undo a "Show more" click.
  const firstGlyphRef = useRef(characters[0]?.glyph);
  useEffect(() => {
    if (characters[0]?.glyph !== firstGlyphRef.current) {
      firstGlyphRef.current = characters[0]?.glyph;
      setShowAll(false);
    }
  }, [characters]);

  const visibleCharacters = showAll ? characters : characters.slice(0, EXAMPLE_CHAR_PAGE_SIZE);

  return {
    visibleCharacters,
    hiddenCount: characters.length - visibleCharacters.length,
    canShowMore: hasMore && !showAll,
    showMore: () => setShowAll(true),
  };
}
