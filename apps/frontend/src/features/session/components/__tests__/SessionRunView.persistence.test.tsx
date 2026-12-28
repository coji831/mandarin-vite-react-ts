/**
 * @file features/session/components/__tests__/SessionRunView.persistence.test.tsx
 * @description Story 51-9: the save-failure frame (a kept rating on the post-rating steps, "Try again" to read) and the
 *   sign-in ended screen (a held rating, "Sign in and continue" to the login page). The run hook is mocked.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const hook = vi.hoisted(() => ({ run: {} as Record<string, unknown> }));

vi.mock("../../hooks/useSessionRun", () => ({
  useSessionRun: () => hook.run,
}));

import { SessionRunView } from "../SessionRunView";

function runWith(overrides: Record<string, unknown>) {
  return {
    loadStatus: "ready",
    item: null,
    passage: null,
    step: "readRated",
    ratingStatus: "saved",
    lastRating: "good",
    sessionExpired: false,
    summary: { reviewed: 1, storiesRead: 0 },
    showAnswer: vi.fn(),
    skipToRead: vi.fn(),
    rate: vi.fn(),
    continueFromMiss: vi.fn(),
    readDone: vi.fn(),
    write: {
      needed: null,
      status: "idle",
      result: null,
      check: vi.fn(),
      reset: vi.fn(),
      tryAgain: vi.fn(),
    },
    checkWrite: vi.fn(),
    skipWrite: vi.fn(),
    tryAgainWrite: vi.fn(),
    writeContinue: vi.fn(),
    finish: vi.fn(),
    reload: vi.fn(),
    retryRating: vi.fn(),
    ...overrides,
  };
}

function renderView() {
  return render(
    <MemoryRouter initialEntries={["/session"]}>
      <Routes>
        <Route path="/session" element={<SessionRunView />} />
        <Route path="/auth/login" element={<h1>Sign in page</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("SessionRunView persistence states (story 51-9)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows the save-failure alert on the post-rating step when the rating is kept, and Try again retries", async () => {
    const user = userEvent.setup();
    const run = runWith({ step: "readRated", ratingStatus: "kept" });
    hook.run = run;
    renderView();

    expect(screen.getByText("That rating was not saved. It is kept here.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(run.retryRating).toHaveBeenCalledTimes(1);
  });

  it("shows the save-failure alert after a miss too, when the Again rating is kept", () => {
    hook.run = runWith({ step: "miss", ratingStatus: "kept", item: null });
    renderView();

    expect(screen.getByText("That rating was not saved. It is kept here.")).toBeInTheDocument();
  });

  it("does not show the save-failure alert when the rating was saved", () => {
    hook.run = runWith({ step: "readRated", ratingStatus: "saved" });
    renderView();

    expect(screen.queryByText("That rating was not saved. It is kept here.")).toBeNull();
  });

  it("shows the sign-in ended screen when the rating is held, and Sign in and continue goes to login", async () => {
    const user = userEvent.setup();
    hook.run = runWith({ step: "readRated", ratingStatus: "kept", sessionExpired: true });
    renderView();

    expect(screen.getByText("Your sign-in ended. Your answers are kept.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sign in and continue" }));
    expect(screen.getByRole("heading", { name: "Sign in page" })).toBeInTheDocument();
  });

  it("shows the sign-in ended screen even when the run reload that the sign-out started has failed", () => {
    // The sign-out flips isAuthenticated, so the run reloads as a guest; that reload can fail while the held rating
    // has already ended the sign-in. The expired screen wins over the load state (51-9, screen session-expired).
    hook.run = runWith({
      step: "front",
      ratingStatus: "kept",
      sessionExpired: true,
      loadStatus: "failed",
    });
    renderView();

    expect(screen.getByText("Your sign-in ended. Your answers are kept.")).toBeInTheDocument();
    expect(screen.queryByText("Could not load today's run.")).toBeNull();
  });
});
