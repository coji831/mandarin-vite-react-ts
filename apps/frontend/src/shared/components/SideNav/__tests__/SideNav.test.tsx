/**
 * @file shared/components/SideNav/__tests__/SideNav.test.tsx
 * @description Tests for SideNav — nav-only (auth-free), the Learn group,
 * desktop collapsed rail, and the Story 22.5 nav/URL sync.
 *
 * Story 25-3 / A25 inverts the old "phase gating" block: the sidebar holds no
 * user phase, so every Learn item navigates for every visitor (BM-1 §3, L6).
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { SideNavProps } from "../SideNav";
import { SideNav } from "../SideNav";
import { LEARN_NAV_ITEMS } from "shared/constants";

const navItems: SideNavProps["navItems"] = [
  { path: "/", label: "Dashboard", icon: "dashboard", exact: true },
  {
    path: "/library/foundations",
    label: "Learn",
    icon: "learn",
    exact: false,
    children: LEARN_NAV_ITEMS,
  },
  { path: "/session", label: "Review", icon: "practice", exact: false },
];

function renderSideNav(props: Partial<SideNavProps> = {}, entries?: string[]) {
  const merged: SideNavProps = {
    navItems,
    currentPath: "/",
    onToggleCollapse: () => {},
    ...props,
  };
  return render(
    <MemoryRouter initialEntries={entries ?? [merged.currentPath]}>
      <SideNav {...merged} />
    </MemoryRouter>,
  );
}

/** Renders the current router path so tests can assert (non-)navigation. */
function LocationProbe() {
  const location = useLocation();
  return <span data-testid="location">{location.pathname}</span>;
}

/** Renders the full URL (pathname + search) so tests can assert sub-state. */
function UrlProbe() {
  const location = useLocation();
  return <span data-testid="url">{location.pathname + location.search}</span>;
}

