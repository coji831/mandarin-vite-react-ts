/**
 * @file hooks/usePassageDetail.ts
 * @description Hook for fetching a single passage detail.
 * Story 21.4: Reading UI + LexicalHub Phase 1
 *
 * Covers loading, error, retry, and empty states.
 * Transforms the API response (enriched backend shape) into PassageDetail
 * expected by the reading UI components.
 */
import { useState, useEffect, useCallback } from "react";
import { fetchPassageDetail } from "../services/passageService";
import { isOfflineFailure } from "../services/wordLookupService";
import { isReaderMode } from "../constants/readerMode";
import type {
  PassageDetail,
  PassageDetailApiResponse,
  WordApiResponse,
  SentenceApiResponse,
} from "../types";

// ---------------------------------------------------------------------------
// Transform helpers
// ---------------------------------------------------------------------------

/**
 * Maps a backend enriched word to the UI-facing SentenceWord type.
 * `isKnown` is always present from the backend — no fallback needed.
 * `pillEligible` is read strictly: only an explicit `true` earns a pill.
 * `pinyin` stays undefined in clean_hanzi (the server omits it there).
 */
function mapWord(w: WordApiResponse): {
  glyph: string;
  isKnown: boolean;
  hskLevel?: number;
  pinyin?: string;
  pillEligible: boolean;
  pillRank: number | null;
} {
  return {
    glyph: w.glyph,
    isKnown: w.isKnown,
    hskLevel: w.hskLevel ?? undefined,
    pinyin: w.pinyin ?? undefined,
    pillEligible: w.pillEligible === true,
    pillRank: w.pillRank ?? null,
  };
}

/**
 * Maps the raw API response body to the PassageDetail type expected by UI.
 * An absent or unknown `mode` maps to `undefined`, which the view treats as
 * fail-closed (no Pinyin line, no toggle, no pills).
 */
function transformPassageResponse(data: PassageDetailApiResponse | null): PassageDetail | null {
  if (!data) return null;

  return {
    id: data.id,
    title: data.title,
    hskLevel: data.hskLevel,
    wordCount: data.wordCount,
    mode: isReaderMode(data.mode) ? data.mode : undefined,
    sentences: data.sentences.map((s: SentenceApiResponse) => ({
      index: s.index,
      text: s.text,
      pinyin: s.pinyin,
      translation: s.translation ?? null,
      words: s.words.map(mapWord),
    })),
  };
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/** Why a text could not be shown: no such text, no connection, or any other failure. */
export type PassageLoadFailure = "not-found" | "offline" | "error";

function loadFailure(error: unknown): PassageLoadFailure {
  if ((error as { status?: number }).status === 404) return "not-found";
  return isOfflineFailure(error) ? "offline" : "error";
}

export function usePassageDetail(id: string | null) {
  const [passage, setPassage] = useState<PassageDetail | null>(null);
  const [isLoading, setIsLoading] = useState(() => id !== null);
  const [failure, setFailure] = useState<PassageLoadFailure | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setFailure(null);
    try {
      const data = await fetchPassageDetail(id);
      setPassage(transformPassageResponse(data));
    } catch (error) {
      setFailure(loadFailure(error));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) load();
  }, [id, load]);

  return { passage, isLoading, hasError: failure !== null, failure, retry: load };
}
