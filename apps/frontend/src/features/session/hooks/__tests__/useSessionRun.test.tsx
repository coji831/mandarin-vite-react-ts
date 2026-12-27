/**
 * @file features/session/hooks/__tests__/useSessionRun.test.tsx
 * @description Tests for the daily run's state: the load (ready, failed, reload), the step transitions, the loop over
 *   the due items (one per front step, the summary when the queue is empty) and the rating status (sending, saved,
 *   kept). The run service and the auth hook are mocked.
 * Epic 51 / Story 51-6, extended in 51-9: the saved position (restore, save, clear), the sign-in ended state and the
 * save-failure retry.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReviewItem } from "../../../review/types";

const mocks = vi.hoisted(() => ({
  fetchRunItems: vi.fn(),
  fetchRunPassage: vi.fn(),
  fetchNewRunWord: vi.fn(),
  recordRunRating: vi.fn(),
  recordRunWrite: vi.fn(),
  resendKeptRatings: vi.fn(),
  fetchSavedRun: vi.fn(),
  saveRunPosition: vi.fn(),
  clearSavedRun: vi.fn(),
  auth: { isAuthenticated: true, user: { id: "user-1" } },
}));

vi.mock("../../services/runService", () => ({
  fetchRunItems: mocks.fetchRunItems,
  fetchRunPassage: mocks.fetchRunPassage,
  fetchNewRunWord: mocks.fetchNewRunWord,
  recordRunRating: mocks.recordRunRating,
  recordRunWrite: mocks.recordRunWrite,
  resendKeptRatings: mocks.resendKeptRatings,
}));
vi.mock("../../services/sessionRunService", () => ({
  fetchSavedRun: mocks.fetchSavedRun,
  saveRunPosition: mocks.saveRunPosition,
  clearSavedRun: mocks.clearSavedRun,
}));
vi.mock("../../../auth", () => ({
  useAuth: () => mocks.auth,
}));

import { useSessionRun } from "../useSessionRun";

const item: ReviewItem = {
  id: "w1",
  itemType: "word",
  itemId: "word-ni",
  front: "nǐ",
  back: "you",
  plainPinyin: "ni",
  correctTone: 3,
  meaning: "you",
};

const second: ReviewItem = {
  ...item,
  id: "w2",
  itemId: "word-hao",
  front: "hǎo",
  plainPinyin: "hao",
};

describe("useSessionRun", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchRunItems.mockResolvedValue([item]);
    mocks.fetchRunPassage.mockResolvedValue(null);
    mocks.fetchNewRunWord.mockResolvedValue(null);
    mocks.recordRunRating.mockResolvedValue("saved");
    mocks.fetchSavedRun.mockResolvedValue(null);
    mocks.saveRunPosition.mockResolvedValue(null);
    mocks.clearSavedRun.mockResolvedValue(undefined);
    mocks.resendKeptRatings.mockResolvedValue("saved");
  });

  it("loads the due items and starts on the front step of the first", async () => {
    mocks.fetchRunItems.mockResolvedValueOnce([item, second]);
    const { result } = renderHook(() => useSessionRun());
    expect(result.current.loadStatus).toBe("loading");

    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    expect(result.current.item).toEqual(item);
    expect(result.current.step).toBe("front");
    expect(mocks.fetchRunItems).toHaveBeenCalledWith(true);
  });

  it("reports failed when the load rejects, and reload tries again", async () => {
    mocks.fetchRunItems.mockRejectedValueOnce(new Error("down"));
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("failed"));

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    expect(mocks.fetchRunItems).toHaveBeenCalledTimes(2);
  });

  it("walks the steps front, answer, read, sentence in order for one item", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    act(() => result.current.showAnswer());
    expect(result.current.step).toBe("answer");
    act(() => result.current.skipToRead());
    expect(result.current.step).toBe("read");
    act(() => result.current.readDone());
    expect(result.current.step).toBe("sentence");
  });

  it("loops over the queue: each item starts on front, and the summary follows the last one", async () => {
    mocks.fetchRunItems.mockResolvedValueOnce([item, second]);
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    act(() => result.current.skipToRead());
    act(() => result.current.readDone());
    act(() => result.current.finish());
    expect(result.current.step).toBe("front");
    expect(result.current.item).toEqual(second);

    act(() => result.current.skipToRead());
    act(() => result.current.readDone());
    act(() => result.current.finish());
    expect(result.current.step).toBe("summary");
  });

  it("moves to the summary at once when nothing is due", async () => {
    mocks.fetchRunItems.mockResolvedValueOnce([]);
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    expect(result.current.item).toBeNull();

    act(() => result.current.skipToRead());
    act(() => result.current.readDone());
    act(() => result.current.finish());
    expect(result.current.step).toBe("summary");
  });

  it("moves to miss on Again and keeps the rating", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.showAnswer());

    act(() => result.current.rate("again"));

    expect(result.current.step).toBe("miss");
    expect(result.current.lastRating).toBe("again");
    expect(mocks.recordRunRating).toHaveBeenCalledWith("user-1", item, "again");
    await waitFor(() => expect(result.current.ratingStatus).toBe("saved"));
  });

  it("moves to read-rated on Good and reports kept when the outbox keeps it", async () => {
    mocks.recordRunRating.mockResolvedValueOnce("kept");
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.showAnswer());

    act(() => result.current.rate("good"));

    expect(result.current.step).toBe("readRated");
    await waitFor(() => expect(result.current.ratingStatus).toBe("kept"));
  });

  it("reports kept when the rating call throws", async () => {
    mocks.recordRunRating.mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.showAnswer());

    act(() => result.current.rate("easy"));

    await waitFor(() => expect(result.current.ratingStatus).toBe("kept"));
  });

  it("clears the rating status when the next item starts, and ignores a late settle from the earlier one", async () => {
    mocks.fetchRunItems.mockResolvedValueOnce([item, second]);
    let settleFirst: (sent: boolean) => void = () => undefined;
    mocks.recordRunRating.mockImplementationOnce(
      () => new Promise<boolean>((resolve) => (settleFirst = resolve)),
    );
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.rate("good"));
    expect(result.current.ratingStatus).toBe("sending");

    act(() => result.current.readDone());
    act(() => result.current.finish());
    expect(result.current.ratingStatus).toBe("idle");
    expect(result.current.lastRating).toBeNull();

    await act(async () => settleFirst(true));
    expect(result.current.ratingStatus).toBe("idle");
  });

  it("does not rate when there is no card", async () => {
    mocks.fetchRunItems.mockResolvedValueOnce([]);
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    act(() => result.current.rate("good"));

    expect(mocks.recordRunRating).not.toHaveBeenCalled();
    expect(result.current.step).toBe("front");
  });
});

describe("useSessionRun write step (epic 51 / story 51-7)", () => {
  const subsetItem: ReviewItem = {
    ...item,
    id: "c1",
    itemType: "word",
    itemId: "大",
    character: "大",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchSavedRun.mockResolvedValue(null);
    mocks.saveRunPosition.mockResolvedValue(null);
    mocks.clearSavedRun.mockResolvedValue(undefined);
    mocks.resendKeptRatings.mockResolvedValue("saved");
    mocks.auth.isAuthenticated = true;
    mocks.fetchRunItems.mockResolvedValue([subsetItem]);
    mocks.fetchRunPassage.mockResolvedValue(null);
    mocks.recordRunWrite.mockResolvedValue(true);
  });

  it("moves from read to the write step for a subset character", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    act(() => result.current.readDone());

    expect(result.current.step).toBe("write");
  });

  it("skips the write step for a character outside the subset", async () => {
    mocks.fetchRunItems.mockResolvedValueOnce([{ ...item, character: "你好" }]);
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    act(() => result.current.readDone());

    expect(result.current.step).toBe("sentence");
  });

  it("skips the write step for a guest", async () => {
    mocks.auth.isAuthenticated = false;
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    act(() => result.current.readDone());

    expect(result.current.step).toBe("sentence");
  });

  it("Skip this on the write step goes to sentence without a save", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.readDone());

    act(() => result.current.skipWrite());

    expect(result.current.step).toBe("sentence");
    expect(mocks.recordRunWrite).not.toHaveBeenCalled();
  });

  it("Check does nothing while the stroke total is unknown (stub: stroke data)", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.readDone());

    act(() => result.current.checkWrite());

    expect(result.current.step).toBe("write");
    expect(mocks.recordRunWrite).not.toHaveBeenCalled();
  });

  it("Check moves to the write result and saves; Try again returns to the write step", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.readDone());
    act(() => result.current.write.setNeeded(9));

    act(() => result.current.checkWrite());

    expect(result.current.step).toBe("writeResult");
    expect(mocks.recordRunWrite).toHaveBeenCalledWith("user-1", "大", "needs_practice");

    act(() => result.current.tryAgainWrite());
    expect(result.current.step).toBe("write");
  });

  it("Continue on the write result goes to sentence", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.readDone());
    act(() => result.current.write.setNeeded(1));
    act(() => result.current.checkWrite());

    act(() => result.current.writeContinue());

    expect(result.current.step).toBe("sentence");
  });
});

const newWord: ReviewItem = {
  ...item,
  id: "w3",
  itemId: "word-pengyou",
  front: "péngyou",
  character: "朋友",
  plainPinyin: "pengyou",
  correctTone: 2,
  meaning: "friend",
  studyCount: 0,
};

describe("useSessionRun new word and summary (epic 51 / story 51-8)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchSavedRun.mockResolvedValue(null);
    mocks.saveRunPosition.mockResolvedValue(null);
    mocks.clearSavedRun.mockResolvedValue(undefined);
    mocks.resendKeptRatings.mockResolvedValue("saved");
    mocks.fetchRunItems.mockResolvedValue([item]);
    mocks.fetchRunPassage.mockResolvedValue({ title: "Tea", knownWordRatio: 0.96, sentence: null });
    mocks.fetchNewRunWord.mockResolvedValue(newWord);
    mocks.recordRunRating.mockResolvedValue("saved");
  });

  it("adds the new word after the due items, and starts on newWord for it", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    act(() => result.current.skipToRead());
    act(() => result.current.readDone());
    act(() => result.current.finish());
    expect(result.current.step).toBe("newWord");
    expect(result.current.item).toEqual(newWord);
  });

  it("starts on newWord when nothing is due but a new word exists", async () => {
    mocks.fetchRunItems.mockResolvedValueOnce([]);
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    expect(result.current.step).toBe("newWord");
    expect(result.current.item).toEqual(newWord);
  });

  it("Show answer on the new word goes to newAnswer; Again goes to read, Good to read-rated", async () => {
    mocks.fetchRunItems.mockResolvedValueOnce([]);
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    act(() => result.current.showAnswer());
    expect(result.current.step).toBe("newAnswer");
    act(() => result.current.rate("again"));
    expect(result.current.step).toBe("read");
  });

  it("Good on the new word goes to read-rated and keeps the rating", async () => {
    mocks.fetchRunItems.mockResolvedValueOnce([]);
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    act(() => result.current.showAnswer());
    act(() => result.current.rate("good"));
    expect(result.current.step).toBe("readRated");
    expect(mocks.recordRunRating).toHaveBeenCalledWith("user-1", newWord, "good");
  });

  it("the summary counts the rated items and the passage reads finished", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    expect(result.current.summary).toEqual({ reviewed: 0, storiesRead: 0 });

    act(() => result.current.showAnswer());
    act(() => result.current.rate("good"));
    act(() => result.current.readDone());
    act(() => result.current.finish());
    act(() => result.current.showAnswer());
    act(() => result.current.rate("easy"));
    act(() => result.current.readDone());
    act(() => result.current.finish());
    act(() => result.current.skipToRead());
    act(() => result.current.readDone());
    act(() => result.current.finish());

    expect(result.current.step).toBe("summary");
    expect(result.current.summary).toEqual({ reviewed: 2, storiesRead: 1 });
  });

  it("reload starts a new run with the counts cleared", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.showAnswer());
    act(() => result.current.rate("good"));
    expect(result.current.summary.reviewed).toBe(1);

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    expect(result.current.step).toBe("front");
    expect(result.current.summary).toEqual({ reviewed: 0, storiesRead: 0 });
  });

  it("a guest run has no new word, so it ends on the summary after the due items", async () => {
    mocks.auth.isAuthenticated = false;
    mocks.auth.user = null as unknown as typeof mocks.auth.user;
    mocks.fetchNewRunWord.mockResolvedValueOnce(null);
    try {
      const { result } = renderHook(() => useSessionRun());
      await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
      act(() => result.current.skipToRead());
      act(() => result.current.readDone());
      act(() => result.current.finish());
      expect(result.current.step).toBe("summary");
    } finally {
      mocks.auth.isAuthenticated = true;
      mocks.auth.user = { id: "user-1" } as typeof mocks.auth.user;
    }
  });

  describe("saved position (story 51-9)", () => {
    it("restores the saved item and step for a signed-in learner", async () => {
      mocks.fetchRunItems.mockResolvedValueOnce([item, second]);
      mocks.fetchSavedRun.mockResolvedValueOnce({
        itemIndex: 1,
        step: "read",
        updatedAt: "2026-12-27T10:00:00.000Z",
      });
      const { result } = renderHook(() => useSessionRun());
      await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
      expect(result.current.item).toEqual(second);
      expect(result.current.step).toBe("read");
      expect(mocks.fetchSavedRun).toHaveBeenCalled();
    });

    it("starts the run at the first item when the saved item is past the queue", async () => {
      mocks.fetchSavedRun.mockResolvedValueOnce({
        itemIndex: 5,
        step: "sentence",
        updatedAt: "2026-12-27T10:00:00.000Z",
      });
      const { result } = renderHook(() => useSessionRun());
      await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
      expect(result.current.item).toEqual(item);
      expect(result.current.step).toBe("front");
    });

    it("restores a new-word step only onto the new word; a due item falls back to front", async () => {
      const newWord: ReviewItem = { ...item, id: "w3", itemId: "word-xin", front: "xīn" };
      mocks.fetchNewRunWord.mockResolvedValueOnce(newWord);
      mocks.fetchSavedRun.mockResolvedValueOnce({
        itemIndex: 0,
        step: "newAnswer",
        updatedAt: "2026-12-27T10:00:00.000Z",
      });
      const { result } = renderHook(() => useSessionRun());
      await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
      expect(result.current.item).toEqual(item);
      expect(result.current.step).toBe("front");
    });

    it("saves each change of position, but not the first frame of a fresh run", async () => {
      const { result } = renderHook(() => useSessionRun());
      await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
      expect(mocks.saveRunPosition).not.toHaveBeenCalled();

      act(() => result.current.showAnswer());

      await waitFor(() =>
        expect(mocks.saveRunPosition).toHaveBeenCalledWith({ itemIndex: 0, step: "answer" }),
      );
    });

    it("clears the saved run when the run reaches the summary", async () => {
      mocks.fetchNewRunWord.mockResolvedValueOnce(null);
      const { result } = renderHook(() => useSessionRun());
      await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
      act(() => result.current.skipToRead());
      act(() => result.current.readDone());
      act(() => result.current.finish());

      expect(result.current.step).toBe("summary");
      await waitFor(() => expect(mocks.clearSavedRun).toHaveBeenCalledTimes(1));
      expect(mocks.saveRunPosition).not.toHaveBeenCalledWith(
        expect.objectContaining({ step: "summary" }),
      );
    });

    it("a guest run reads and saves nothing on the server", async () => {
      mocks.auth.isAuthenticated = false;
      mocks.auth.user = null as unknown as typeof mocks.auth.user;
      try {
        const { result } = renderHook(() => useSessionRun());
        await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
        act(() => result.current.showAnswer());
        expect(mocks.fetchSavedRun).not.toHaveBeenCalled();
        expect(mocks.saveRunPosition).not.toHaveBeenCalled();
      } finally {
        mocks.auth.isAuthenticated = true;
        mocks.auth.user = { id: "user-1" } as typeof mocks.auth.user;
      }
    });

    it("a saved run that cannot be read starts the run as a fresh one", async () => {
      mocks.fetchSavedRun.mockRejectedValueOnce(new Error("down"));
      const { result } = renderHook(() => useSessionRun());
      await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
      expect(result.current.step).toBe("front");
    });
  });

  describe("sign-in ended and save failure (story 51-9)", () => {
    it("marks the session expired when the rating is held for a sign-in", async () => {
      mocks.recordRunRating.mockResolvedValueOnce("expired");
      const { result } = renderHook(() => useSessionRun());
      await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
      act(() => result.current.showAnswer());

      act(() => result.current.rate("good"));

      await waitFor(() => expect(result.current.sessionExpired).toBe(true));
      expect(result.current.ratingStatus).toBe("kept");
    });

    it("Try again resends the kept ratings and goes to read", async () => {
      mocks.recordRunRating.mockResolvedValueOnce("kept");
      mocks.resendKeptRatings.mockResolvedValueOnce("saved");
      const { result } = renderHook(() => useSessionRun());
      await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
      act(() => result.current.showAnswer());
      act(() => result.current.rate("good"));
      await waitFor(() => expect(result.current.ratingStatus).toBe("kept"));

      act(() => result.current.retryRating());

      expect(result.current.step).toBe("read");
      expect(mocks.resendKeptRatings).toHaveBeenCalledWith("user-1");
      await waitFor(() => expect(result.current.ratingStatus).toBe("saved"));
    });
  });
});
