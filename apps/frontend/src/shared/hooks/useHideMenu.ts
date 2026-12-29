/**
 * useHideMenu — lets a page with its own title row (Back, no Menu) tell the shell to drop the inline Menu while
 * keeping the tabs (Epic 53 / Story 53-4, wireframe `exams`). It is not the not-found flag: no tab is marked.
 */
import { useLayoutEffect } from "react";
import { useOutletContext } from "react-router-dom";

export type MenuContext = { setMenuHidden: (value: boolean) => void };

export function useHideMenu() {
  // Absent when the page renders outside the app shell.
  const context = useOutletContext<MenuContext | null | undefined>();
  const setMenuHidden = context?.setMenuHidden;
  useLayoutEffect(() => {
    setMenuHidden?.(true);
    return () => setMenuHidden?.(false);
  }, [setMenuHidden]);
}
