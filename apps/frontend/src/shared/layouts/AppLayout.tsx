/**
 * AppLayout component
 *
 * Root layout for the entire application.
 *
 * Story 22.4: composes the Menu + the five tabs + <main>
 * Outlet. Sidebar collapse state is persisted via localStorage.
 *
 * Epic 50 Story 50-2: the tabs are a left rail (SideNav) above 767px and a
 * bottom bar (BottomNav) below. The screens listed in `constants/tabs.ts`
 * render neither; there the top bar holds a Close link instead.
 *
 * Story 25-3 / A25: the shell renders chrome + <Outlet /> only and reads NO
 * phase for navigation — `usePhaseGate`/`effectivePhase` and the SideNav
 * `phaseGate`/`requiredPhase` props are gone. Guest state is Browse-only and
 * lives on the dashboard (guest Today, `features/first-visit`), never here:
 * chrome is inherited by every route, so a guest region in this file would
 * occupy Focus surfaces permanently. Don't add one.
 *
 * S2 (session = route, not modal): the app-wide HubModal is gone. The hub is a
 * standalone cross-page PEEK instead (rework-proposal §0): HubSheet is mounted
 * once here, portalled to <body>, so it floats above the top bar and over the
 * rail and the origin surface is never unmounted. It is a navigator, not a
 * session, so it changes no chrome and owns one history entry per open.
 *
 * Phase 2 (original note): Sidebar redesign — replaces top navbar with left
 * sidebar. Uses shared SideNav component for the sidebar.
 *
 * Story 33-7 (UIUX Surface 2, D-5): the shell is also the host for the
 * error-capture consent banner. It reads `getConsentStatus()` once into local
 * state and renders `ErrorCaptureConsentBanner` between `AppTopBar` and
 * `<main className="app-content">` only while consent is `undecided`.
 * `onAllow` / `onDecline` persist the choice (`setConsentStatus`) and update
 * the local state to the effective outcome so the banner unmounts without a
 * reload. A storage read throw already degrades to `denied` in
 * `getConsentStatus()` (no banner); a failed write on Allow (blocked storage)
 * cannot persist consent, so the host treats it as `denied` (default-deny,
 * UIUX D-5) rather than falsely reporting it as granted.
 */
import { useState } from "react";
import type { MenuContext, NotFoundContext } from "shared/hooks";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Alert } from "@coji831/spine-react";

import { login_page, progress_exams_page, progress_page, session_page } from "../constants/paths";
import {
  resolvePageMode,
  chromeForMode,
  resolveCurrentTab,
  resolveTabHiddenExit,
  hasOwnExit,
} from "../constants/pageChrome";
import { TABS } from "../constants/tabs";
import { AppTopBar, BottomNav, ErrorCaptureConsentBanner, SideNav } from "shared/components";
import { getConsentStatus, setConsentStatus as persistConsentStatus } from "shared/errors";
// NOTE (deliberate exception): AppLayout (shared) imports from features for the
// two app-wide surfaces that MUST be mounted once at the shell — the account
// chrome from `features/auth` (`isAuthenticated`, `sessionExpired`) and the
// lexical hub peek sheet from `features/lexical-hub/components`. Post-A25
// (Story 25-3) the shell reads no phase, so sign-in state here is account chrome,
// not gating. Both shared → feature inversions are intentional and should NOT be
// refactored away by future audits (allowlisted in
// `scripts/check-module-boundaries.mjs`).
import { useAuth } from "features/auth";
import { HubSheet } from "features/lexical-hub/components";
import "./AppLayout.css";

export { AppLayout };

const SIDEBAR_COLLAPSE_KEY = "mandarin:sidebar-collapsed";

