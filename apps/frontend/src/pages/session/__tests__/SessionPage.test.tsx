/**
 * @file pages/session/__tests__/SessionPage.test.tsx
 * @description Tests for the `/session` route split (Epic 51 / Story 51-6; Epic 52 / Story 52-5): a signed-in bare
 *   `/session` renders the daily run; a guest gets the one-word sample; a `type` or `filter` query keeps the review for
 *   everyone. The surfaces are mocked so only the choice is under test.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SessionPage } from "../SessionPage";

const auth = vi.hoisted(() => ({
  value: { isAuthenticated: true, isLoading: false, sessionExpired: false },
}));

vi.mock("../../../features/auth", () => ({
  useAuth: () => auth.value,
}));
vi.mock("../../../features/session", () => ({
  SessionRunView: () => <div>daily run</div>,
}));
vi.mock("../../../features/first-visit", () => ({
  GuestSample: () => <div>guest sample</div>,
}));
vi.mock("../../practices/ReviewPage", () => ({
  ReviewPage: () => <div>review</div>,
}));

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <SessionPage />
    </MemoryRouter>,
  );
}

describe("SessionPage", () => {
  beforeEach(() => {
    auth.value = { isAuthenticated: true, isLoading: false, sessionExpired: false };
  });

  it("renders the daily run on bare /session for a signed-in learner", () => {
    renderAt("/session");
    expect(screen.getByText("daily run")).toBeInTheDocument();
  });

  it("renders the one-word sample on bare /session for a guest", () => {
    auth.value = { isAuthenticated: false, isLoading: false, sessionExpired: false };
    renderAt("/session");
    expect(screen.getByText("guest sample")).toBeInTheDocument();
    expect(screen.queryByText("daily run")).toBeNull();
  });

  it("keeps the daily run when the sign-in ends, not the guest sample", () => {
    auth.value = { isAuthenticated: false, isLoading: false, sessionExpired: true };
    renderAt("/session");
    expect(screen.getByText("daily run")).toBeInTheDocument();
    expect(screen.queryByText("guest sample")).toBeNull();
  });

  it.each(["/session?type=word", "/session?filter=due"])("keeps the review for %s", (url) => {
    renderAt(url);
    expect(screen.getByText("review")).toBeInTheDocument();
  });

  it.each(["/session?type=word", "/session?filter=due"])(
    "keeps the review for a guest at %s",
    (url) => {
      auth.value = { isAuthenticated: false, isLoading: false, sessionExpired: false };
      renderAt(url);
      expect(screen.getByText("review")).toBeInTheDocument();
    },
  );
});
