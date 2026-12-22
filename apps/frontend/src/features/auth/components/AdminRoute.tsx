/**
 * AdminRoute - Route wrapper that requires the admin role (`user.isAdmin`).
 * Non-admins are redirected to the dashboard. Route-level UX only: the API AdminGuard is the enforcement point.
 * Compose inside ProtectedRoute so an unauthenticated visitor still goes to the login page.
 */

import { Navigate } from "react-router-dom";
import { root } from "shared/constants";
import { useAuth } from "../context/AuthContext";
import { LoadingScreen } from "shared/components";

type AdminRouteProps = {
  children: React.ReactNode;
};

export function AdminRoute({ children }: AdminRouteProps) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen message="Checking access..." />;
  }

  if (user?.isAdmin !== true) {
    return <Navigate to={root} replace />;
  }

  return <>{children}</>;
}
