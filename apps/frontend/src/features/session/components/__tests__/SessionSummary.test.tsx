/**
 * @file features/session/components/__tests__/SessionSummary.test.tsx
 * @description Tests the summary at the end of the run (Epic 51 / Story 51-8): the counts it draws, the three buttons'
 *   targets, and the stubs it does not draw ("3 moved up" and the next-review count: epic 53; the guest account button
 *   routes to register: epic 52).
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

  it("shows Session done and the run's counts", () => {
    render(<SessionSummary reviewed={14} storiesRead={1} onOneMoreRound={onOneMoreRound} />);

    expect(screen.getByRole("heading", { name: "Session done" })).toBeTruthy();
    expect(screen.getByText("14 reviewed · 1 story read")).toBeTruthy();
    expect(screen.getByText("Next review: tomorrow")).toBeTruthy();
  });

  it("uses the plural for zero and many stories", () => {
    render(<SessionSummary reviewed={0} storiesRead={0} onOneMoreRound={onOneMoreRound} />);
    expect(screen.getByText("0 reviewed · 0 stories read")).toBeTruthy();
  });

  it("does not draw the moved-up or the next-review count (stubs: epic 53)", () => {
    render(<SessionSummary reviewed={3} storiesRead={1} onOneMoreRound={onOneMoreRound} />);

    expect(screen.queryByText(/moved up/)).toBeNull();
    expect(screen.queryByText(/about .* words/)).toBeNull();
  });

  it("One more short round starts a new run", () => {
    render(<SessionSummary reviewed={1} storiesRead={1} onOneMoreRound={onOneMoreRound} />);

    fireEvent.click(screen.getByRole("button", { name: "One more short round" }));
    expect(onOneMoreRound).toHaveBeenCalledTimes(1);
  });

  it("Save by creating an account routes to register (stub: epic 52)", () => {
    render(<SessionSummary reviewed={1} storiesRead={1} onOneMoreRound={onOneMoreRound} />);

    fireEvent.click(screen.getByRole("button", { name: "Save by creating an account" }));
    expect(mocks.navigate).toHaveBeenCalledWith("/auth/register");
  });

  it("Back to Today goes to the Today route", () => {
    render(<SessionSummary reviewed={1} storiesRead={1} onOneMoreRound={onOneMoreRound} />);

    fireEvent.click(screen.getByRole("button", { name: "Back to Today" }));
    expect(mocks.navigate).toHaveBeenCalledWith("/");
  });
});
