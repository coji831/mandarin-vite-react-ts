/**
 * @file features/first-visit/components/RegisteredOnlyRoute.tsx
 * @description Route guard for the first-visit steps (Epic 52 / Story 52-2): `/start` and `/start/tone` are for
 *   signed-in learners. A guest is sent to `/` (Today). Waits for auth to resolve before deciding.
 */
import { Navigate } from "react-router-dom";
import { useAuth } from "features/auth";
import { LoadingScreen } from "shared/components";
import { dashboard_page } from "shared/constants";

export function RegisteredOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen message="Checking authentication..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to={dashboard_page} replace />;
  }

  return <>{children}</>;
}
