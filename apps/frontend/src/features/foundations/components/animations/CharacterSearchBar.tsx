/**
 * @file components/CharacterSearchBar.tsx
 * @description Search input for hanzi character lookup
 * Story 18.4: Stroke Order Reference & Animations
 *
 * Controlled component pattern — the input state lives in `useCharacterSearchBar`,
 * which emits character selection via onCharacterSelect. The parent page owns the
 * selected character state.
 */

import { Box, Input } from "@coji831/spine-react";
import { Button } from "shared/components";
import { useCharacterSearchBar } from "../../hooks/useCharacterSearchBar";

export interface CharacterSearchBarProps {
  onCharacterSelect: (character: string) => void;
  compact?: boolean;
}

export function CharacterSearchBar({
  onCharacterSelect,
  compact = false,
}: CharacterSearchBarProps) {
  const { searchInput, setSearchInput, handleSearch, handleKeyDown } = useCharacterSearchBar({
    onCharacterSelect,
  });

  const containerClassName = compact
    ? "flex-center gap-xs grow-1"
    : "stroke-anim-search flex-center gap-xs";

  return compact ? (
    <div className={containerClassName}>
      <Input
        className="grow-1"
        type="text"
        placeholder="Type a character..."
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        onKeyDown={handleKeyDown}
        aria-label="Search character"
        maxLength={1}
      />
      <Button
        variant="primary"
        size="sm"
        onClick={handleSearch}
        disabled={!searchInput.trim()}
        aria-label="Search"
      >
        Search
      </Button>
    </div>
  ) : (
    <Box variant="dark-alt" padding="xs" className={containerClassName}>
      <Input
        className="grow-1"
        type="text"
        placeholder="Type a character..."
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        onKeyDown={handleKeyDown}
        aria-label="Search character"
        maxLength={1}
      />
      <Button
        variant="primary"
        size="sm"
        onClick={handleSearch}
        disabled={!searchInput.trim()}
        aria-label="Search"
      >
        Search
      </Button>
    </Box>
  );
}
