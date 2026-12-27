/**
 * @file shared/components/SideNav/__tests__/SideNav.test.tsx
 * @description The five-tab rail (Epic 50 Story 50-2): real links, one current
 * at most, names kept when collapsed, no phase input.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { TABS } from "shared/constants";
import type { SideNavProps } from "../SideNav";
import { SideNav } from "../SideNav";

function UrlProbe() {
  const location = useLocation();
  return <span data-testid="url">{location.pathname + location.search}</span>;
}

function renderSideNav(props: Partial<SideNavProps> = {}, entry = "/") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <SideNav tabs={TABS} currentTab="today" onToggleCollapse={() => {}} {...props} />
      <UrlProbe />
    </MemoryRouter>,
  );
}

const links = () =>
  within(screen.getByRole("navigation", { name: "Main navigation" })).getAllByRole("link");

const currentLinks = () =>
  links()
    .filter((l) => l.getAttribute("aria-current") === "page")
    .map((l) => l.getAttribute("aria-label"));

describe("SideNav", () => {
  it("shows the five tabs in order, each a real link", () => {
    renderSideNav();
    expect(links().map((l) => [l.textContent, l.getAttribute("href")])).toEqual([
      ["Today", "/"],
      ["Read", "/read"],
      ["Speak", "/speak"],
      ["HSK", "/hsk"],
      ["Progress", "/progress"],
    ]);
  });

  it("marks only the current tab", () => {
    renderSideNav({ currentTab: "read" }, "/read/p_00001");
    expect(currentLinks()).toEqual(["Read"]);
  });

  it("marks none when no tab owns the page", () => {
    renderSideNav({ currentTab: null }, "/library");
    expect(currentLinks()).toEqual([]);
  });

  it("goes to the tab root from a sub-page", () => {
    renderSideNav({ currentTab: "hsk" }, "/write");
    fireEvent.click(screen.getByRole("link", { name: "HSK" }));
    expect(screen.getByTestId("url")).toHaveTextContent(/^\/hsk$/);
  });

  it("keeps the sub-state on a click at the tab root (Story 22.5)", () => {
    renderSideNav({ currentTab: "read" }, "/read?hsk=2");
    fireEvent.click(screen.getByRole("link", { name: "Read" }));
    expect(screen.getByTestId("url")).toHaveTextContent("/read?hsk=2");
  });

  it("keeps a name and tooltip on each link in the collapsed rail", () => {
    renderSideNav({ collapsed: true });
    for (const tab of TABS) {
      expect(screen.getByRole("link", { name: tab.label })).toHaveAttribute("title", tab.label);
    }
  });

  describe("collapse toggle", () => {
    it("shows the icon and label when expanded and calls back", () => {
      const onToggleCollapse = vi.fn();
      renderSideNav({ onToggleCollapse });
      const toggle = screen.getByRole("button", { name: "Collapse sidebar" });
      expect(toggle).toHaveAttribute("aria-expanded", "true");
      expect(within(toggle).getByText("Collapse")).toBeInTheDocument();
      fireEvent.click(toggle);
      expect(onToggleCollapse).toHaveBeenCalled();
    });

    it("is icon-only when collapsed", () => {
      renderSideNav({ collapsed: true });
      const toggle = screen.getByRole("button", { name: "Expand sidebar" });
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(within(toggle).queryByText("Collapse")).not.toBeInTheDocument();
    });
  });
});
