/**
 * @file shared/components/AppTopBar/__tests__/AppTopBar.test.tsx
 * @description The top bar and its menu (Epic 50 Story 50-3).
 */
import { describe, it, expect } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { renderWithProviders } from "src/test-utils";
import { AppTopBar, type AppTopBarProps } from "../AppTopBar";

function Probe() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid="at">
        {location.pathname} {(location.state as { from?: string } | null)?.from}
      </output>
      <button type="button" onClick={() => navigate("/progress")}>
        elsewhere
      </button>
    </>
  );
}

function renderBar(props: Partial<AppTopBarProps> = {}, route = "/") {
  return renderWithProviders(
    <Routes>
      <Route
        path="*"
        element={
          <>
            <AppTopBar isAuthenticated {...props} />
            <Probe />
          </>
        }
      />
    </Routes>,
    { route },
  );
}

const menuButton = () => screen.getByRole("button", { name: "Menu" });
const openMenu = () => {
  fireEvent.click(menuButton());
  return screen.getByRole("dialog", { name: "Menu" });
};
const itemNames = (dialog: HTMLElement) =>
  within(dialog)
    .getAllByRole("link")
    .map((link) => link.textContent);

describe("AppTopBar menu", () => {
  it("opens a dialog from the Menu button and says so", () => {
    renderBar();
    expect(menuButton()).toHaveAttribute("aria-haspopup", "dialog");
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");

    const button = menuButton();
    openMenu();

    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("lists the signed-in items in wireframe order", () => {
    renderBar();
    const dialog = openMenu();
    expect(itemNames(dialog)).toEqual([
      "Library",
      "Assistant",
      "Learning goal",
      "Listening practice",
      "Settings",
    ]);
    expect(within(dialog).getByText("Signed in. Sign out is in Settings.")).toBeInTheDocument();
  });

  it("links the learning goal and listening practice entries to their routes", () => {
    renderBar();
    const dialog = openMenu();
    expect(within(dialog).getByRole("link", { name: "Learning goal" })).toHaveAttribute(
      "href",
      "/start",
    );
    expect(within(dialog).getByRole("link", { name: "Listening practice" })).toHaveAttribute(
      "href",
      "/start/tone",
    );
  });

  it("shows neither the goal choice nor listening practice to a guest", () => {
    renderBar({ isAuthenticated: false });
    const dialog = openMenu();
    expect(within(dialog).queryByRole("link", { name: "Learning goal" })).not.toBeInTheDocument();
    expect(
      within(dialog).queryByRole("link", { name: "Listening practice" }),
    ).not.toBeInTheDocument();
  });

  it("lists the guest items in wireframe order, with no feedback entry", () => {
    renderBar({ isAuthenticated: false });
    const dialog = openMenu();
    expect(itemNames(dialog)).toEqual([
      "Create account",
      "Sign in",
      "Library",
      "Assistant",
      "Settings",
    ]);
    expect(within(dialog).queryByText(/feedback|signed in\./i)).not.toBeInTheDocument();
  });

  it.each([
    ["Sign in", "/auth/login"],
    ["Create account", "/auth/register"],
  ])("%s keeps the page the guest came from", (label, path) => {
    renderBar({ isAuthenticated: false }, "/library/grammar?level=2");
    fireEvent.click(within(openMenu()).getByRole("link", { name: label }));
    expect(screen.getByTestId("at")).toHaveTextContent(`${path} /library/grammar?level=2`);
  });

  it.each(["Escape", "Close"])("closes on %s and returns focus to the button", (how) => {
    renderBar();
    const button = menuButton();
    openMenu();

    if (how === "Escape") fireEvent.keyDown(document, { key: "Escape" });
    else fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("closes on navigation from an item and returns focus", async () => {
    renderBar();
    const button = menuButton();
    fireEvent.click(within(openMenu()).getByRole("link", { name: "Library" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByTestId("at")).toHaveTextContent("/library");
    expect(button).toHaveFocus();
  });

  it("marks the current page, and closes when that item is chosen", () => {
    renderBar({}, "/settings");
    const dialog = openMenu();
    const current = within(dialog).getByRole("link", { name: "Settings" });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(within(dialog).getByRole("link", { name: "Library" })).not.toHaveAttribute(
      "aria-current",
    );

    fireEvent.click(current);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes when the history entry changes under it", () => {
    renderBar();
    openMenu();
    // Behind the modal the page is inert, as with browser Back.
    fireEvent.click(screen.getByRole("button", { name: "elsewhere", hidden: true }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows Close and no Menu on a screen without tabs", () => {
    renderBar({ closeTo: "/hsk" });
    expect(screen.getByRole("link", { name: "Close" })).toHaveAttribute("href", "/hsk");
    expect(screen.queryByRole("button", { name: "Menu" })).not.toBeInTheDocument();
  });

  it("renders the standard variant by default and recessed on request", () => {
    const standard = renderBar();
    expect(standard.container.querySelector(".app-top-bar")).not.toHaveClass(
      "app-top-bar--recessed",
    );
    standard.unmount();

    const recessed = renderBar({ variant: "recessed" });
    expect(recessed.container.querySelector(".app-top-bar")).toHaveClass("app-top-bar--recessed");
  });
});
