/**
 * @file features/auth/components/AccountSection.tsx
 * @description The settings "Account" card (Epic 50 Story 50-3): the Profile link
 * and Sign out, which left the top bar when the Menu replaced the account control.
 * A guest has neither; their account actions are in the Menu.
 */
import { Box, Button } from "@coji831/spine-react";
import { Link, useNavigate } from "react-router-dom";
import { dashboard_page, profile_page } from "shared/constants";
import { useAuth } from "../context/AuthContext";
import "./AccountSection.css";

export function AccountSection() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  if (!isAuthenticated || !user) return null;

  const signOut = async () => {
    await logout();
    navigate(dashboard_page);
  };

  return (
    <Box variant="card" className="flex flex-col gap-sm">
      <h2 className="font-lg fw-600 text-primary m-0">Account</h2>
      <p className="account-section__name font-sm text-secondary m-0">
        Signed in as {user.displayName || user.email}
      </p>
      <Button asChild variant="secondary" className="account-section__link">
        <Link to={profile_page}>Profile</Link>
      </Button>
      <Button variant="secondary" type="button" onClick={signOut}>
        Sign out
      </Button>
    </Box>
  );
}
