/**
 * @file hooks/useAppLayoutState.ts
 * @description Shell state for AppLayout: the error-capture consent posture (default-deny,
 * Story 33-7 / UIUX D-5), the persisted sidebar collapse (Browse only), and the flags a page
 * reports up through the menu context (not-found, menu hidden).
 */

import { useState } from "react";
import { getConsentStatus, setConsentStatus as persistConsentStatus } from "../errors";

export const SIDEBAR_COLLAPSE_KEY = "mandarin:sidebar-collapsed";

export interface UseAppLayoutStateOptions {
  initialCollapsed?: boolean;
}

export function useAppLayoutState({ initialCollapsed }: UseAppLayoutStateOptions = {}) {
  // Error-capture consent (Story 33-7): `getConsentStatus()` is default-deny —
  // absent is `undecided` (banner shown), a storage read throw is `denied`
  // (banner hidden). Local state makes the chosen transition unmount instantly.
  const [consentStatus, setConsentStatus] = useState(() => getConsentStatus());

  const handleAllowErrorReports = () => {
    // UIUX D-5: if the write cannot persist, capture stays default-deny —
    // never report the host as "granted" when storage rejected the choice.
    setConsentStatus(persistConsentStatus("granted") ? "granted" : "denied");
  };

  const handleDeclineErrorReports = () => {
    // Whether or not the write persists, the effective posture is denied.
    persistConsentStatus("denied");
    setConsentStatus("denied");
  };

  // Sidebar collapse state (desktop rail) — persisted so the user's choice sticks.
  // `initialCollapsed` overrides the stored value (used by stories/tests).
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (initialCollapsed !== undefined) return initialCollapsed;
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(next));
      } catch {
        // Storage unavailable — collapse still applies for this session.
      }
      return next;
    });
  };

  // The not-found page reports itself: an unknown address that no tab owns marks Today,
  // and the screen carries no Menu (wireframe `#notfound`).
  const [isNotFound, setNotFound] = useState(false);
  // A page with its own title row (Epic 53 / Story 53-4) reports that it draws no Menu; its tabs stay.
  const [menuHidden, setMenuHidden] = useState(false);

  return {
    consentStatus,
    handleAllowErrorReports,
    handleDeclineErrorReports,
    collapsed,
    handleToggleCollapse,
    isNotFound,
    setNotFound,
    menuHidden,
    setMenuHidden,
  };
}
