/**
 * AppTopBar — Slim global top bar hosting the account control (UserMenu).
 *
 * Story 22.4: the UserMenu lives here so the single login / user-info /
 * logout surface is always reachable at every breakpoint (desktop, collapsed
 * rail, and any future mobile drawer).
 *
 * Review N1: auth is threaded in via props (AppLayout → AppTopBar → UserMenu)
 * so this shared component stays auth-free — no `features/auth` import.
 *
 * Epic 50 Story 50-2: a screen without tabs passes `closeTo`, and the bar shows
 * a Close link there, so no such screen is a dead end.
 */
import { Button } from "@coji831/spine-react";
import { Link } from "react-router-dom";
import { Icon } from "../Icon/Icon";
import { UserMenu, type UserMenuUser } from "../UserMenu/UserMenu";
import "./AppTopBar.css";

export type AppTopBarProps = {
  /** Currently authenticated user (null for guests). */
  user: UserMenuUser | null;
  /** Whether the user is authenticated. */
  isAuthenticated: boolean;
  /** Logout handler from the auth context. */
  logout: () => Promise<void> | void;
  /** Chrome variant: standard (Browse) vs recessed (Focus). */
  variant?: "standard" | "recessed";
  /** Shows a Close link to this address (screens that have no tabs). */
  closeTo?: string;
  className?: string;
};

export function AppTopBar({
  user,
  isAuthenticated,
  logout,
  variant = "standard",
  closeTo,
  className = "",
}: AppTopBarProps) {
  const variantClass = variant === "recessed" ? "app-top-bar--recessed" : "";
  return (
    <header className={`app-top-bar flex items-center ${variantClass} ${className}`.trim()}>
      {closeTo !== undefined && (
        <Button asChild variant="ghost" className="app-top-bar__close">
          <Link to={closeTo}>
            <Icon name="cross" size={16} />
            Close
          </Link>
        </Button>
      )}
      <div className="app-top-bar__spacer flex-1" aria-hidden="true" />
      <UserMenu user={user} isAuthenticated={isAuthenticated} logout={logout} />
    </header>
  );
}
