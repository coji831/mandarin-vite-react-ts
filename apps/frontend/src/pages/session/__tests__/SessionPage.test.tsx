/**
 * @file pages/session/__tests__/SessionPage.test.tsx
 * @description Tests for the `/session` route split (Epic 51 / Story 51-6): bare `/session` renders the daily run; a
 *   `type` or `filter` query keeps the review. Both surfaces are mocked so only the choice is under test.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SessionPage } from "../SessionPage";

vi.mock("../../../features/session", () => ({
  SessionRunView: () => <div>daily run</div>,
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
  it("renders the daily run on bare /session", () => {
    renderAt("/session");
    expect(screen.getByText("daily run")).toBeInTheDocument();
  });

  it.each(["/session?type=word", "/session?filter=due"])("keeps the review for %s", (url) => {
    renderAt(url);
    expect(screen.getByText("review")).toBeInTheDocument();
  });
});
