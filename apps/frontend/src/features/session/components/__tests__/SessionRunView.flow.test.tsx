/**
 * @file features/session/components/__tests__/SessionRunView.flow.test.tsx
 * @description The run's screens (Epic 51): the question shows the word, the answer shows tone-marked pinyin and the
 *   rating row, and a rating that was not sent shows the save-failure frame with its word. The services are mocked.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

const mocks = vi.hoisted(() => ({
  fetchRunQueue: vi.fn(),
  fetchRunPassage: vi.fn(),
  fetchDueTomorrow: vi.fn(),
  recordRunRating: vi.fn(),
  recordRunWrite: vi.fn(),
  resendKeptRatings: vi.fn(),
  fetchSavedRun: vi.fn(),
  saveRunPosition: vi.fn(),
  clearSavedRun: vi.fn(),
  auth: { isAuthenticated: true, user: { id: "user-1" } },
}));

vi.mock("../../services/runService", () => mocks);
vi.mock("../../services/sessionRunService", () => mocks);
vi.mock("../../../auth", () => ({ useAuth: () => mocks.auth }));
vi.mock("../../../focus", () => ({
  fetchFocus: () => Promise.resolve("hsk"),
  readGuestFocus: () => "hsk",
}));

import { SessionRunView } from "../SessionRunView";

const word = {
  id: "w1",
  itemId: "w1",
  character: "喜欢",
  pinyin: "xi3 huan5",
  meaning: "to like",
  isNew: false,
  skillDimension: "digital_recognition",
};

const renderRun = () =>
  render(
    <MemoryRouter>
      <SessionRunView />
    </MemoryRouter>,
  );

describe("SessionRunView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchRunQueue.mockResolvedValue({ items: [word], newWordsLeft: 0 });
    mocks.fetchRunPassage.mockResolvedValue(null);
    mocks.fetchSavedRun.mockResolvedValue(null);
    mocks.saveRunPosition.mockResolvedValue(null);
    mocks.recordRunRating.mockResolvedValue("kept");
  });

  it("shows the word with the question, then its pinyin, meaning and ratings, with one Close", async () => {
    renderRun();
    expect(await screen.findByText("喜欢")).toBeInTheDocument();
    expect(screen.getByText("What does it mean, and how is it said?")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Close" })).toHaveLength(1);

    await userEvent.click(screen.getByRole("button", { name: "Show answer" }));
    expect(screen.getByText("喜欢")).toBeInTheDocument();
    expect(screen.getByText("xǐhuan · to like")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Report" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Again" })).toBeInTheDocument();
  });

  it("shows the save-failure frame with the word it was for", async () => {
    renderRun();
    await userEvent.click(await screen.findByRole("button", { name: "Show answer" }));
    await userEvent.click(screen.getByRole("button", { name: "Good" }));

    expect(
      await screen.findByText("That rating was not saved. It is kept here."),
    ).toBeInTheDocument();
    expect(screen.getByText("xǐhuan · to like")).toBeInTheDocument();
  });

  it("shows the sign-in ended screen for a held rating, in the run frame", async () => {
    mocks.recordRunRating.mockResolvedValue("expired");
    renderRun();
    await userEvent.click(await screen.findByRole("button", { name: "Show answer" }));
    await userEvent.click(screen.getByRole("button", { name: "Good" }));

    expect(await screen.findByRole("button", { name: "Sign in and continue" })).toBeInTheDocument();
    // No text is left in this run, so the read part is not shown and the count is of the two parts that are (Story 54-6).
    expect(screen.getByText("Step 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});