function AppLayout({ initialCollapsed }: { initialCollapsed?: boolean } = {}) {
  const { isAuthenticated, sessionExpired } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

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

  // Mode-aware chrome (dual-mode chrome law, page-archetypes.md §0): the mode
  // comes from the page's archetype, not per-page hacks. Focus = rail collapsed
  // + recessed top bar; Browse = rail expanded + standard top bar; auth = no rail
  // (the top bar remains, with its Close link, so auth pages are never a dead end).
  const mode = resolvePageMode(location.pathname, location.search);
  const chrome = chromeForMode(mode);
  const isFocusMode = mode === "focus";

  // Screens without tabs (tabs.ts) show a Close link in the top bar instead.
  const closeTo = resolveTabHiddenExit(location.pathname, location.search);
  const showTabs = closeTo === null;
  // The not-found page reports itself: an unknown address that no tab owns marks Today,
  // and the screen carries no Menu (wireframe `#notfound`).
  const [isNotFound, setNotFound] = useState(false);
  // A page with its own title row (Epic 53 / Story 53-4) reports that it draws no Menu; its tabs stay.
  const [menuHidden, setMenuHidden] = useState(false);
  const showMenu = showTabs && !isNotFound && !menuHidden;
  const currentTab = resolveCurrentTab(location.pathname) ?? (isNotFound ? "today" : null);
  const isAuthPage = mode === "auth";
  // The daily run (bare /session) draws its own sign-in action on the expired screen (51-9), so the top banner is not
  // drawn there: one sign-in control per screen, at the primary size.
  const isDailyRun = closeTo !== null && location.pathname === session_page;
  const pageDrawsSignIn =
    location.pathname === progress_page || location.pathname === progress_exams_page;

  return (
    <div className="app-layout flex">
      {showTabs && (
        <SideNav
          tabs={TABS}
          currentTab={currentTab}
          // Focus mode forces the collapsed icon rail (dual-mode chrome law);
          // Browse keeps the user's persisted collapse choice. The manual
          // collapse toggle is Browse-only — Focus chrome is fixed.
          collapsed={isFocusMode || collapsed}
          onToggleCollapse={isFocusMode ? undefined : handleToggleCollapse}
        />
      )}

      <div className="app-main flex flex-col flex-1">
        {!showTabs && !isDailyRun && !hasOwnExit(location.pathname) && (
          <AppTopBar
            isAuthenticated={isAuthenticated}
            variant={chrome.topbar === "recessed" ? "recessed" : "standard"}
            closeTo={closeTo}
          />
        )}
        {consentStatus === "undecided" && (
          <ErrorCaptureConsentBanner
            onAllow={handleAllowErrorReports}
            onDecline={handleDeclineErrorReports}
          />
        )}
        {sessionExpired && !isAuthPage && !isDailyRun && (
          <Alert
            tone="warn"
            title="Your session ended"
            // The Progress pages draw their own primary Sign in in the page frame, so the banner keeps its message
            // only: one sign-in control per screen (Epic 53 / Story 53-3).
            action={
              pageDrawsSignIn
                ? undefined
                : {
                    label: "Sign in again",
                    onClick: () =>
                      navigate(login_page, {
                        state: { from: location.pathname + location.search },
                      }),
                  }
            }
          >
            Sign in again to keep saving your work.
          </Alert>
        )}
        <main className={`app-content flex flex-col flex-1${showMenu ? " app-content--menu" : ""}`}>
          {/* Inside the scroll area, so Menu sits on the title row and scrolls with it. */}
          {showMenu && (
            <AppTopBar
              isAuthenticated={isAuthenticated}
              variant={chrome.topbar === "recessed" ? "recessed" : "standard"}
              className="app-top-bar--inline"
            />
          )}
          <Outlet
            context={{ setNotFound, setMenuHidden } satisfies NotFoundContext & MenuContext}
          />
        </main>
        {/* In the flex flow after <main>, so it never covers content or focus. */}
        {showTabs && <BottomNav tabs={TABS} currentTab={currentTab} />}
      </div>
      {/* The hub peek lives OUTSIDE .app-content and portals to <body>: it must
          never be a child of a page's scroll container. */}
      <HubSheet />
    </div>
  );
}
