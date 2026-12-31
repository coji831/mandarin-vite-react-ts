/**
 * @file hooks/useMeasureWordSelection.ts
 * @description Selected measure word for MeasureWordSection. Defaults to the canonical
 * (isDefault) entry, else the first. Selecting the current entry clears the selection.
 */

import { useState } from "react";

export interface MeasureWordOption {
  id: string;
  isDefault?: boolean;
}

export function useMeasureWordSelection<T extends MeasureWordOption>(measureWords: T[]) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected =
    (selectedId != null && measureWords.find((mw) => mw.id === selectedId)) ||
    measureWords.find((mw) => mw.isDefault) ||
    measureWords[0];

  const handleSelect = (id: string) => setSelectedId((current) => (current === id ? null : id));

  return { selected, handleSelect };
}
