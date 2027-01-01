/**
 * @file hooks/useDebouncedSearchInput.ts
 * @description Local input value for a search field that reports to its parent after a
 * 300 ms pause. External value changes sync in; the pending debounce is cancelled on clear
 * and on unmount.
 */

import { useEffect, useRef, useState, type ChangeEvent } from "react";

export interface UseDebouncedSearchInputResult {
  localValue: string;
  isDebouncing: boolean;
  handleChange: (e: ChangeEvent<HTMLInputElement>) => void;
  handleClear: () => void;
}

export function useDebouncedSearchInput(
  value: string,
  onChange: (value: string) => void,
): UseDebouncedSearchInputResult {
  const [localValue, setLocalValue] = useState(value);
  const [isDebouncing, setIsDebouncing] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync external value changes
  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    setIsDebouncing(true);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      onChange(newValue);
      setIsDebouncing(false);
    }, 300);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const handleClear = () => {
    setLocalValue("");
    onChange("");
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
  };

  return { localValue, isDebouncing, handleChange, handleClear };
}
