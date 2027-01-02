/**
 * @file shared/layouts/__tests__/AppLayout.test.tsx
 * @description Tests for AppLayout: AppTopBar + the five tabs (rail and bottom
 * bar, Epic 50 Story 50-2) + Outlet. The CSS applies at a desktop width here,
 * so the rail is the one navigation in the accessibility tree and the bar is
 * `display: none`; the phone width is checked in a browser.
 *
 * Story 25-3 / A25 (BM-1 §3, L6): the shell renders chrome + <Outlet /> only.
 * It reads NO phase for navigation (the `usePhaseGate`/`effectivePhase` wiring
 * and the SideNav phase props are deleted), every tab is an ordinary
 * link for every visitor, and there is no guest region/banner/badge here —
 * guest state lives on the Browse dashboard (`features/dashboard`
 * guest Today in `features/first-visit`).
 *
 * Auth-page behavior (VisFix W5): Login AND Register must both render
 * standalone (no main nav sidebar), but the AppTopBar remains, with its Close link.
 *
 * Story 33-7: AppLayout is also the error-capture consent banner host. Tests
 * that are not exercising the banner seed `mandarin:error-capture-consent:v1 =
 * "denied"` so the banner stays out of their DOM; the dedicated consent suite
 * removes the key to reach `undecided` and covers both choices + storage throw.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { TABS } from "shared/constants";
import { ERROR_CAPTURE_CONSENT_STORAGE_KEY, getConsentStatus } from "shared/errors";
import { AppLayout } from "../AppLayout";
import { NotFoundPage } from "../../../pages/NotFoundPage";

const { mockUseAuth } = vi.hoisted(() => ({
  mockUseAuth: vi.fn(),
}));

vi.mock("features/auth", () => ({
  useAuth: mockUseAuth,
}));

function renderAppLayout(initialPath: string, initialCollapsed?: boolean) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<AppLayout initialCollapsed={initialCollapsed} />}>
          <Route path="*" element={<div>page content</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

const mainNavs = () => screen.queryAllByRole("navigation", { name: "Main navigation" });
/**
 * Current tab labels per bar, the CSS-hidden one included. Read from the DOM:
 * a `display: none` element has no accessible name for a role query to match.
 */
const currentTabs = () =>
  Array.from(document.querySelectorAll('nav[aria-label="Main navigation"]')).map((nav) =>
    Array.from(nav.querySelectorAll('a[aria-current="page"]')).map((link) => link.textContent),
  );
const menuButton = () => screen.queryByRole("button", { name: "Menu" });

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "denied");
  mockUseAuth.mockReturnValue({
    user: { displayName: "Alex", email: "alex@example.com" },
    isAuthenticated: true,
    logout: vi.fn(),
  });
});

afterEach(() => {
  localStorage.clear();
});

const mockGuest = () => {
  mockUseAuth.mockReturnValue({
    user: null,
    isAuthenticated: false,
    logout: vi.fn(),
  });
};

