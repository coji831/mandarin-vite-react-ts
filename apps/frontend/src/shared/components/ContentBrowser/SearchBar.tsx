/**
 * @file components/ContentBrowser/SearchBar.tsx
 * @description Debounced search field for the content browser. The input value and the
 * 300 ms debounce live in `useDebouncedSearchInput`.
 */

import { Spinner } from "@coji831/spine-react";
import { Icon } from "shared/components";
import { useDebouncedSearchInput } from "shared/hooks";

export { SearchBar };

function SearchBar({
  value,
  onChange,
  placeholder = "Search...",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const { localValue, isDebouncing, handleChange, handleClear } = useDebouncedSearchInput(
    value,
    onChange,
  );

  return (
    <div className="search-bar__row">
      <span className="search-bar__icon op-60" aria-hidden="true">
        <Icon name="search" size={16} />
      </span>
      <input
        type="search"
        className="sp-input search-bar__input"
        value={localValue}
        onChange={handleChange}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      {localValue && (
        <button
          className="search-bar__clear btn-base p-sm"
          onClick={handleClear}
          aria-label="Clear search"
          type="button"
        >
          <Icon name="cross" size={16} aria-hidden />
        </button>
      )}
      {isDebouncing && <Spinner size="xs" />}
    </div>
  );
}
