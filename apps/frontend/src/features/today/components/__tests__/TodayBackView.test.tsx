/**
 * @file components/__tests__/TodayBackView.test.tsx
 * @description Integration test for the `today-back` screen: the notice, the plan card and the two routes (Epic 51 /
 *   Story 51-4). No focus toggle is drawn.
 */
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { TodayBackView } from "../TodayBackView";

const STEP_LIST = {
  steps: [{ kind: "review_due" as const, count: 8, estimateMinutes: 8 }],
  totalEstimateMinutes: 8,
  newWordsLeft: 0,
  dueTomorrow: 0,
  daysSinceLastActivity: null,
};

function renderBack() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<TodayBackView stepList={STEP_LIST} />} />
        <Route path="/session" element={<h1>Session run</h1>} />
        <Route path="/progress" element={<h1>Progress</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("TodayBackView", () => {
  it("shows the welcome notice, the plan card and no focus toggle", () => {
    renderBack();

    expect(
      screen.getByText("Welcome back. Here is a small session; the rest can wait."),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "About 5 minutes" })).toBeInTheDocument();
    expect(screen.getByText("Review 8 words")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Focus" })).toBeNull();
  });

  it("starts a small session at /session", async () => {
    const user = userEvent.setup();
    renderBack();

    await user.click(screen.getByRole("button", { name: "Start small" }));

    expect(await screen.findByRole("heading", { name: "Session run" })).toBeInTheDocument();
  });

  it("opens Progress from See everything waiting", async () => {
    const user = userEvent.setup();
    renderBack();

    await user.click(screen.getByRole("button", { name: "See everything waiting" }));

    expect(await screen.findByRole("heading", { name: "Progress" })).toBeInTheDocument();
  });
});
