/**
 * @file hooks/useCharacterDecomposition.ts
 * @description Parts of one character for the reader character sheet (Epic 54 / Story 54-4).
 *
 * Status is derived for the glyph that was asked for, so a stale result never shows:
 * - `loading` until the current request settles;
 * - `ready`   — `parts` holds the components (empty when the character has none);
 * - `offline` / `error` — the request failed; `retry` asks again.
 */
import { useCallback, useEffect, useState } from "react";
import type { CharacterComponentApiResponse } from "../types/api";
import { fetchCharacterDecomposition } from "../services/characterDecompositionService";
import { isOfflineFailure } from "../services/wordLookupService";

export type CharacterDecompositionStatus = "loading" | "ready" | "offline" | "error";

export type UseCharacterDecompositionResult = {
  status: CharacterDecompositionStatus;
  /** The parts, only when `status` is `ready`; empty when the character has none. */
  parts: CharacterComponentApiResponse[];
  retry: () => void;
};

type DecompositionResult = {
  requestKey: string;
  status: Exclude<CharacterDecompositionStatus, "loading">;
  parts: CharacterComponentApiResponse[];
};

export function useCharacterDecomposition(glyph: string): UseCharacterDecompositionResult {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<DecompositionResult | null>(null);
  const requestKey = `${glyph}#${attempt}`;

  useEffect(() => {
    if (!glyph) return;
    let cancelled = false;
    const key = `${glyph}#${attempt}`;
    fetchCharacterDecomposition(glyph)
      .then((data) => {
        if (cancelled) return;
        setResult({ requestKey: key, status: "ready", parts: data?.components ?? [] });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setResult({
          requestKey: key,
          status: isOfflineFailure(error) ? "offline" : "error",
          parts: [],
        });
      });
    return () => {
      cancelled = true;
    };
  }, [glyph, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (!glyph || result === null || result.requestKey !== requestKey) {
    return { status: "loading", parts: [], retry };
  }
  return { status: result.status, parts: result.parts, retry };
}
