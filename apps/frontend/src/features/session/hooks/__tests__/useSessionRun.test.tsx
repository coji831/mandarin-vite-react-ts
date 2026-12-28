/**
 * @file features/session/hooks/__tests__/useSessionRun.test.tsx
 * @description The daily run's flow (Epic 51): one review pass over every word, then one read, the due characters and
 *   one sentence; the rating status; and the saved run, which keeps its own words so a resume skips none. The services
 *   and the auth hook are mocked.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { SessionRunItem, SessionRunSnapshot } from "@mandarin/shared-types";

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
  fetchFocus: vi.fn(),
  readGuestFocus: vi.fn(),
}));

vi.mock("../../../focus", () => mocks);

vi.mock("../../services/runService", () => mocks);
vi.mock("../../services/sessionRunService", () => mocks);
vi.mock("../../../auth", () => ({ useAuth: () => mocks.auth }));

import { useSessionRun } from "../useSessionRun";

const word = (id: string, character: string, isNew = false): SessionRunItem => ({
  id,
  itemId: id,
  character,
  pinyin: "ni3",
  meaning: "you",
  isNew,
  skillDimension: "digital_recognition",
});
const first = word("w1", "喜欢");
const written = word("w2", "大");
const fresh = word("w3", "朋友", true);

async function ready(small = false) {
  const view = renderHook(() => useSessionRun(small));
  await waitFor(() => expect(view.result.current.loadStatus).toBe("ready"));
  return view.result;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.fetchRunQueue.mockResolvedValue({ items: [first, written, fresh], newWordsLeft: 120 });
  mocks.fetchRunPassage.mockResolvedValue({ title: "Tea", knownWordRatio: 1, sentence: null });
  mocks.fetchDueTomorrow.mockResolvedValue(10);
  mocks.recordRunRating.mockResolvedValue("saved");
  mocks.recordRunWrite.mockResolvedValue(true);
  mocks.fetchSavedRun.mockResolvedValue(null);
  mocks.saveRunPosition.mockResolvedValue(null);
  mocks.clearSavedRun.mockResolvedValue(undefined);
  mocks.resendKeptRatings.mockResolvedValue("saved");
  mocks.fetchFocus.mockResolvedValue("hsk");
  mocks.readGuestFocus.mockReturnValue("everyday");
  localStorage.clear();
});

describe("everyday focus", () => {
  it("skips the write step and counts three steps", async () => {
    mocks.fetchFocus.mockResolvedValue("everyday");
    const run = await ready();
    expect(run.current.writes).toBe(false);
    act(() => run.current.skipWord());
    act(() => run.current.skipWord());
    act(() => run.current.skipWord());
    act(() => run.current.readDone());
    expect(run.current.step).toBe("sentence");
  });
});

describe("run order", () => {
  it("reviews every word, then reads once, writes the due characters and asks one sentence", async () => {
    const run = await ready();
    expect(run.current.item).toEqual(first);

    act(() => run.current.showAnswer());
    act(() => run.current.rate("good"));
    expect(run.current.step).toBe("front");
    expect(run.current.item).toEqual(written);

    act(() => run.current.rate("easy"));
    expect(run.current.step).toBe("newWord");
    act(() => run.current.showAnswer());
    expect(run.current.step).toBe("newAnswer");
    act(() => run.current.rate("good"));
    expect(run.current.step).toBe("readRated");

    act(() => run.current.readDone());
    expect(run.current.step).toBe("write");
    expect(run.current.item).toEqual(written);
    act(() => run.current.nextWrite());
    expect(run.current.step).toBe("sentence");
    expect(run.current.item).toEqual(first);

    act(() => run.current.finish());
    expect(run.current.step).toBe("summary");
    await waitFor(() => expect(run.current.summary.dueTomorrow).toBe(10));
    expect(run.current.summary).toMatchObject({ reviewed: 3, movedUp: 2, storiesRead: 1 });
    expect(mocks.clearSavedRun).toHaveBeenCalled();
  });

  it("shows the miss step on Again, then goes on to the next word", async () => {
    const run = await ready();
    act(() => run.current.rate("again"));
    expect(run.current.step).toBe("miss");
    expect(run.current.item).toEqual(first);
    act(() => run.current.continueFromMiss());
    expect(run.current.item).toEqual(written);
  });

  it("does not count a skipped read", async () => {
    const run = await ready();
    act(() => run.current.skipWord());
    act(() => run.current.skipWord());
    act(() => run.current.skipWord());
    act(() => run.current.skipRead());
    expect(run.current.summary.storiesRead).toBe(0);
  });

  it("asks for a small queue when the run is small", async () => {
    await ready(true);
    expect(mocks.fetchRunQueue).toHaveBeenCalledWith(true, true);
  });

  it("reports failed when the load rejects", async () => {
    mocks.fetchRunQueue.mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("failed"));
  });
});

describe("rating status", () => {
  it("keeps the rated word for a rating that was not sent, and retries it", async () => {
    mocks.recordRunRating.mockResolvedValue("kept");
    const run = await ready();
    act(() => run.current.rate("good"));
    await waitFor(() => expect(run.current.ratingStatus).toBe("kept"));
    expect(run.current.ratedItem).toEqual(first);

    act(() => run.current.retryRating());
    await waitFor(() => expect(run.current.ratingStatus).toBe("saved"));
  });

  it("marks the sign-in as ended for a held rating", async () => {
    mocks.recordRunRating.mockResolvedValue("expired");
    const run = await ready();
    act(() => run.current.rate("good"));
    await waitFor(() => expect(run.current.sessionExpired).toBe(true));
  });
});

describe("saved run", () => {
  const saved = (step: string, itemIndex = 1): SessionRunSnapshot => ({
    itemIndex,
    step,
    updatedAt: "2026-12-28T09:00:00.000Z",
    state: {
      items: [first, written, fresh],
      reviewed: 1,
      movedUp: 1,
      storiesRead: 0,
      writeIndex: 0,
      newWordsLeft: 120,
    },
  });

  it("leaves no row for a run that was only opened", async () => {
    await ready();
    expect(mocks.saveRunPosition).not.toHaveBeenCalled();
  });

  it("saves the words with the position", async () => {
    const run = await ready();
    act(() => run.current.rate("good"));
    expect(mocks.saveRunPosition).toHaveBeenLastCalledWith({
      itemIndex: 1,
      step: "front",
      state: expect.objectContaining({ items: [first, written, fresh], reviewed: 1 }),
    });
  });

  it("resumes on the saved words and counts without fetching a new queue", async () => {
    mocks.fetchSavedRun.mockResolvedValue(saved("front"));
    const run = await ready();
    expect(run.current.item).toEqual(written);
    expect(run.current.summary.reviewed).toBe(1);
    expect(mocks.fetchRunQueue).not.toHaveBeenCalled();
  });

  it("resumes a write result on its write step", async () => {
    mocks.fetchSavedRun.mockResolvedValue(saved("writeResult"));
    const run = await ready();
    expect(run.current.step).toBe("write");
    expect(run.current.item).toEqual(written);
  });

  it("starts a new run for a row saved without its words", async () => {
    mocks.fetchSavedRun.mockResolvedValue({ ...saved("read"), state: null });
    const run = await ready();
    expect(run.current.step).toBe("front");
    expect(run.current.item).toEqual(first);
  });
});

describe("reading passage", () => {
  it("runs the words when the passage cannot load", async () => {
    mocks.fetchRunPassage.mockRejectedValue(new Error("offline"));
    const run = await ready();
    expect(run.current.item).toEqual(first);
    expect(run.current.passage).toBeNull();
    expect(run.current.passageFailed).toBe(true);
  });
});
