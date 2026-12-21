/**
 * MadeForYouPage.test.tsx — Epic 44 / Story 44-07. The route container composes the detail shell with one task card and
 * exactly one primary button, shows the single h1, and sends no request on render.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: true, isLoading: false }),
}));

vi.mock("shared/api", () => ({
  apiClient: { post: vi.fn() },
}));

import { apiClient } from "shared/api";
import { MadeForYouPage } from "../MadeForYouPage";

describe("MadeForYouPage", () => {
  it("renders one h1, the task card and exactly one primary button, with no request on render", () => {
    const { container } = render(
      <MemoryRouter>
        <MadeForYouPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Made for you" })).toBeTruthy();
    expect(screen.getByText("Your lesson task")).toBeTruthy();
    expect(container.querySelectorAll(".sp-btn-primary")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Build my lesson" })).toBeTruthy();
    expect(vi.mocked(apiClient.post)).not.toHaveBeenCalled();
  });
});
