/**
 * @file features/session/components/__tests__/SessionSummary.test.tsx
 * @description The summary at the end of the run (Epic 51 / Story 51-8): the counts, tomorrow's review and the buttons.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: () => mocks.navigate };
});

import { SessionSummary } from "../SessionSummary";

describe("SessionSummary (story 51-8)", () => {
  const onOneMoreRound = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const props = { movedUp: 3, dueTomorrow: 10, signedIn: false };

  it("shows Session done, the run's counts and tomorrow's review", () => {
    render(
      <SessionSummary
        {...props}
        signedIn
        reviewed={14}
        storiesRead={1}
        onOneMoreRound={onOneMoreRound}
      />,
    );

    expect(screen.getByRole("heading", { name: "Session done" })).toBeTruthy();
    expect(screen.getByText("14 reviewed · 3 moved up · 1 story read")).toBeTruthy();
    expect(screen.getByText("Next review: tomorrow, about 10 words")).toBeTruthy();
  });

  it("says no next review when nothing is due tomorrow, and the account button for a learner", () => {
    render(
      <SessionSummary
        reviewed={0}
        movedUp={0}
        storiesRead={0}
        dueTomorrow={0}
        signedIn
        onOneMoreRound={onOneMoreRound}
      />,
    );

    expect(screen.getByText("0 reviewed · 0 moved up · 0 stories read")).toBeTruthy();
    expect(screen.queryByText(/Next review/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Save by creating an account" })).toBeNull();
  });

  it("says no next review to a guest, whose ratings are not kept", () => {
    render(
      <SessionSummary {...props} reviewed={5} storiesRead={1} onOneMoreRound={onOneMoreRound} />,
    );

    expect(screen.queryByText(/Next review/)).toBeNull();
  });

  it("One more short round starts a new run", () => {
    render(
      <SessionSummary {...props} reviewed={1} storiesRead={1} onOneMoreRound={onOneMoreRound} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "One more short round" }));
    expect(onOneMoreRound).toHaveBeenCalledTimes(1);
  });

  it("Save by creating an account routes to register (stub: epic 52)", () => {
    render(
      <SessionSummary {...props} reviewed={1} storiesRead={1} onOneMoreRound={onOneMoreRound} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Save by creating an account" }));
    expect(mocks.navigate).toHaveBeenCalledWith("/auth/register");
  });

  it("Back to Today goes to the Today route", () => {
    render(
      <SessionSummary {...props} reviewed={1} storiesRead={1} onOneMoreRound={onOneMoreRound} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Back to Today" }));
    expect(mocks.navigate).toHaveBeenCalledWith("/");
  });
});
