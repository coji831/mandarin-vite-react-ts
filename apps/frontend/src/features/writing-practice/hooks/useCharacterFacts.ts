/**
 * @file hooks/useCharacterFacts.ts
 * @description Loads the pinyin and meaning of the characters on offer, each once.
 */
import { useCallback, useEffect, useState } from "react";
import { fetchCharacterFacts } from "../services/characterFactsService";
import type { CharacterFacts } from "../types";

export interface UseCharacterFactsResult {
  facts: Readonly<Record<string, CharacterFacts>>;
  failed: boolean;
  retry: () => void;
}

export function useCharacterFacts(characters: readonly string[]): UseCharacterFactsResult {
  const [facts, setFacts] = useState<Record<string, CharacterFacts>>({});
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const key = characters.join("");

  useEffect(() => {
    let active = true;
    setFailed(false);
    for (const glyph of key) {
      fetchCharacterFacts(glyph)
        .then((found) => {
          if (active) setFacts((current) => ({ ...current, [glyph]: found }));
        })
        .catch(() => {
          if (active) setFailed(true);
        });
    }
    return () => {
      active = false;
    };
  }, [key, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { facts, failed, retry };
}
