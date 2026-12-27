/**
 * SideNav — the five tabs as a left rail (Epic 50 Story 50-2).
 *
 * Shown above 767px; below that the rail is `display: none` and `BottomNav`
 * takes over, so a single "Main navigation" landmark exists. The account
 * control lives in the AppTopBar (Story 22.4), so the rail holds no auth chrome.
 * No tab is ever locked or hidden by learning phase.
 *
 * The current tab comes from the shared tab list (`resolveCurrentTab`), not
 * from URL prefix matching, so sub-pages such as `/write` keep their tab.
 */
import { Link } from "react-router-dom";
import type { Tab, TabId } from "shared/constants";
import { useSamePathGuard } from "shared/hooks";
import { Icon } from "../Icon/Icon";
import "./SideNav.css";

export { SideNav };
export type { SideNavProps };

type SideNavProps = {
  tabs: Tab[];
  /** Tab that owns the page on screen; null when no tab does. */
  currentTab: TabId | null;
  /** Icon-rail mode (labels hidden). */
  collapsed?: boolean;
  /** Toggle collapse (rendered in the bottom footer slot). */
  onToggleCollapse?: () => void;
};

function SideNav({ tabs, currentTab, collapsed = false, onToggleCollapse }: SideNavProps) {
  const guardSamePath = useSamePathGuard();

  return (
    <aside
      className={`side-nav shrink-0 gap-xl bg-surface-dark border-1 border-surface ${
        collapsed ? "side-nav--collapsed" : ""
      }`}
    >
      {/* Brand row — CJK-first identity (A3, S1′a-2): hanzi mark + name + 拼音.
          Collapse toggle lives in the footer. */}
      <div className="side-nav__brand gap-sm p-xs">
        <span className="side-nav__mark" lang="zh-Hans" aria-hidden="true">
          拼
        </span>
        <span className="side-nav__title flex-1">
          PinyinPal
          <span className="side-nav__title-zh" lang="zh-Hans">
            拼音
          </span>
        </span>
      </div>

      <nav className="side-nav__links flex flex-col" aria-label="Main navigation">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            to={tab.path}
            // The collapsed rail hides the text, so the link keeps its name here.
            aria-label={tab.label}
            title={collapsed ? tab.label : undefined}
            aria-current={tab.id === currentTab ? "page" : undefined}
            onClick={guardSamePath(tab.path)}
            className="side-nav__link gap-sm radius-sm text-tertiary font-sm p-sm transition-all"
          >
            <span className="side-nav__icon font-md text-center shrink-0" aria-hidden="true">
              <Icon name={tab.icon} size={16} />
            </span>
            <span className="side-nav__label whitespace-nowrap overflow-hidden">{tab.label}</span>
          </Link>
        ))}
      </nav>

      {/* Bottom footer slot — collapse toggle pinned to the rail bottom.
          Icon + "Collapse" label when expanded, icon-only centered when collapsed. */}
      {onToggleCollapse && (
        <div className="side-nav__footer">
          <button
            type="button"
            className="side-nav__collapse-toggle flex-center bg-surface-light-5 radius-sm"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <span aria-hidden="true">
              <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={16} />
            </span>
            <span className="side-nav__footer-label font-xs text-secondary">
              {collapsed ? "" : "Collapse"}
            </span>
          </button>
        </div>
      )}
    </aside>
  );
}
