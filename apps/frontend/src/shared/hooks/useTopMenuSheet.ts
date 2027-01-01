/**
 * @file shared/hooks/useTopMenuSheet.ts
 * @description Open state for the top-bar Menu sheet. Closes the sheet whenever
 * the history entry changes (a link click or browser Back), and returns focus to
 * the Menu button on open (Safari does not focus a clicked button).
 */

import { useCallback, useState, type MouseEvent } from "react";
import { useLocation } from "react-router-dom";

export type UseTopMenuSheetResult = {
  isOpen: boolean;
  open: (event: MouseEvent<HTMLButtonElement>) => void;
  close: () => void;
};

export function useTopMenuSheet(): UseTopMenuSheetResult {
  const { key } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [seenKey, setSeenKey] = useState(key);
  if (seenKey !== key) {
    setSeenKey(key);
    setIsOpen(false);
  }

  const open = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.focus();
    setIsOpen(true);
  }, []);
  const close = useCallback(() => setIsOpen(false), []);

  return { isOpen, open, close };
}