describe("SideNav", () => {
  it("renders the top-level nav links", () => {
    renderSideNav();
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dashboard/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Review/ })).toBeInTheDocument();
  });

  it("renders the Learn group children when expanded", () => {
    renderSideNav({ currentPath: "/library/grammar" });
    expect(screen.getByRole("link", { name: /Grammar/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Foundations/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Chengyu/ })).toBeInTheDocument();
  });

  it("collapses the Learn children when the group header is toggled", () => {
    renderSideNav();
    // Story 22.5: the chevron is the accordion toggle (the label navigates).
    const chevron = screen.getByRole("button", { name: /Learn section/ });
    fireEvent.click(chevron);
    expect(screen.queryByRole("link", { name: /Grammar/ })).not.toBeInTheDocument();
  });

  describe("no phase gating (A25 — Learn = no lock; BM-1 §3, L6)", () => {
    /** Full-location harness: `location` mirrors the router so clicks are observable. */
    function renderGuestAt(entry: string) {
      const url = new URL(entry, "http://localhost");
      return render(
        <MemoryRouter initialEntries={[entry]}>
          <SideNav
            navItems={navItems}
            currentPath={url.pathname}
            location={{ pathname: url.pathname, search: url.search }}
          />
          <LocationProbe />
        </MemoryRouter>,
      );
    }

    it("holds no user-phase props — deleted, not renamed (compile-time tripwire)", () => {
      // If a phase prop ever returns, under any name, this literal stops
      // erroring and `tsc -b` fails on the now-unused @ts-expect-error.
      // @ts-expect-error — A25: SideNav must never accept a user phase again.
      const legacyProps: SideNavProps = { navItems, currentPath: "/", phaseGate: 1 };
      expect(legacyProps.currentPath).toBe("/");
    });

    it("navigates to every Learn child at phase 1 (no preventDefault, no aria-disabled, no tabIndex=-1)", () => {
      renderGuestAt("/");

      for (const child of LEARN_NAV_ITEMS) {
        const link = screen.getByRole("link", { name: child.label });
        expect(link).toHaveAttribute("href", child.path);
        expect(link).not.toHaveAttribute("aria-disabled");
        expect(link).not.toHaveAttribute("tabindex");
        fireEvent.click(link);
        // The location actually moved — nothing swallowed the click.
        expect(screen.getByTestId("location")).toHaveTextContent(child.path);
      }
    });

    it("presents phase as tooltip metadata only — never as a permission prompt", () => {
      renderGuestAt("/library/foundations");

      for (const child of LEARN_NAV_ITEMS) {
        const link = screen.getByRole("link", { name: child.label });
        expect(link).toHaveAttribute("title", `${child.label} · Phase ${child.phase} of 4`);
        const title = link.getAttribute("title") ?? "";
        expect(title).not.toMatch(/unlock|locked|complete .* to|requires|available at/i);
      }
    });

    it("gives a deep-linked phase-ahead child the active pill (aria-current survives)", () => {
      // Chengyu is phase 4; a deep link at "phase 1" must still read as the
      // current page — the retired `:not(.side-nav__child--locked)` CSS guard
      // is gone, so nothing suppresses the pill.
      renderGuestAt("/library/idioms");

      const chengyu = screen.getByRole("link", { name: "Chengyu" });
      expect(chengyu).toHaveAttribute("aria-current", "page");
      expect(chengyu).toHaveClass("bg-primary-bg");
      expect(chengyu).toHaveClass("fw-600");
      expect(chengyu).not.toHaveClass("side-nav__child--locked");
    });

    it("renders a rail with no phase input available — no lock surface in either register", () => {
      // The phase props are deleted, not renamed, so there is no phase value to
      // compare against: what remains to assert is that neither the expanded
      // nor the collapsed rail renders a lock affordance at all.
      const expanded = renderGuestAt("/library/foundations");
      for (const child of LEARN_NAV_ITEMS) {
        const link = screen.getByRole("link", { name: child.label });
        expect(link).not.toHaveClass("side-nav__child--locked");
        expect(link).not.toHaveAttribute("aria-disabled");
      }
      expanded.unmount();

      // In rail mode the children are unmounted, so the group header is the only
      // Learn affordance left — it too carries no lock/disabled state.
      const rail = renderSideNav({ currentPath: "/library/foundations", collapsed: true });
      const header = rail.container.querySelector(".side-nav__group-header");
      expect(header).not.toBeNull();
      expect(header).not.toHaveAttribute("aria-disabled");
      expect(header).not.toHaveClass("side-nav__child--locked");
    });

    it("keeps the collapsed Learn group tooltip phase-free (Focus chrome stays phase-free)", () => {
      renderSideNav({ currentPath: "/library/grammar", collapsed: true });
      const header = screen.getByRole("link", { name: "Learn" });
      expect(header).toHaveAttribute("title", "Learn — Grammar");
      expect(header.getAttribute("title")).not.toMatch(/phase/i);
    });
  });

  describe("collapsed rail", () => {
    it("hides Learn children and labels in rail mode", () => {
      renderSideNav({ collapsed: true });
      expect(screen.queryByRole("link", { name: /Grammar/ })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
    });

    it("marks the collapsed group header current and titles it with the active child", () => {
      const { container } = renderSideNav({ currentPath: "/library/grammar", collapsed: true });
      // Collapsed rail renders the group header as a keyboard-reachable link
      // to the Learn default landing (Story: mode-aware chrome a11y — the
      // icon-only rail must stay keyboard/AT reachable).
      const header = container.querySelector(".side-nav__group-header");
      expect(header).not.toBeNull();
      expect(header!.tagName).toBe("A");
      expect(header).toHaveAttribute("href", "/library/foundations");
      expect(header).toHaveAttribute("aria-label", "Learn");
      expect(header).toHaveAttribute("aria-current", "page");
      expect(header).toHaveAttribute("title", "Learn — Grammar");
      // Children are unmounted in rail mode — the active child is only
      // recoverable via the header's title tooltip.
      expect(screen.queryByRole("link", { name: /Grammar/ })).not.toBeInTheDocument();
    });

    it("calls onToggleCollapse when the collapse toggle is clicked", () => {
      const onToggleCollapse = vi.fn();
      renderSideNav({ onToggleCollapse });
      fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
      expect(onToggleCollapse).toHaveBeenCalled();
    });
  });

  describe("bottom collapse toggle (footer slot)", () => {
    it("shows the icon + Collapse label when expanded", () => {
      renderSideNav();
      const toggle = screen.getByRole("button", { name: "Collapse sidebar" });
      expect(toggle).toHaveAttribute("aria-expanded", "true");
      expect(within(toggle).getByText("Collapse")).toBeInTheDocument();
      expect(toggle.querySelector("svg.lucide-chevron-left")).toBeInTheDocument();
    });

    it("shows an icon-only toggle (no label) when collapsed", () => {
      renderSideNav({ collapsed: true });
      const toggle = screen.getByRole("button", { name: "Expand sidebar" });
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(toggle.querySelector("svg.lucide-chevron-right")).toBeInTheDocument();
      expect(within(toggle).queryByText("Collapse")).not.toBeInTheDocument();
    });
  });

  describe("child hierarchy", () => {
    it('marks the active child with aria-current="page"', () => {
      renderSideNav({ currentPath: "/library/grammar" });
      const grammar = screen.getByRole("link", { name: /Grammar/ });
      expect(grammar).toHaveAttribute("aria-current", "page");
    });

    it("marks the Learn group header current when a child is active (expanded)", () => {
      renderSideNav({ currentPath: "/library/grammar" });
      // Story 22.5: aria-current lives on the label link (default landing);
      // the chevron button is the accordion toggle and carries aria-expanded.
      const label = screen.getByRole("link", { name: /Learn/ });
      expect(label).toHaveAttribute("aria-current", "page");
      const grammar = screen.getByRole("link", { name: /Grammar/ });
      expect(grammar).toHaveAttribute("aria-current", "page");
    });

    it("does not mark the Learn group header current on unrelated routes", () => {
      renderSideNav({ currentPath: "/library" });
      const label = screen.getByRole("link", { name: /Learn/ });
      expect(label).not.toHaveAttribute("aria-current");
    });

    it("never dims or disables a Learn child (the locked class is retired — A25)", () => {
      renderSideNav({ currentPath: "/library/foundations" });
      const children = document.querySelectorAll(".side-nav__child");
      expect(children).toHaveLength(LEARN_NAV_ITEMS.length);
      children.forEach((child) => {
        expect(child).not.toHaveClass("side-nav__child--locked");
        expect(child).not.toHaveAttribute("aria-disabled");
        expect(child).not.toHaveAttribute("tabindex");
      });
      // The active Foundations child IS current — and so is every other row's
      // ability to become current.
      const foundations = screen.getByRole("link", { name: /Foundations/ });
      expect(foundations).toHaveAttribute("aria-current", "page");
    });

    it("keeps a deep-linked phase-ahead child fully styled and current", () => {
      // Deep-link to Grammar (phase 2) with no phase input at all: NavLink sets
      // aria-current="page" and the active pill classes apply unconditionally.
      renderSideNav({ currentPath: "/library/grammar" });
      const grammar = screen.getByRole("link", { name: /Grammar/ });
      expect(grammar).toHaveAttribute("aria-current", "page");
      expect(grammar).not.toHaveClass("side-nav__child--locked");
      expect(grammar).toHaveClass("bg-primary-bg");
      expect(grammar).toHaveClass("fw-600");
    });
  });

  describe("Story 22.5 — nav/URL sync", () => {
    // Full-location harness: `location` prop mirrors the router entry so the
    // same-path guard compares against the real sub-state.
    function renderUrlAware(entry: string) {
      const url = new URL(entry, "http://localhost");
      return render(
        <MemoryRouter initialEntries={[entry]}>
          <SideNav
            navItems={navItems}
            currentPath={url.pathname}
            location={{ pathname: url.pathname, search: url.search }}
          />
          <UrlProbe />
        </MemoryRouter>,
      );
    }

    it("builds Learn child `to` from defaultParams (bare canonical today)", () => {
      renderSideNav({ currentPath: "/library/foundations" });
      const foundations = screen.getByRole("link", { name: /Foundations/ });
      expect(foundations).toHaveAttribute("href", "/library/foundations");
      const radicals = screen.getByRole("link", { name: /Radicals/ });
      expect(radicals).toHaveAttribute("href", "/library/radicals");
    });

    it("same-path child click is a no-op that preserves the sub-state", () => {
      renderUrlAware("/library/foundations?tab=tones");
      const foundations = screen.getByRole("link", { name: /Foundations/ });
      fireEvent.click(foundations);
      // No navigation performed — `?tab=tones` is preserved, nothing stacked.
      expect(screen.getByTestId("url")).toHaveTextContent("/library/foundations?tab=tones");
    });

    it("cross-item child click lands on the bare canonical path (sub-state dropped)", () => {
      renderUrlAware("/library/foundations?tab=tones");
      fireEvent.click(screen.getByRole("link", { name: /Radicals/ }));
      expect(screen.getByTestId("url")).toHaveTextContent("/library/radicals");
    });

    it("keeps the active child highlight regardless of search params", () => {
      renderUrlAware("/library/foundations?tab=tones");
      const foundations = screen.getByRole("link", { name: /Foundations/ });
      expect(foundations).toHaveAttribute("aria-current", "page");
    });

    it("Learn group header label navigates to /library/foundations (default landing)", () => {
      renderUrlAware("/library/radicals");
      const label = screen.getByRole("link", { name: /Learn/ });
      expect(label).toHaveAttribute("href", "/library/foundations");
      fireEvent.click(label);
      expect(screen.getByTestId("url")).toHaveTextContent("/library/foundations");
    });

    it("Learn group header label same-page click preserves the sub-state", () => {
      renderUrlAware("/library/foundations?tab=tones");
      fireEvent.click(screen.getByRole("link", { name: /Learn/ }));
      expect(screen.getByTestId("url")).toHaveTextContent("/library/foundations?tab=tones");
    });

    it("chevron button is the accordion toggle (aria-expanded stays on the toggle)", () => {
      renderSideNav();
      const chevron = screen.getByRole("button", { name: /Learn section/ });
      expect(chevron).toHaveAttribute("aria-expanded", "true");
      expect(chevron).toHaveAttribute("aria-controls", "side-nav-group-learn");
      // Toggling collapses the children without navigating.
      fireEvent.click(chevron);
      expect(screen.queryByRole("link", { name: /Grammar/ })).not.toBeInTheDocument();
    });
  });
});
