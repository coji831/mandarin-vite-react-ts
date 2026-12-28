/**
 * Integration Tests for the `/` route (Dashboard page)
 *
 * Epic 51 / Story 51-4: a signed-in learner gets the Today screen (`TodayView`); a guest gets guest Today (Epic 52 / Story 52-5).
 * These tests pin the page's choice between the two and the loading skeleton. The Today screen's own
 * behaviour is in `features/today/components/__tests__/TodayView.test.tsx`.
 */

import { describe, it, expect, vi, beforeEach, beforeAll, afterEach, afterAll } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";
import { server } from "src/mocks/server";
import { DashboardPage } from "../dashboard/DashboardPage";
import { usePhaseGate } from "shared/hooks";
import { makePhaseGate } from "../../features/dashboard/__tests__/dailyPlanFixtures";

const STUDY_QUEUE_URL = "http://localhost:3001/api/v1/study/queue";
const RECOMMENDATIONS_URL = "http://localhost:3001/api/v1/readers/recommendations";
const READERS_PASSAGES_URL = "http://localhost:3001/api/v1/readers/passages";
const DAILY_STEPS_URL = "http://localhost:3001/api/v1/assistant/daily-steps";
const FOCUS_URL = "http://localhost:3001/api/v1/preferences/focus";
const SESSION_RUN_URL = "http://localhost:3001/api/v1/session/run";
const FIRST_RUN_URL = "http://localhost:3001/api/v1/preferences/first-run";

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
    (usePhaseGate as ReturnType<typeof vi.fn>).mockReturnValue({
      phaseGate: { currentPhase: 2, updatedAt: "2026-01-01" },
      isLoading: false,
    });
    server.use(
      http.get(STUDY_QUEUE_URL, () => HttpResponse.json({ data: [] })),
      http.get(DAILY_STEPS_URL, () =>
        HttpResponse.json({
          success: true,
          data: {
            steps: [{ kind: "review_due", count: 14, estimateMinutes: 8 }],
            totalEstimateMinutes: 8,
          },
        }),
      ),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
      http.get(SESSION_RUN_URL, () => HttpResponse.json({ success: true, data: { run: null } })),
      http.get(FIRST_RUN_URL, () =>
        HttpResponse.json({ startSkipped: false, toneCheckSkipped: false }),
      ),
    );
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

  it("should show the Today screen for a signed-in learner, with the focus toggle and one Start", async () => {
    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: "Today" })).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Everyday" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "HSK" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
    // The phase-based dashboard sections are not drawn on `/` for a signed-in learner.
    expect(screen.queryByText(/Welcome back/i)).toBeNull();
    expect(screen.queryByText(/Welcome to PinyinPal/i)).toBeNull();
  });

  it("should show guest Today with the sample offer, not Today, for a guest", () => {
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

    expect(screen.getByRole("button", { name: "Try it" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Today's standard plan" })).toBeNull();
  });
});
