/**
 * AppTopBar — Slim global top bar holding the Menu (or, on a screen without
 * tabs, a Close link).
 *
 * Epic 50 Story 50-2: a screen without tabs passes `closeTo`, and the bar shows
 * a Close link there, so no such screen is a dead end.
 *
 * Epic 50 Story 50-3: the Menu replaces the account control. Screens without
 * tabs are single tasks (their wireframes show Close only), so they carry no
 * Menu. Auth is threaded in as a prop so this shared component stays auth-free.
 */
import { Button } from "@coji831/spine-react";
import { Link } from "react-router-dom";
import { Icon } from "../Icon/Icon";
import { TopMenu } from "./TopMenu";
import "./AppTopBar.css";

export type AppTopBarProps = {
  /** Whether the user is authenticated (picks the menu's items). */
  isAuthenticated: boolean;
  /** Chrome variant: standard (Browse) vs recessed (Focus). */
  variant?: "standard" | "recessed";
  /** Shows a Close link to this address, and no Menu (screens that have no tabs). */
  closeTo?: string;
  className?: string;
};

export function AppTopBar({
  isAuthenticated,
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
      {closeTo === undefined && <TopMenu isAuthenticated={isAuthenticated} />}
    </header>
  );
}
