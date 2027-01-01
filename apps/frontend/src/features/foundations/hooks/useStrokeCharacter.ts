/**
 * @file features/foundations/hooks/useStrokeCharacter.ts
 * @description The character the stroke animation page shows (Story 18.4). The page lifts it so the search bar and
 *   the suggestion panel can both set it; the default is 水.
 */
import { useState } from "react";

export const DEFAULT_STROKE_CHARACTER = "水";

export interface UseStrokeCharacterResult {
  character: string;
  setCharacter: (character: string) => void;
}

export function useStrokeCharacter(): UseStrokeCharacterResult {
  const [character, setCharacter] = useState<string>(DEFAULT_STROKE_CHARACTER);
  return { character, setCharacter };
}
