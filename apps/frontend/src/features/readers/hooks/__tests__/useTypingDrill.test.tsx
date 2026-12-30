/**
 * @file hooks/__tests__/useTypingDrill.test.tsx
 * @description useTypingDrill (Epic 54 / Story 54-5): loads the level's words through the
 * readers services, advances one word at a time, clears the typed pinyin on Next, and reads
 * a meaning only when the answer is first shown. Services are mocked: no server is reached.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useTypingDrill } from "../useTypingDrill";
import { fetchPassageDetail, fetchPassages } from "../../services/passageService";
import { fetchWordLookup } from "../../services/wordLookupService";
import type { PassageDetailApiResponse, PassageSummary } from "../../types/api";

vi.mock("../../services/passageService", () => ({
  fetchPassages: vi.fn(),
  fetchPassageDetail: vi.fn(),
}));

vi.mock("../../services/wordLookupService", () => ({
  fetchWordLookup: vi.fn(),
}));

const PASSAGE: PassageSummary = {
  id: "p_tea",
  title: "At the tea shop",
  hskLevel: 1,
  knownShare: null,
  completed: false,
};

const DETAIL: PassageDetailApiResponse = {
  id: "p_tea",
  title: "At the tea shop",
  hskLevel: 1,
  sentences: [
    {
      index: 0,
      text: "我喜欢喝茶。",
      words: [
        { glyph: "喜欢", wordId: "w1", hskLevel: 1, pinyin: "xǐhuan", isKnown: false },
        { glyph: "茶", wordId: "w2", hskLevel: 1, pinyin: "chá", isKnown: false },
      ],
    },
  ],
};

const LOOKUP = {
  glyph: "喜欢",
  wordId: "w1",
  pinyin: "xǐhuan",
  toneNumbers: [3, 1],
  gloss: "to like",
  saveDimension: null,
};

describe("useTypingDrill", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchPassages).mockResolvedValue([PASSAGE]);
    vi.mocked(fetchPassageDetail).mockResolvedValue(DETAIL);
    vi.mocked(fetchWordLookup).mockResolvedValue(LOOKUP);
  });

  it("loads the level's words and shows the first one", async () => {
    const { result } = renderHook(() => useTypingDrill(1));

    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));

    expect(fetchPassages).toHaveBeenCalledWith(1);
    expect(result.current.current).toEqual({ glyph: "喜欢", pinyin: "xǐhuan" });
    expect(result.current.isLast).toBe(false);
  });

  it("is empty when the texts give no word", async () => {
    vi.mocked(fetchPassageDetail).mockResolvedValue({ ...DETAIL, sentences: [] });
    const { result } = renderHook(() => useTypingDrill(1));

    await waitFor(() => expect(result.current.status).toBe("empty"));
    expect(result.current.current).toBeNull();
  });

  it("is in error when a read fails, and retry loads again", async () => {
    vi.mocked(fetchPassages).mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useTypingDrill(1));

    await waitFor(() => expect(result.current.status).toBe("error"));

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe("ready"));
  });

  it("moves to the next word, clears the typed pinyin, and marks the last word", async () => {
    const { result } = renderHook(() => useTypingDrill(1));
    await waitFor(() => expect(result.current.status).toBe("ready"));

    act(() => result.current.setTyped("xǐhuan"));
    act(() => result.current.next());

    expect(result.current.current).toEqual({ glyph: "茶", pinyin: "chá" });
    expect(result.current.typed).toBe("");
    expect(result.current.isLast).toBe(true);
  });

  it("reads no meaning until the answer is shown, then reads it once", async () => {
    const { result } = renderHook(() => useTypingDrill(1));
    await waitFor(() => expect(result.current.status).toBe("ready"));

    expect(fetchWordLookup).not.toHaveBeenCalled();
    expect(result.current.revealed).toBe(false);

    act(() => result.current.toggleAnswer());
    expect(result.current.revealed).toBe(true);
    expect(result.current.meaning).toBeUndefined();

    await waitFor(() => expect(result.current.meaning).toBe("to like"));
    expect(fetchWordLookup).toHaveBeenCalledWith("喜欢");

    act(() => result.current.toggleAnswer());
    expect(result.current.revealed).toBe(false);
  });

  it("leaves the meaning out when the lookup has no word", async () => {
    vi.mocked(fetchWordLookup).mockResolvedValue(null);
    const { result } = renderHook(() => useTypingDrill(1));
    await waitFor(() => expect(result.current.status).toBe("ready"));

    act(() => result.current.toggleAnswer());

    await waitFor(() => expect(result.current.meaning).toBeNull());
  });

  it("leaves the meaning out when the lookup fails", async () => {
    vi.mocked(fetchWordLookup).mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() => useTypingDrill(1));
    await waitFor(() => expect(result.current.status).toBe("ready"));

    act(() => result.current.toggleAnswer());

    await waitFor(() => expect(result.current.meaning).toBeNull());
  });

  it("shows the answer for the new word only after Next, not the previous one", async () => {
    const { result } = renderHook(() => useTypingDrill(1));
    await waitFor(() => expect(result.current.status).toBe("ready"));

    act(() => result.current.toggleAnswer());
    act(() => result.current.next());

    expect(result.current.revealed).toBe(false);
  });
});
