/**
 * @file features/first-visit/components/__tests__/RegisteredOnlyRoute.test.tsx
 * @description Story 52-2: a guest at `/start` or `/start/tone` is sent to `/`; a signed-in learner gets the page; the
 *   guard waits while auth loads.
 */
import { screen } from "@testing-library/react";
import { Routes, Route } from "react-router-dom";
import { describe, expect, it } from "vitest";
import type { AuthContextValue } from "features/auth";
import { renderWithProviders } from "src/test-utils";
import { RegisteredOnlyRoute } from "../RegisteredOnlyRoute";

function renderGuarded(route: string, auth: Partial<AuthContextValue>) {
  return renderWithProviders(
    <Routes>
      <Route path="/" element={<div>Today page</div>} />
      <Route
        path="/start"
        element={
          <RegisteredOnlyRoute>
            <div>Start page</div>
          </RegisteredOnlyRoute>
        }
      />
    </Routes>,
    { route, auth },
  );
}

describe("RegisteredOnlyRoute", () => {
  it("sends a guest to Today", () => {
    renderGuarded("/start", { isAuthenticated: false, user: null });
    expect(screen.getByText("Today page")).toBeInTheDocument();
    expect(screen.queryByText("Start page")).not.toBeInTheDocument();
  });

  it("renders the page for a signed-in learner", () => {
    renderGuarded("/start", { isAuthenticated: true });
    expect(screen.getByText("Start page")).toBeInTheDocument();
  });

  it("shows the loading state while auth resolves", () => {
    renderGuarded("/start", { isAuthenticated: false, isLoading: true });
    expect(screen.queryByText("Today page")).not.toBeInTheDocument();
    expect(screen.queryByText("Start page")).not.toBeInTheDocument();
  });
});
