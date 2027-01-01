/**
 * HskPage.test.tsx — Epic 55 / Story 55-8. The HSK page draws the signed-in, guest, new, resume and error frames from
 * the goal, Progress and the saved run. Each boundary is faked at its service; a guest sends no request.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ProgressSummary } from "@mandarin/shared-types";
import { GUEST_HSK_GOAL_KEY } from "features/hsk";
import { HskPage } from "../HskPage";

const fetchSummary = vi.fn();
const fetchGoal = vi.fn();
const fetchSavedRun = vi.fn();
const fetchTotals = vi.fn();
let signedIn = true;

vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: signedIn, isLoading: false }),
}));
vi.mock("features/progress/services/progressSummaryService", () => ({
  fetchProgressSummary: (...a: unknown[]) => fetchSummary(...a),
  fetchLevelTotals: (...a: unknown[]) => fetchTotals(...a),
  localTzOffsetMinutes: () => 0,
}));
const putGoal = vi.fn();
vi.mock("features/hsk/services/hskGoalService", () => ({
  fetchHskGoal: () => fetchGoal(),
  putHskGoal: (...a: unknown[]) => putGoal(...a),
}));
vi.mock("features/audio-first", () => ({
  useAudioFirstTrack: () => ({ isFastCasual: false }),
}));
vi.mock("features/session/services/sessionRunService", () => ({
  fetchSavedRun: () => fetchSavedRun(),
}));

const SUMMARY: ProgressSummary = {
  level: 1,
  words: { total: 300, read: 180, hear: null, say: null },
  characters: { total: 74, write: 20 },
  week: { days: 1, reviews: 4 },
  hasActivity: true,
};

function renderPage() {
  return render(
    <MemoryRouter>
      <HskPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  signedIn = true;
  fetchSummary.mockReset().mockResolvedValue(SUMMARY);
  fetchGoal.mockReset().mockResolvedValue(1);
  fetchSavedRun.mockReset().mockResolvedValue(null);
  putGoal.mockReset();
  fetchTotals.mockReset().mockResolvedValue({ level: 2, words: 200, characters: 28 });
});

describe("HskPage, signed in", () => {
  it("shows one h1, the counts from Progress and the goal's level", async () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "HSK" })).toBeTruthy();
    await waitFor(() => expect(screen.getByText("Read: 180 of 300 words")).toBeTruthy());
    expect(screen.getByText("120 words left")).toBeTruthy();
    expect(screen.getByText("Write: 20 of 74 characters")).toBeTruthy();
    expect((screen.getByRole("radio", { name: "HSK 1" }) as HTMLInputElement).checked).toBe(true);
  });

  it("offers Continue session when a daily run is saved today", async () => {
    fetchSavedRun.mockResolvedValue({ updatedAt: new Date().toISOString() });
    renderPage();
    expect(await screen.findByRole("button", { name: "Continue session" })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "HSK 1" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Back to HSK level" }));
    expect(screen.getByRole("radio", { name: "HSK 1" })).toBeTruthy();
  });

  it("reads the counts of the goal's level, and keeps the picker when that level is untouched", async () => {
    fetchGoal.mockResolvedValue(2);
    fetchSummary.mockResolvedValue({
      ...SUMMARY,
      level: 2,
      words: { ...SUMMARY.words, read: 0 },
    });
    renderPage();
    expect(await screen.findByText("Read: 0 of 300 words")).toBeTruthy();
    expect(fetchSummary).toHaveBeenCalledWith(0, 2);
  });

  it("shows the new empty state with Start HSK 1 when no word is read", async () => {
    fetchSummary.mockResolvedValue({ ...SUMMARY, words: { ...SUMMARY.words, read: 0 } });
    renderPage();
    expect(await screen.findByText("Nothing studied at HSK 1 yet.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start HSK 1" })).toBeTruthy();
  });

  it("shows an error with a retry that reloads the counts", async () => {
    fetchSummary.mockRejectedValueOnce(new Error("offline")).mockResolvedValue(SUMMARY);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.getByText("Read: 180 of 300 words")).toBeTruthy());
    expect(fetchSummary).toHaveBeenCalledTimes(2);
  });
});

describe("HskPage, saving the goal", () => {
  it("saves the picked level with PUT and keeps it on the picker", async () => {
    putGoal.mockResolvedValue(2);
    renderPage();
    await waitFor(() => expect(screen.getByText("Read: 180 of 300 words")).toBeTruthy());
    fireEvent.click(screen.getByRole("radio", { name: "HSK 2" }));
    expect(putGoal).toHaveBeenCalledWith(2);
    await waitFor(() =>
      expect((screen.getByRole("radio", { name: "HSK 2" }) as HTMLInputElement).checked).toBe(true),
    );
  });

  it("shows the save error and keeps the previous goal when the save fails", async () => {
    putGoal.mockRejectedValue(new Error("500"));
    renderPage();
    await waitFor(() => expect(screen.getByText("Read: 180 of 300 words")).toBeTruthy());
    fireEvent.click(screen.getByRole("radio", { name: "HSK 2" }));
    expect(await screen.findByText("We could not save your choice")).toBeTruthy();
    expect((screen.getByRole("radio", { name: "HSK 1" }) as HTMLInputElement).checked).toBe(true);
  });
});

describe("HskPage, guest", () => {
  it("reads the goal from the device and asks only for the size of its level", async () => {
    signedIn = false;
    localStorage.setItem(GUEST_HSK_GOAL_KEY, "2");
    renderPage();
    expect(screen.getByText("Nothing studied yet")).toBeTruthy();
    expect((screen.getByRole("radio", { name: "HSK 2" }) as HTMLInputElement).checked).toBe(true);
    expect(fetchSummary).not.toHaveBeenCalled();
    expect(fetchGoal).not.toHaveBeenCalled();
    expect(fetchSavedRun).not.toHaveBeenCalled();
    expect(await screen.findByText("HSK 2: 0 of 200 words")).toBeTruthy();
    expect(fetchTotals).toHaveBeenCalledWith(2);
  });
});
