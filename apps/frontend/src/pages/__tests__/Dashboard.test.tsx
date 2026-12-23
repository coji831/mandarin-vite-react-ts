/**
 * Integration Tests for Dashboard Page
 * Wireframe Sections 8.3/8.5
 *
 * Rework (§8): the dashboard is ONE primary CTA + the BM-2 wedge card + the
 * Standard HSK daily-plan strip (Epic 35 Story 35-8) + one resume row. The
 * four QuickTiles and the Current Phase card are gone (the rail already carries
 * every one of those destinations), so these tests pin the new shape instead:
 * one primary, the wedge, the strip after the wedge, and no tile grid.
 */

import { describe, it, expect, vi, beforeEach, beforeAll, afterEach, afterAll } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";
import { server } from "src/mocks/server";
import { DashboardPage } from "../dashboard/DashboardPage";
import { usePhaseGate } from "shared/hooks";
import {
  makePhaseGate,
  makeStandardPlan,
} from "../../features/dashboard/__tests__/dailyPlanFixtures";

const STUDY_QUEUE_URL = "http://localhost:3001/api/v1/study/queue";
const RECOMMENDATIONS_URL = "http://localhost:3001/api/v1/readers/recommendations";
const READERS_PASSAGES_URL = "http://localhost:3001/api/v1/readers/passages";

// Mock usePhaseGate
vi.mock("shared/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("shared/hooks")>()),
  usePhaseGate: vi.fn(),
}));

// Mock features/auth — provide a pass-through AuthProvider and a mock useAuth
// returning an authenticated user (the default state for registered users).
const { mockUseAuth } = vi.hoisted(() => ({ mockUseAuth: vi.fn() }));

vi.mock("features/auth", () => {
  const MockAuthProvider = ({ children }: { children: ReactNode }) => <>{children}</>;
  return {
    AuthProvider: MockAuthProvider,
    useAuth: mockUseAuth,
  };
});

const AUTHENTICATED_USER = {
  user: { id: "test-user", email: "test@test.com", displayName: "Test User" },
  isAuthenticated: true,
  isLoading: false,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshTokens: vi.fn(),
};

const renderWithProviders = (component: ReactNode) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("Dashboard Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue(AUTHENTICATED_USER);
    server.use(http.get(STUDY_QUEUE_URL, () => HttpResponse.json(makeStandardPlan())));
    // "Next to read" strip (Epic 39 / Story 39-7): no suggestions, so the section stays hidden.
    server.use(
      http.get(RECOMMENDATIONS_URL, () => HttpResponse.json({ data: [] })),
      http.get(READERS_PASSAGES_URL, () => HttpResponse.json({ data: [] })),
    );
  });

  it("should show loading skeleton when phase gate is loading", () => {
    (usePhaseGate as ReturnType<typeof vi.fn>).mockReturnValue({
      phaseGate: null,
      isLoading: true,
    });

    const { container } = renderWithProviders(<DashboardPage />);

    // Loading branch renders the data-resilient Skeleton shell (D.8), not the
    // old LoadingScreen. Assert the shell (aria-busy) + status skeletons exist.
    expect(container.querySelector(".page-shell[aria-busy='true']")).not.toBeNull();
    expect(screen.getAllByRole("status", { name: "Loading" }).length).toBeGreaterThan(0);

    // A11y (axe page-has-heading-one): the loading branch keeps exactly one
    // <h1> — the sr-only "Dashboard" title — so the page never loses its
    // single heading while loading (Storybook Loading story a11y check).
    expect(screen.getByRole("heading", { level: 1, name: "Dashboard" })).toBeInTheDocument();
  });

  it("should show Phase 1 welcome with the Blueprint CTA", async () => {
    (usePhaseGate as ReturnType<typeof vi.fn>).mockReturnValue({
      phaseGate: { currentPhase: 1, updatedAt: "2026-01-01" },
      isLoading: false,
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/Welcome to PinyinPal/i)).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Start with Pinyin Basics" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Hear your tone" })).toBeInTheDocument();
  });

  it("should show Phase 2+ with ONE primary CTA and no tile grid", async () => {
    (usePhaseGate as ReturnType<typeof vi.fn>).mockReturnValue({
      phaseGate: { currentPhase: 2, updatedAt: "2026-01-01" },
      isLoading: false,
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/Welcome back/i)).toBeInTheDocument();
    });
    // The phase title is an eyebrow, not a card.
    expect(screen.getByText("The Core 300")).toBeInTheDocument();
    // Exactly one primary action on the page.
    const primaries = document.querySelectorAll(".sp-btn-primary");
    expect(primaries).toHaveLength(1);
  });

  it("should not render the removed QuickTile destinations", async () => {
    (usePhaseGate as ReturnType<typeof vi.fn>).mockReturnValue({
      phaseGate: { currentPhase: 2, updatedAt: "2026-01-01" },
      isLoading: false,
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/Welcome back/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Review Characters/i)).toBeNull();
    expect(screen.queryByText(/Take Phase Quiz/i)).toBeNull();
    expect(screen.queryByText(/Study Radicals/i)).toBeNull();
    expect(screen.queryByText(/View Progress/i)).toBeNull();
  });

  it("should lead with the BM-2 wedge card", async () => {
    (usePhaseGate as ReturnType<typeof vi.fn>).mockReturnValue({
      phaseGate: { currentPhase: 3, updatedAt: "2026-01-01" },
      isLoading: false,
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Hear your tone" })).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /Continue:/ })).toBeInTheDocument();
  });

  it("mounts the daily-plan strip after the tone wedge on phase 2+", async () => {
    (usePhaseGate as ReturnType<typeof vi.fn>).mockReturnValue({
      phaseGate: { ...makePhaseGate(), currentPhase: 2 },
      isLoading: false,
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Today's standard plan" })).toBeInTheDocument(),
    );
    await waitFor(() => expect(screen.getByText("20 items")).toBeInTheDocument());

    const headings = screen.getAllByRole("heading").map((heading) => heading.textContent);
    expect(headings.indexOf("Hear your tone")).toBeLessThan(
      headings.indexOf("Today's standard plan"),
    );
    // The strip adds no primary CTA — PageHeader keeps the only one.
    expect(document.querySelectorAll(".sp-btn-primary")).toHaveLength(1);
  });

  it("does not mount the daily-plan strip on the phase 1 welcome", () => {
    (usePhaseGate as ReturnType<typeof vi.fn>).mockReturnValue({
      phaseGate: { currentPhase: 1, updatedAt: "2026-01-01" },
      isLoading: false,
    });

    renderWithProviders(<DashboardPage />);

    expect(screen.queryByRole("heading", { name: "Today's standard plan" })).toBeNull();
  });

  it("does not mount the daily-plan strip for guests", () => {
    (usePhaseGate as ReturnType<typeof vi.fn>).mockReturnValue({
      phaseGate: { ...makePhaseGate({ isGuest: true, currentPhase: 1 }), track: null },
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      ...AUTHENTICATED_USER,
      user: null,
      isAuthenticated: false,
    });

    renderWithProviders(<DashboardPage />);

    expect(screen.getByText(/Welcome to PinyinPal/i)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Today's standard plan" })).toBeNull();
  });
});
