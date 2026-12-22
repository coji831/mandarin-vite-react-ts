/**
 * AdminRoute.test.tsx — Epic 47 / admin route guard. A non-admin signed-in user is redirected to the dashboard;
 * an admin sees the wrapped page; a loading session shows the loading screen and no content.
 * The auth context is faked at its hook boundary.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { User } from "../../types";

const authState: { user: User | null; isLoading: boolean } = { user: null, isLoading: false };

vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ ...authState, isAuthenticated: authState.user !== null }),
}));

import { AdminRoute } from "../AdminRoute";

const BASE_USER: User = {
  id: "u1",
  email: "learner@example.test",
  displayName: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function renderAt() {
  return render(
    <MemoryRouter initialEntries={["/admin/telemetry"]}>
      <Routes>
        <Route path="/" element={<div>Dashboard home</div>} />
        <Route
          path="/admin/telemetry"
          element={
            <AdminRoute>
              <div>Telemetry page</div>
            </AdminRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  authState.user = null;
  authState.isLoading = false;
});

describe("AdminRoute", () => {
  it("redirects a signed-in non-admin to the dashboard", () => {
    authState.user = { ...BASE_USER, isAdmin: false };
    renderAt();
    expect(screen.getByText("Dashboard home")).toBeTruthy();
    expect(screen.queryByText("Telemetry page")).toBeNull();
  });

  it("redirects when the isAdmin flag is absent (login body has no flag)", () => {
    authState.user = { ...BASE_USER };
    renderAt();
    expect(screen.getByText("Dashboard home")).toBeTruthy();
    expect(screen.queryByText("Telemetry page")).toBeNull();
  });

  it("renders the wrapped page for an admin", () => {
    authState.user = { ...BASE_USER, isAdmin: true };
    renderAt();
    expect(screen.getByText("Telemetry page")).toBeTruthy();
  });

  it("shows the loading screen and no content while the session loads", () => {
    authState.isLoading = true;
    renderAt();
    expect(screen.getByText("Checking access...")).toBeTruthy();
    expect(screen.queryByText("Telemetry page")).toBeNull();
    expect(screen.queryByText("Dashboard home")).toBeNull();
  });
});
