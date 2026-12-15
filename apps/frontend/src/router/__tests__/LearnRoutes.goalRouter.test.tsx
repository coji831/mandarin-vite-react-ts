/**
 * @file router/__tests__/LearnRoutes.goalRouter.test.tsx
 * @description Route tests for `/learn/goal-router` (Epic 30 Story 30-5):
 * the path constant is exposed, the route renders GoalRouterPage for guest and
 * registered visitors with no guard and no redirect (owner decision Q10).
 */
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { AuthContextValue } from "features/auth";
import { learn_goal_router } from "shared/constants";
import { renderWithProviders } from "src/test-utils";
import { LearnRoutes } from "../LearnRoutes";

vi.mock("../../pages/learn/goal-router/GoalRouterPage", () => ({
  GoalRouterPage: () => <div>GoalRouterPage page</div>,
}));

vi.mock("../../pages/learn/foundations/FoundationsPage", () => ({
  FoundationsPage: () => <div>FoundationsPage stub</div>,
}));

function renderAtGoalRouter(auth: Partial<AuthContextValue>) {
  return renderWithProviders(
    <Routes>
      <Route path="/learn/*" element={<LearnRoutes />} />
    </Routes>,
    { route: "/learn/goal-router", auth },
  );
}

describe("LearnRoutes — /learn/goal-router", () => {
  it("exposes the approved route constant", () => {
    expect(learn_goal_router).toBe("/learn/goal-router");
  });

  it.each([
    { label: "guest", auth: { isAuthenticated: false, user: null } },
    { label: "registered", auth: { isAuthenticated: true } },
  ] as { label: string; auth: Partial<AuthContextValue> }[])(
    "renders GoalRouterPage for a $label visitor (no guard, no redirect)",
    ({ auth }) => {
      renderAtGoalRouter(auth);

      expect(screen.getByText("GoalRouterPage page")).toBeInTheDocument();
      expect(screen.queryByText("FoundationsPage stub")).not.toBeInTheDocument();
    },
  );
});
