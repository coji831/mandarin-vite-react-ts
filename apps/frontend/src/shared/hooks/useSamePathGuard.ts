/**
 * useSamePathGuard — a tab clicked while already on its root must not push the
 * bare address and drop the page's sub-state (`?tab`, `?view`, ...; Story 22.5).
 * From a sub-page the click goes through to the tab root.
 */
import { useCallback, type MouseEvent } from "react";
import { useLocation } from "react-router-dom";

export function useSamePathGuard() {
  const { pathname } = useLocation();
  return useCallback(
    (to: string) => (event: MouseEvent<HTMLAnchorElement>) => {
      // A modified click opens a new tab or window; leave it to the browser.
      const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
      if (to === pathname && !modified) event.preventDefault();
    },
    [pathname],
  );
}