describe("AppLayout tabs (Epic 50 Story 50-2)", () => {
  it.each([
    ["/", "Today"],
    ["/read/p_00001", "Read"],
    ["/speak", "Speak"],
    ["/write", "HSK"],
    ["/test/quiz", "HSK"],
    ["/progress", "Progress"],
  ])("gives %s one current tab (%s) in both bars", (path, label) => {
    renderAppLayout(path);
    expect(currentTabs()).toEqual([[label], [label]]);
  });

  it("marks Today and drops the Menu on the not-found page", () => {
    render(
      <MemoryRouter initialEntries={["/does-not-exist"]}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(currentTabs()).toEqual([["Today"], ["Today"]]);
    expect(menuButton()).toBeNull();
  });

  it.each(["/library", "/settings", "/does-not-exist"])(
    "shows the tabs with none current on %s",
    (path) => {
      renderAppLayout(path);
      expect(currentTabs()).toEqual([[], []]);
    },
  );

  it.each([
    "/start",
    "/start/tone",
    "/auth/login",
    "/auth/register",
    "/test/mock",
    "/test/results",
    "/hsk/quick-test",
    "/hsk/quick-test/result",
    "/speak/prompt",
  ])("renders no tabs and no Close bar on %s, which draws its own way out", (path) => {
    renderAppLayout(path);
    expect(mainNavs()).toHaveLength(0);
    expect(screen.queryByRole("link", { name: "Close" })).toBeNull();
    expect(screen.getByText("page content")).toBeInTheDocument();
  });

  it.each([["/test/quiz?type=cloze", "/hsk"]])(
    "renders no tabs on %s and gives a Close link to %s",
    (path, exit) => {
      renderAppLayout(path);
      expect(mainNavs()).toHaveLength(0);
      expect(screen.getByRole("link", { name: "Close" })).toHaveAttribute("href", exit);
      expect(screen.getByText("page content")).toBeInTheDocument();
    },
  );

  it("has no Close link where the tabs show", () => {
    renderAppLayout("/session?type=radical");
    expect(screen.queryByRole("link", { name: "Close" })).not.toBeInTheDocument();
  });

  it("puts the bottom bar after <main>, inside the main column", () => {
    const { container } = renderAppLayout("/");
    const main = container.querySelector(".app-main > main")!;
    expect(main.nextElementSibling).toHaveClass("bottom-nav");
  });

  it("leaves every tab enabled for a guest", () => {
    mockGuest();
    renderAppLayout("/");
    const [rail] = mainNavs();
    for (const tab of TABS) {
      const link = within(rail).getByRole("link", { name: tab.label });
      expect(link).toHaveAttribute("href", tab.path);
      expect(link).not.toHaveAttribute("aria-disabled");
      expect(link).not.toHaveAttribute("tabindex");
    }
  });
});

describe("AppLayout composition (Story 22.4)", () => {
  it.each(TABS.map((tab) => tab.path))("has the Menu, with Settings in it, on %s", (path) => {
    // Sign out lives on Settings, so this is how it stays findable from a tab.
    renderAppLayout(path);
    fireEvent.click(menuButton()!);
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
  });

  it("renders the collapsed rail when initialized collapsed (has expand toggle)", () => {
    renderAppLayout("/", true);
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("renders chrome + <Outlet /> only — no guest region, banner, or badge (A25)", () => {
    // Guest state is Browse-only (BM-1 §3 / A25): the shell must never grow a
    // persistent guest affordance, because chrome is inherited by every route
    // and would occupy Focus surfaces permanently. The dashboard owns it.
    mockGuest();
    const { container } = renderAppLayout("/");

    // <main> holds the Menu and the routed page and nothing else — no injected region.
    const main = screen.getByText("page content").closest("main");
    expect(main).not.toBeNull();
    // The Menu row sits in the scroll area (wireframe title row), then the page.
    expect(Array.from(main!.children).map((el) => el.tagName)).toEqual(["HEADER", "DIV"]);
    expect(main!.querySelector("[class*='guest'], [data-testid*='guest']")).toBeNull();

    // The shell is chrome + <Outlet />: the rail and the main column, nothing else.
    const shell = container.querySelector(".app-layout")!;
    expect(Array.from(shell.children).map((el) => el.className.split(" ")[0])).toEqual([
      "side-nav",
      "app-main",
    ]);

    // No guest banner/badge/region was added to the layout.
    expect(container.querySelector("[class*='guest'], [data-testid*='guest']")).toBeNull();
    expect(screen.queryByText(/^guest$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sign up/i)).not.toBeInTheDocument();
  });
});

describe("AppLayout mode-aware chrome (dual-mode chrome law)", () => {
  it("renders a Focus route with a forced-collapsed rail and a recessed top bar", () => {
    // A session is a Focus surface. Since §4/§7 the practice sessions live on a
    // query, and the Blueprint (`/library/foundations`, wizard) is Focus outright.
    const { container } = renderAppLayout("/library/foundations");
    // The rail is mounted but forced to the icon rail, and the manual collapse
    // toggle is hidden (Focus chrome is fixed, not user-toggled).
    expect(mainNavs()).toHaveLength(1);
    expect(container.querySelector(".side-nav--collapsed")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /sidebar/i })).not.toBeInTheDocument();
    // The top bar recedes (Focus chrome).
    expect(container.querySelector(".app-top-bar--recessed")).toBeInTheDocument();
  });

  it("runs the daily run on bare /session in Focus, with the tabs hidden", () => {
    // Bare /session is the daily run (51-6): a session with no review query, so the
    // rail is hidden, and the run draws its own Close, so there is no top bar.
    const { container } = renderAppLayout("/session");
    expect(screen.queryByRole("button", { name: "Collapse sidebar" })).not.toBeInTheDocument();
    expect(container.querySelector(".app-top-bar")).not.toBeInTheDocument();
    expect(mainNavs()).toHaveLength(0);
  });

  it("draws the sign-in-ended banner on other pages, but not on the daily run that has its own sign-in action", () => {
    // The expired run screen (51-9) draws "Sign in and continue" itself; the banner would be a second control.
    mockUseAuth.mockReturnValue({
      user: null,
      isAuthenticated: false,
      sessionExpired: true,
      logout: vi.fn(),
    });
    const { unmount } = renderAppLayout("/session");
    expect(screen.queryByText("Your session ended")).not.toBeInTheDocument();
    unmount();

    renderAppLayout("/progress");
    expect(screen.getByText("Your session ended")).toBeInTheDocument();
  });

  it("keeps the review picker in Browse until a session starts", () => {
    // §4: choosing a deck is not a change of intent — with a review param that does not
    // start a session, the rail stays expanded and the top bar stays standard.
    const { container } = renderAppLayout("/session?type=radical");
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBeInTheDocument();
    expect(container.querySelector(".app-top-bar--recessed")).not.toBeInTheDocument();
  });

  it("renders a Browse route with the expanded rail and a standard top bar", () => {
    const { container } = renderAppLayout("/");
    // Browse keeps the user's collapse toggle and the standard (non-recessed) top bar.
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBeInTheDocument();
    expect(container.querySelector(".app-top-bar--recessed")).not.toBeInTheDocument();
  });

  it("keeps auth routes rail-less (no sidebar) with the standard top bar", () => {
    const { container } = renderAppLayout("/auth/login");
    expect(mainNavs()).toHaveLength(0);
    expect(container.querySelector(".app-top-bar--recessed")).not.toBeInTheDocument();
  });
});

describe("AppLayout error-capture consent banner host (Story 33-7)", () => {
  const bannerTitle = () => screen.queryByText("Help improve PinyinPal");

  it("renders the banner above <main> only while undecided", () => {
    localStorage.removeItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY);
    const { container } = renderAppLayout("/");

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Help improve PinyinPal");
    expect(screen.getByRole("button", { name: "Allow error reports" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "No thanks" })).toBeInTheDocument();

    // DOM order inside .app-main: banner root → main.
    const appMain = container.querySelector(".app-main")!;
    const children = Array.from(appMain.children);
    expect(children[0]).toContainElement(status);
    expect(children[1].tagName).toBe("MAIN");
    expect(status.closest("main")).toBeNull();
  });

  it("omits the banner when consent is already granted", () => {
    localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "granted");
    renderAppLayout("/");

    expect(bannerTitle()).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("page content")).toBeInTheDocument();
  });

  it("persists granted and unmounts the banner when Allow is chosen", () => {
    localStorage.removeItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY);
    renderAppLayout("/");

    fireEvent.click(screen.getByRole("button", { name: "Allow error reports" }));

    expect(localStorage.getItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY)).toBe("granted");
    expect(bannerTitle()).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("page content")).toBeInTheDocument();
  });

  it("persists denied and unmounts the banner when No thanks is chosen", () => {
    localStorage.removeItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY);
    renderAppLayout("/");

    fireEvent.click(screen.getByRole("button", { name: "No thanks" }));

    expect(localStorage.getItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY)).toBe("denied");
    expect(bannerTitle()).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("page content")).toBeInTheDocument();
  });

  it("treats a storage read throw as denied and renders no banner", () => {
    localStorage.removeItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY);
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });

    renderAppLayout("/");

    expect(getItem).toHaveBeenCalled();
    expect(bannerTitle()).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("page content")).toBeInTheDocument();
  });

  it("unmounts the banner without crashing when the storage write throws", () => {
    localStorage.removeItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    renderAppLayout("/");

    fireEvent.click(screen.getByRole("button", { name: "No thanks" }));

    expect(bannerTitle()).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("page content")).toBeInTheDocument();
    expect(localStorage.getItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY)).toBeNull();
  });

  it("treats Allow as default-deny when the storage write throws", () => {
    localStorage.removeItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    renderAppLayout("/");

    fireEvent.click(screen.getByRole("button", { name: "Allow error reports" }));

    // The banner unmounts, but nothing was persisted: capture re-reads storage
    // at event time and stays default-deny (never falsely granted — UIUX D-5).
    expect(bannerTitle()).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("page content")).toBeInTheDocument();
    expect(localStorage.getItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY)).toBeNull();
    expect(getConsentStatus()).toBe("undecided");
  });
});
