/**
 * @file features/session/hooks/__tests__/useWordSheet.test.tsx
 * @description Tests for useWordSheet: the lookup feeds the sheet, Save is allowed only with a
 * save dimension, one save reaches the existing write, and Play plays the glyph.
 * Epic 51 / Story 51-3.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import type { WordLookupResponse } from "features/readers";
import { useWordSheet } from "../useWordSheet";

const mocks = vi.hoisted(() => ({
  fetchWordLookup: vi.fn(),
  saveWord: vi.fn(),
  play: vi.fn(),
}));

vi.mock("../../../readers/services/wordLookupService", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../../readers/services/wordLookupService")>();
  return { ...actual, fetchWordLookup: mocks.fetchWordLookup, saveWord: mocks.saveWord };
});

// useRunAudio (shared) reads useAudioItemPlayback from its own folder, so mock the module itself.
vi.mock("shared/hooks/useAudioItemPlayback", async (importOriginal) => {
  const actual = await importOriginal<typeof import("shared/hooks/useAudioItemPlayback")>();
  return {
    ...actual,
    useAudioItemPlayback: () => ({
      play: mocks.play,
      pause: vi.fn(),
      stop: vi.fn(),
      status: "idle",
      isPlaying: false,
      isLoading: false,
      error: null,
    }),
  };
});

const NI: WordLookupResponse = {
  glyph: "你",
  wordId: "word-ni",
  pinyin: "nǐ",
  toneNumbers: [3],
  gloss: "you",
  saveDimension: "digital_recognition",
};

describe("useWordSheet", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchWordLookup.mockResolvedValue(NI);
    mocks.saveWord.mockResolvedValue(undefined);
  });

  it("exposes the looked-up word and allows save when a save dimension exists", async () => {
    const { result } = renderHook(() => useWordSheet("你"));
    await waitFor(() => expect(result.current.lookup.status).toBe("ready"));
    expect(result.current.word).toEqual(NI);
    expect(result.current.saveAllowed).toBe(true);
    expect(mocks.fetchWordLookup).toHaveBeenCalledWith("你");
  });

  it("disables save when the learner has no track (null save dimension)", async () => {
    mocks.fetchWordLookup.mockResolvedValue({ ...NI, saveDimension: null });
    const { result } = renderHook(() => useWordSheet("你"));
    await waitFor(() => expect(result.current.lookup.status).toBe("ready"));
    expect(result.current.saveAllowed).toBe(false);
    act(() => result.current.save.save());
    expect(mocks.saveWord).not.toHaveBeenCalled();
  });

  it("saves the looked-up word once through the existing write", async () => {
    const { result } = renderHook(() => useWordSheet("你"));
    await waitFor(() => expect(result.current.lookup.status).toBe("ready"));
    act(() => {
      result.current.save.save();
      result.current.save.save();
    });
    await waitFor(() => expect(result.current.save.state).toBe("saved"));
    expect(mocks.saveWord).toHaveBeenCalledTimes(1);
    expect(mocks.saveWord).toHaveBeenCalledWith("word-ni");
  });

  it("reports missing when the glyph has no word row", async () => {
    mocks.fetchWordLookup.mockResolvedValue(null);
    const { result } = renderHook(() => useWordSheet("喝"));
    await waitFor(() => expect(result.current.lookup.status).toBe("missing"));
    expect(result.current.word).toBeNull();
    expect(result.current.saveAllowed).toBe(false);
  });

  it("plays the glyph through the shared playback", async () => {
    const { result } = renderHook(() => useWordSheet("你"));
    act(() => result.current.play());
    expect(mocks.play).toHaveBeenCalledWith("你", { textIsChinese: true });
  });
});
