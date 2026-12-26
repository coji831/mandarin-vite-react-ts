/**
 * @file features/auth/components/__tests__/AccountSection.test.tsx
 * @description Sign out and the Profile link on Settings (Epic 50 Story 50-3).
 */
import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { renderWithProviders, type RenderWithProvidersOptions } from "src/test-utils";
import { AccountSection } from "../AccountSection";

function renderSection(auth: RenderWithProvidersOptions["auth"]) {
  return renderWithProviders(
    <Routes>
      <Route path="/settings" element={<AccountSection />} />
      <Route path="/" element={<div>Today page</div>} />
    </Routes>,
    { route: "/settings", auth },
  );
}

const signedIn = {
  isAuthenticated: true,
  user: {
    id: "u1",
    email: "alex@example.com",
    displayName: "Alex",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
};

describe("AccountSection", () => {
  it("links to Profile", () => {
    renderSection(signedIn);
    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute("href", "/profile");
  });

  it("signs out and goes to Today", async () => {
    const logout = vi.fn().mockResolvedValue(undefined);
    renderSection({ ...signedIn, logout });
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByText("Today page")).toBeInTheDocument();
    expect(logout).toHaveBeenCalledOnce();
  });

  it("shows nothing to a guest", () => {
    renderSection({ isAuthenticated: false, user: null });
    expect(screen.queryByRole("heading", { name: "Account" })).not.toBeInTheDocument();
  });
});
