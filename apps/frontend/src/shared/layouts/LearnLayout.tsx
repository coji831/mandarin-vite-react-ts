/**
 * LearnLayout component
 *
 * Layout for the content and study surfaces (`router/LearnRoutes.tsx`).
 *
 * Story 22.4: the phase-gated pill tab bar (TopNav) was removed. App
 * navigation is the five tabs in AppLayout. This layout remains a scroll
 * container around the outlet to minimize story churn.
 */
import { Outlet, useOutletContext } from "react-router-dom";
import "./LearnLayout.css";

export function LearnLayout() {
  // Passes the shell's outlet context down, so a page can hide the top Menu (useHideMenu).
  const context = useOutletContext();
  return (
    <div className="learn-layout flex flex-1 flex-col">
      <div className="learn-content flex flex-1 bg-surface-dark-alt flex-col">
        <Outlet context={context} />
      </div>
    </div>
  );
}
