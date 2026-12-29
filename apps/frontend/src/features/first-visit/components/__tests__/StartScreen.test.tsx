/**
 * @file features/first-visit/components/__tests__/StartScreen.test.tsx
 * @description Story 52-2 integration: the start screen with real hook and view, services mocked at the boundary.
 *   Covers the preset choice, Continue (saves focus and goal, opens listening practice), Continue back to the linking
 *   page, Skip (records the skip, opens Today), a failed skip still opening Today, and a failed save showing the notice
 *   with the choice kept.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  focus: { value: "everyday" as "everyday" | "hsk", isLoading: false },
  putFocus: vi.fn(),
  submitGoalDecision: vi.fn(),
  putFirstRunSkip: vi.fn(),
}));

vi.mock("features/focus", () => ({
  useFocus: () => ({ focus: mocks.focus.value, isLoading: mocks.focus.isLoading }),
  putFocus: mocks.putFocus,
}));

vi.mock("features/goal-router", () => ({
  submitGoalDecision: mocks.submitGoalDecision,
}));

vi.mock("../../services/firstRunService", () => ({
  putFirstRunSkip: mocks.putFirstRunSkip,
}));

import { START_CHOICE_ANSWERS } from "../../constants";
import { StartScreen } from "../StartScreen";

function renderStart(initial: { pathname: string; state?: unknown } = { pathname: "/start" }) {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="/" element={<div>Today page</div>} />
        <Route path="/start" element={<StartScreen />} />
        <Route path="/start/tone" element={<div>Listening practice page</div>} />
        <Route path="/read" element={<div>Read page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

const everydayRadio = () => screen.getByRole("radio", { name: "Everyday talk" });
const hskRadio = () => screen.getByRole("radio", { name: "HSK exam" });

describe("StartScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.focus.value = "everyday";
    mocks.focus.isLoading = false;
    mocks.putFocus.mockResolvedValue("everyday");
    mocks.submitGoalDecision.mockResolvedValue({});
    mocks.putFirstRunSkip.mockResolvedValue({ startSkipped: true, toneCheckSkipped: false });
  });

  it("presets the choice to the saved focus", () => {
    mocks.focus.value = "hsk";
    renderStart();
    expect(hskRadio()).toBeChecked();
    expect(everydayRadio()).not.toBeChecked();
  });

  it("defaults to Everyday talk when no focus is saved", () => {
    renderStart();
    expect(everydayRadio()).toBeChecked();
  });

  it("Continue saves the focus and the goal, then opens listening practice", async () => {
    renderStart();
    fireEvent.click(hskRadio());
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Listening practice page")).toBeInTheDocument();
    expect(mocks.putFocus).toHaveBeenCalledWith("hsk");
    expect(mocks.submitGoalDecision).toHaveBeenCalledWith(START_CHOICE_ANSWERS.hsk);
  });

  it("Continue from a goal link returns to the linking page", async () => {
    renderStart({ pathname: "/start", state: { from: "/read" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Read page")).toBeInTheDocument();
  });

  it("Skip records the skip and opens Today", async () => {
    renderStart();
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));

    expect(await screen.findByText("Today page")).toBeInTheDocument();
    expect(mocks.putFirstRunSkip).toHaveBeenCalledWith("start", true);
    expect(mocks.putFocus).not.toHaveBeenCalled();
  });

  it("a failed skip write still opens Today", async () => {
    mocks.putFirstRunSkip.mockRejectedValue(new Error("offline"));
    renderStart();
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));

    expect(await screen.findByText("Today page")).toBeInTheDocument();
  });

  it("a failed save shows the notice, keeps the choice and offers Try again", async () => {
    mocks.submitGoalDecision.mockRejectedValue(new Error("server"));
    renderStart();
    fireEvent.click(hskRadio());
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("We could not save your choice.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(hskRadio()).toBeChecked();
    expect(screen.queryByText("Listening practice page")).not.toBeInTheDocument();
  });

  it("a retry after a failed save succeeds and opens listening practice", async () => {
    mocks.submitGoalDecision.mockRejectedValueOnce(new Error("server"));
    renderStart();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByText("We could not save your choice.");

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(screen.getByText("Listening practice page")).toBeInTheDocument());
  });
});
