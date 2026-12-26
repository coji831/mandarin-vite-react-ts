/**
 * @file shared/components/BottomNav/__tests__/BottomNav.test.tsx
 * @description The phone tab bar: five real links in order, one current at most.
 * Tests apply the CSS at a desktop width, where the bar is `display: none`, so
 * the bar is read from the DOM. The breakpoint itself is checked in a browser.
 */
import { describe, it, expect } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { TABS, type TabId } from "shared/constants";
import { BottomNav } from "../BottomNav";

function UrlProbe() {
  const location = useLocation();
  return <span data-testid="url">{location.pathname + location.search}</span>;
}

function renderBar(currentTab: TabId | null, entry = "/") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <BottomNav tabs={TABS} currentTab={currentTab} />
      <UrlProbe />
    </MemoryRouter>,
  );
}

const nav = () => document.querySelector<HTMLElement>('nav[aria-label="Main navigation"]')!;
const links = () => Array.from(nav().querySelectorAll("a"));
const readLink = () => within(nav()).getByText("Read").closest("a")!;

describe("BottomNav", () => {
  it("shows Today, Read, Speak, HSK, Progress as links with text", () => {
    renderBar("today");
    expect(links().map((l) => l.textContent)).toEqual([
      "Today",
      "Read",
      "Speak",
      "HSK",
      "Progress",
    ]);
    expect(links().map((l) => l.getAttribute("href"))).toEqual([
      "/",
      "/read",
      "/speak",
      "/hsk",
      "/progress",
    ]);
  });

  it("marks only the current tab", () => {
    renderBar("hsk", "/write");
    const current = links().filter((l) => l.getAttribute("aria-current") === "page");
    expect(current.map((l) => l.textContent)).toEqual(["HSK"]);
  });

  it("marks none when no tab owns the page", () => {
    renderBar(null, "/library");
    expect(links().every((l) => !l.hasAttribute("aria-current"))).toBe(true);
  });

  it("goes to the tab root from a sub-page", () => {
    renderBar("read", "/read/p_00001");
    fireEvent.click(readLink());
    expect(screen.getByTestId("url")).toHaveTextContent(/^\/read$/);
  });

  it("keeps the sub-state on a click at the tab root", () => {
    renderBar("read", "/read?hsk=2");
    fireEvent.click(readLink());
    expect(screen.getByTestId("url")).toHaveTextContent("/read?hsk=2");
  });
});
