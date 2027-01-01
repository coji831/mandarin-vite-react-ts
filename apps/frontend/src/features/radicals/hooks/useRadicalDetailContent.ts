/**
 * @file hooks/useRadicalDetailContent.ts
 * @description Example-character loading for RadicalDetailContent: fetches via the radicals
 * service unless characters are supplied as a prop (Storybook), with retry.
 * Story 19.2: Radical Detail Card
 */

import { useState, useEffect, useCallback } from "react";
import type { RadicalData } from "../types";
import { radicalsService } from "../services/radicalsService";
import type { ExampleCharacter } from "../components/RadicalDetailContent";

export interface UseRadicalDetailContentResult {
  effectiveCharacters: ExampleCharacter[];
  effectiveCharsLoading: boolean;
  effectiveCharsError: string | null;
  fetchCharacters: () => Promise<void>;
}

export function useRadicalDetailContent(
  radical: RadicalData,
  charactersProp?: ExampleCharacter[],
): UseRadicalDetailContentResult {
  const [characters, setCharacters] = useState<ExampleCharacter[]>([]);
  const [charsLoading, setCharsLoading] = useState(!charactersProp);
  const [charsError, setCharsError] = useState<string | null>(null);

  const fetchCharacters = useCallback(async () => {
    setCharsLoading(true);
    setCharsError(null);
    try {
      const result = await radicalsService.getRadicalCharacters(radical.id);
      setCharacters(result.characters);
    } catch {
      setCharsError("Failed to load example characters for this radical.");
    } finally {
      setCharsLoading(false);
    }
  }, [radical.id]);

  useEffect(() => {
    // Storybook mode — characters provided via prop; skip the API fetch.
    if (charactersProp) return;
    fetchCharacters();
  }, [fetchCharacters, charactersProp]);

  return {
    effectiveCharacters: charactersProp ?? characters,
    effectiveCharsLoading: charactersProp ? false : charsLoading,
    effectiveCharsError: charactersProp ? null : charsError,
    fetchCharacters,
  };
}
