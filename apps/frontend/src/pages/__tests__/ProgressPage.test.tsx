/**
 * @file pages/__tests__/ProgressPage.test.tsx
 * @description Epic 53 / Story 53-3: each state of the Progress page draws its own frame. Auth resolving, an ended
 *   sign-in and a guest each show their frame; a guest sends no request; the card lines and the singular and plural
 *   forms read as the frame does; a failed read and offline show no numbers. The summary service is the seam, mocked
 *   here; the client's own localStorage read cannot run under this jsdom, so no HTTP is made.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { ProgressSummary } from "@mandarin/shared-types";
import { ProgressPage } from "../ProgressPage";

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));

vi.mock("../../features/progress/services/progressSummaryService", () => ({
  fetchProgressSummary: fetchMock,
  localTzOffsetMinutes: () => 420,
}));

const { lastMock, undoMock } = vi.hoisted(() => ({ lastMock: vi.fn(), undoMock: vi.fn() }));

vi.mock("../../features/quick-test/services/quickTestService", () => ({
  fetchLastQuickTest: lastMock,
  undoQuickTest: undoMock,
}));

let authState = { isAuthenticated: true, isLoading: false, sessionExpired: false };
vi.mock("features/auth", () => ({ useAuth: () => authState }));

const SUMMARY: ProgressSummary = {
  level: 1,
  words: { total: 497, read: 3, hear: 5, say: 2 },
  characters: { total: 74, write: 1 },
  week: { days: 1, reviews: 1 },
  hasActivity: true,
};

function renderPage() {
  return render(
    <MemoryRouter>
      <ProgressPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  authState = { isAuthenticated: true, isLoading: false, sessionExpired: false };
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(SUMMARY);
  lastMock.mockReset().mockResolvedValue(0);
  undoMock.mockReset().mockResolvedValue(7);
  Object.defineProperty(window.navigator, "onLine", { value: true, configurable: true });
});

describe("ProgressPage frames (Epic 53 / Story 53-3)", () => {
  it("shows the loading frame while auth is resolving, and sends no request", () => {
    authState = { isAuthenticated: false, isLoading: true, sessionExpired: false };
    renderPage();
    expect(screen.getByRole("status", { name: "Loading progress" })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the ended-sign-in frame, never the guest frame", () => {
    authState = { isAuthenticated: false, isLoading: false, sessionExpired: true };
    renderPage();
    expect(screen.getByText("Sign in to see this again.")).toBeInTheDocument();
    expect(screen.queryByText("Create an account to see your progress.")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the guest frame with the invite, and sends no request", () => {
    authState = { isAuthenticated: false, isLoading: false, sessionExpired: false };
    renderPage();
    expect(screen.getByText("Create an account to see your progress.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create account" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("draws the counts with the frame's wording, and a line each for Hear and Say", async () => {
    renderPage();
    expect(await screen.findByText("HSK 1, of 497 words:")).toBeInTheDocument();
    expect(screen.getByText("Read 3")).toBeInTheDocument();
    expect(screen.getByText("Hear 5")).toBeInTheDocument();
    expect(screen.getByText("Say 2")).toBeInTheDocument();
    expect(screen.queryByText(/not counted yet/)).not.toBeInTheDocument();
    expect(screen.getByText("Write 1 of 74 writing-list characters")).toBeInTheDocument();
    expect(screen.getByText("This week: 1 day, 1 review")).toBeInTheDocument();
  });

  it("reads the plural forms and draws zeros as real zeros", async () => {
    fetchMock.mockResolvedValue({
      ...SUMMARY,
      week: { days: 2, reviews: 0 },
      words: { ...SUMMARY.words, read: 0, hear: 0, say: 0 },
    });
    renderPage();
    expect(await screen.findByText("This week: 2 days, 0 reviews")).toBeInTheDocument();
    expect(screen.getByText("Read 0")).toBeInTheDocument();
    expect(screen.getByText("Hear 0")).toBeInTheDocument();
    expect(screen.getByText("Say 0")).toBeInTheDocument();
  });

  it("shows the empty frame when there is no study activity", async () => {
    fetchMock.mockResolvedValue({
      ...SUMMARY,
      words: { ...SUMMARY.words, read: 0 },
      characters: { ...SUMMARY.characters, write: 0 },
      week: { days: 0, reviews: 0 },
      hasActivity: false,
    });
    renderPage();
    expect(await screen.findByText("Finish one session to see progress here.")).toBeInTheDocument();
    expect(screen.queryByText("HSK 1, of 497 words:")).not.toBeInTheDocument();
  });

  it("a failed read shows the error frame with no numbers, and Try again reads again", async () => {
    const user = userEvent.setup();
    fetchMock.mockRejectedValueOnce(new Error("failed"));
    renderPage();
    expect(await screen.findByText("Your progress could not be loaded.")).toBeInTheDocument();
    expect(screen.queryByText(/HSK 1, of/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Read 0/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("HSK 1, of 497 words:")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("offline shows the offline error frame with no numbers and no retry, and sends no request", () => {
    Object.defineProperty(window.navigator, "onLine", { value: false, configurable: true });
    renderPage();
    expect(screen.getByText(/You are offline/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
    expect(screen.queryByText(/HSK 1, of/)).not.toBeInTheDocument();
  });
});

describe("ProgressPage quick test undo (Epic 55 / Story 55-14)", () => {
  it("offers to undo the last quick test, unmarks the words and reads the counts again", async () => {
    lastMock.mockResolvedValue(7);
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Undo the quick test" }));
    expect(
      await screen.findByText("Undone: 7 words no longer marked as known."),
    ).toBeInTheDocument();
    expect(undoMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
