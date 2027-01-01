/**
 * @file hooks/useCharacterSearchBar.ts
 * @description Input state and submit handling for CharacterSearchBar. Traditional input is
 * accepted and canonicalised to the simplified form, since stroke data is keyed by it.
 * Story 18.4: Stroke Order Reference & Animations
 */

import { useState } from "react";
import { isValidHanzi } from "./useCharacterSearch";
import { useHanzi } from "shared/hooks";

export interface UseCharacterSearchBarOptions {
  onCharacterSelect: (character: string) => void;
}

export function useCharacterSearchBar({ onCharacterSelect }: UseCharacterSearchBarOptions) {
  const [searchInput, setSearchInput] = useState("");
  const { canonical } = useHanzi();

  const handleSearch = () => {
    const trimmed = searchInput.trim();
    if (trimmed && isValidHanzi(trimmed)) {
      // Traditional input is accepted; stroke data is keyed by the simplified form.
      onCharacterSelect(canonical(trimmed));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  return { searchInput, setSearchInput, handleSearch, handleKeyDown };
}
