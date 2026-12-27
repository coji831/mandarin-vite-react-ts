/**
 * @file features/session/components/__tests__/SessionRunView.summary.test.tsx
 * @description The end of the daily run through the view (Epic 51 / Story 51-8): the new word frame ("Step 1 of 4" with
 *   the word) and the summary after it, with the run's counts and "One more short round" starting a new run. The run
 *   service, auth and the stroke player are mocked.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReviewItem } from "../../../review/types";

const mocks = vi.hoisted(() => ({
  fetchRunItems: vi.fn(),
  fetchRunPassage: vi.fn(),
  fetchNewRunWord: vi.fn(),
  recordRunRating: vi.fn(),
  recordRunWrite: vi.fn(),
}));

vi.mock("../../services/runService", () => ({
  fetchRunItems: mocks.fetchRunItems,
  fetchRunPassage: mocks.fetchRunPassage,
  fetchNewRunWord: mocks.fetchNewRunWord,
  recordRunRating: mocks.recordRunRating,
  recordRunWrite: mocks.recordRunWrite,
}));
vi.mock("../../services/sessionRunService", () => ({
  fetchSavedRun: vi.fn(async () => null),
  saveRunPosition: vi.fn(async () => null),
  clearSavedRun: vi.fn(async () => undefined),
}));
vi.mock("../../../auth", () => ({
  useAuth: () => ({ isAuthenticated: true, user: { id: "user-1" } }),
}));
vi.mock("shared/hooks", () => ({
  useAudioItemPlayback: () => ({ play: vi.fn(), isLoading: false }),
  usePitchCapture: () => ({ isRecording: false, start: vi.fn(), stop: vi.fn() }),
}));

import { SessionRunView } from "../SessionRunView";

const newWord: ReviewItem = {
  id: "w3",
  itemType: "word",
  itemId: "word-pengyou",
  front: "péngyou",
  back: "friend",
  character: "朋友",
  plainPinyin: "pengyou",
  correctTone: 2,
  meaning: "friend",
  studyCount: 0,
};

describe("SessionRunView new word and summary (story 51-8)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchRunItems.mockResolvedValue([]);
    mocks.fetchRunPassage.mockResolvedValue(null);
    mocks.fetchNewRunWord.mockResolvedValue(newWord);
    mocks.recordRunRating.mockResolvedValue("saved");
  });

  it("shows the new word on Step 1 of 4, then the summary after its sentence", async () => {
    render(
      <MemoryRouter>
        <SessionRunView />
      </MemoryRouter>,
    );

    expect(await screen.findByText("朋友")).toBeTruthy();
    expect(screen.getByText("Step 1 of 4")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Show answer" }));
    fireEvent.click(screen.getByRole("button", { name: "Good" }));
    fireEvent.click(screen.getByRole("button", { name: "I understood it" }));
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));

    expect(await screen.findByRole("heading", { name: "Session done" })).toBeTruthy();
    // One word rated; the passage is absent, so no story counts as read.
    expect(screen.getByText("1 reviewed · 0 stories read")).toBeTruthy();
  });

  it("One more short round starts a new run from the front of the queue", async () => {
    mocks.fetchRunItems.mockResolvedValue([]);
    mocks.fetchNewRunWord.mockResolvedValue(null);
    render(
      <MemoryRouter>
        <SessionRunView />
      </MemoryRouter>,
    );
    await waitFor(() =>
      expect(screen.getByText("Nothing is due in this run right now.")).toBeTruthy(),
    );
    // front, then read, then sentence: each Skip this moves on without a rating.
    fireEvent.click(screen.getByRole("button", { name: "Skip this" }));
    fireEvent.click(screen.getByRole("button", { name: "Skip this" }));
    fireEvent.click(screen.getByRole("button", { name: "Skip this" }));

    expect(await screen.findByRole("heading", { name: "Session done" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "One more short round" }));

    await waitFor(() => expect(mocks.fetchRunItems).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("heading", { name: "Session done" })).toBeNull();
  });
});
