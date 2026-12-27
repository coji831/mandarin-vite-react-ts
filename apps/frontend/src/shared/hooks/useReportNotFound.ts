/**
 * useReportNotFound — lets the not-found page tell the shell what it is, so the
 * shell can mark a tab and drop the Menu (wireframe `#notfound`).
 */
import { useLayoutEffect } from "react";
import { useOutletContext } from "react-router-dom";

export type NotFoundContext = { setNotFound: (value: boolean) => void };

export function useReportNotFound() {
  // Absent when the page renders outside the app shell.
  const context = useOutletContext<NotFoundContext | null | undefined>();
  const setNotFound = context?.setNotFound;
  useLayoutEffect(() => {
    setNotFound?.(true);
    return () => setNotFound?.(false);
  }, [setNotFound]);
}
