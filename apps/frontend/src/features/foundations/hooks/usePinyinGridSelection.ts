/**
 * @file hooks/usePinyinGridSelection.ts
 * @description Selected initial×final combination for the sliding pinyin grid. A drag that
 * ends on a cell is not a selection.
 */

import { useCallback, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";

export interface PinyinGridSelection {
  initial: string;
  final: string;
  tones: string[];
}

export interface UsePinyinGridSelectionOptions {
  comboMap: Map<string, (string | null)[]>;
  initialMap: Map<string, string>;
  finalMap: Map<string, string>;
  isDragging: { readonly current: boolean };
}

export function usePinyinGridSelection({
  comboMap,
  initialMap,
  finalMap,
  isDragging,
}: UsePinyinGridSelectionOptions) {
  const [selected, setSelected] = useState<PinyinGridSelection | null>(null);

  const handleCellClick = useCallback(
    (e: ReactMouseEvent, initialId: string, finalId: string) => {
      // Ignore if dragging
      if (isDragging.current) return;

      const key = `${initialId}:${finalId}`;
      const tones = comboMap.get(key);
      if (!tones) return;
      const validTones = tones.filter((t): t is string => t !== null);
      if (validTones.length === 0) return;

      const initialPinyin = initialMap.get(initialId) ?? initialId;
      const finalPinyin = finalMap.get(finalId) ?? finalId;

      setSelected({ initial: initialPinyin, final: finalPinyin, tones: validTones });
    },
    [comboMap, initialMap, finalMap, isDragging],
  );

  const handleDeselect = useCallback(() => {
    setSelected(null);
  }, []);

  return { selected, handleCellClick, handleDeselect };
}
