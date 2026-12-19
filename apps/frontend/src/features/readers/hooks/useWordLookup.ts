/**
 * @file hooks/useWordLookup.ts
 * @description Lookup of one tapped glyph for the word popover (Epic 39 / Story 39-5).
 *
 * Status is derived for the glyph that was asked for, so a stale result from a
 * previous tap never shows: `loading` until the current request settles.
 * - `ready`   — a word row exists; `data` carries pinyin, tones, gloss, wordId.
 * - `missing` — no word row (404); the popover shows its empty state.
 * - `offline` / `error` — the request failed; `retry` asks again.
 */
import { useCallback, useEffect, useState } from "react";
import type { WordLookupResponse } from "../types/api";
import { fetchWordLookup, isOfflineFailure } from "../services/wordLookupService";

export type WordLookupStatus = "loading" | "ready" | "missing" | "offline" | "error";

export type UseWordLookupResult = {
  status: WordLookupStatus;
  /** The lookup, only when `status` is `ready`. */
  data: WordLookupResponse | null;
  retry: () => void;
};

type LookupResult = {
  requestKey: string;
  status: Exclude<WordLookupStatus, "loading">;
  data: WordLookupResponse | null;
};

export function useWordLookup(glyph: string): UseWordLookupResult {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LookupResult | null>(null);
  const requestKey = `${glyph}#${attempt}`;

  useEffect(() => {
    if (!glyph) return;
    let cancelled = false;
    const key = `${glyph}#${attempt}`;
    fetchWordLookup(glyph)
      .then((data) => {
        if (cancelled) return;
        setResult({ requestKey: key, status: data ? "ready" : "missing", data });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setResult({
          requestKey: key,
          status: isOfflineFailure(error) ? "offline" : "error",
          data: null,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [glyph, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (!glyph || result === null || result.requestKey !== requestKey) {
    return { status: "loading", data: null, retry };
  }
  return { status: result.status, data: result.data, retry };
}
