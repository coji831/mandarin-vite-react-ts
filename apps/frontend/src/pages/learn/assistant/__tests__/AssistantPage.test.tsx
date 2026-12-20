/**
 * AssistantPage.test.tsx — Epic 43 / Story 43-08. The route container renders the detail shell with the
 * guest turn counter for guests only, and the composer is focused on open. The assistant services are
 * faked at the module boundary; no request is made.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

let mockAuthenticated = false;

vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: mockAuthenticated }),
}));

vi.mock("../../../../features/assistant/services/assistantTurnService", () => ({
  startAssistantTurn: vi.fn(),
}));

vi.mock("../../../../features/assistant/services/sseClient", () => ({
  streamTurnEvents: vi.fn(),
}));

import { AssistantPage } from "../AssistantPage";

describe("AssistantPage", () => {
  it("shows the guest turn counter to a guest and focuses the composer", () => {
    mockAuthenticated = false;
    render(<AssistantPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Assistant" })).toBeTruthy();
    expect(screen.getByText("Guest turns: 0 of 5")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Message the assistant"));
  });

  it("hides the guest turn counter for a signed-in learner", () => {
    mockAuthenticated = true;
    render(<AssistantPage />);
    expect(screen.queryByText(/Guest turns:/)).toBeNull();
    expect(screen.getByRole("button", { name: "Send" })).toBeTruthy();
  });
});
