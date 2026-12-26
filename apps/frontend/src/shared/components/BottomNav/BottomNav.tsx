/**
 * BottomNav — the five tabs as a bar at the foot of a phone screen
 * (Epic 50 Story 50-2). Spine has no bottom bar yet (spine#2), so it is local.
 *
 * Shown at 767px and below only; the SideNav rail takes over above that. The
 * hidden one is `display: none`, so a single "Main navigation" landmark exists.
 * It sits in the layout's flex flow after <main>, never over content.
 */
import { Link } from "react-router-dom";
import type { Tab, TabId } from "shared/constants";
import { useSamePathGuard } from "shared/hooks";
import { Icon } from "../Icon/Icon";
import "./BottomNav.css";

export type BottomNavProps = {
  tabs: Tab[];
  /** Tab that owns the page on screen; null when no tab does. */
  currentTab: TabId | null;
};

export function BottomNav({ tabs, currentTab }: BottomNavProps) {
  const guardSamePath = useSamePathGuard();

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          to={tab.path}
          className="bottom-nav__link"
          aria-current={tab.id === currentTab ? "page" : undefined}
          onClick={guardSamePath(tab.path)}
        >
          <Icon name={tab.icon} size={20} />
          <span>{tab.label}</span>
        </Link>
      ))}
    </nav>
  );
}
