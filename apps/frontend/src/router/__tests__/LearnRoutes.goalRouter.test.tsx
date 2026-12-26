/**
 * @file router/__tests__/LearnRoutes.goalRouter.test.tsx
 * @description Route tests for `/start` (Epic 30 Story 30-5):
 * the path constant is exposed, the route renders GoalRouterPage for guest and
 * registered visitors with no guard and no redirect (owner decision Q10).
 */
import { screen } from "@testing-library/react";
import { Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { AuthContextValue } from "features/auth";
import { start_page } from "shared/constants";
import { renderWithProviders } from "src/test-utils";
import { learnRoutes } from "../LearnRoutes";

vi.mock("../../pages/learn/goal-router/GoalRouterPage", () => ({
  GoalRouterPage: () => <div>GoalRouterPage page</div>,
}));

vi.mock("../../pages/learn/foundations/FoundationsPage", () => ({
  FoundationsPage: () => <div>FoundationsPage stub</div>,
}));

function renderAtGoalRouter(auth: Partial<AuthContextValue>) {
  return renderWithProviders(<Routes>{learnRoutes}</Routes>, { route: "/start", auth });
}

describe("learnRoutes — /start", () => {
  it("exposes the approved route constant", () => {
    expect(start_page).toBe("/start");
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
