/**
 * @file router/__tests__/LearnRoutes.start.test.tsx
 * @description Route tests for `/start` and `/start/tone` (Epic 52 / Story 52-2): the path constants are exposed, a
 *   signed-in learner reaches the start screen, and a guest at either path is sent to `/`.
 */
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { AuthContextValue } from "features/auth";
import { start_page, start_tone } from "shared/constants";
import { renderWithProviders } from "src/test-utils";
import { learnRoutes } from "../LearnRoutes";

vi.mock("../../pages/learn/start/StartPage", () => ({
  StartPage: () => <div>StartPage page</div>,
}));

vi.mock("../../pages/learn/tone-gate/ToneGatePage", () => ({
  ToneGatePage: () => <div>ToneGatePage page</div>,
}));

function renderAt(route: string, auth: Partial<AuthContextValue>) {
  return renderWithProviders(
    <Routes>
      <Route path="/" element={<div>Today page</div>} />
      {learnRoutes}
    </Routes>,
    { route, auth },
  );
}

describe("learnRoutes — /start and /start/tone", () => {
  it("exposes the approved route constants", () => {
    expect(start_page).toBe("/start");
    expect(start_tone).toBe("/start/tone");
  });

  it("renders the start screen for a signed-in learner", () => {
    renderAt("/start", { isAuthenticated: true });
    expect(screen.getByText("StartPage page")).toBeInTheDocument();
  });

  it("renders the listening route for a signed-in learner", () => {
    renderAt("/start/tone", { isAuthenticated: true });
    expect(screen.getByText("ToneGatePage page")).toBeInTheDocument();
  });

  it.each(["/start", "/start/tone"])("sends a guest at %s to Today", (route) => {
    renderAt(route, { isAuthenticated: false, user: null });
    expect(screen.getByText("Today page")).toBeInTheDocument();
    expect(screen.queryByText("StartPage page")).not.toBeInTheDocument();
    expect(screen.queryByText("ToneGatePage page")).not.toBeInTheDocument();
  });
});
