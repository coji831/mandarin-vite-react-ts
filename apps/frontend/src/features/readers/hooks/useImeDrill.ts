/**
 * @file hooks/useImeDrill.ts
 * @description State for the Pinyin-IME drill (Epic 40 / Story 40-7).
 *
 * The drill shows the Pinyin of one character and asks the learner to pick it from
 * candidates. The candidates are the character plus its homophones (GET
 * /v1/characters/:glyph/homophones). A pick is checked by the server only
 * (POST /v1/study/typing/verify); the client never decides `is_correct`, and a
 * correct pick locks the drill. A wrong pick is recorded server-side and may be
 * retried.
 *
 * Remount the consumer with `key={glyph}` when the drilled character changes: the
 * hook keeps no per-glyph state of its own.
 *
 * States: `loading`, `ready`, `empty` (fewer than two candidates), `error`.
 * `outcome`: `idle`, `correct`, `wrong`, `error` (the check request failed).
 */
import { useCallback, useEffect, useState } from "react";
import { applyToneMark } from "@mandarin/shared-utils";
import type { CharacterHomophonesResponse } from "../types/api";
import { fetchCharacterHomophones, verifyTypingCandidate } from "../services/imeDrillService";
import { buildImeDrillItem, type DrillItem } from "../utils/imeDrill";

export type ImeDrillState = "loading" | "ready" | "empty" | "error";
export type ImeDrillOutcome = "idle" | "correct" | "wrong" | "error";

export type UseImeDrillResult = {
  state: ImeDrillState;
  /** The Pinyin prompt with tone marks; null unless ready. */
  prompt: string | null;
  /** Candidate glyphs in a stable order; empty unless ready. */
  options: string[];
  selected: string | null;
  select: (glyph: string) => void;
  /** Sends the selected candidate to the server. No-op with no selection or once correct. */
  check: () => Promise<void>;
  checking: boolean;
  outcome: ImeDrillOutcome;
  retry: () => void;
};

type Loaded = {
  attempt: number;
  data: CharacterHomophonesResponse | null;
  failed: boolean;
};

export function useImeDrill(glyph: string): UseImeDrillResult {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ImeDrillOutcome>("idle");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const requested = attempt;
    fetchCharacterHomophones(glyph)
      .then((data) => {
        if (!cancelled) setLoaded({ attempt: requested, data, failed: false });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ attempt: requested, data: null, failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [glyph, attempt]);

  const select = useCallback(
    (candidate: string) => {
      if (outcome === "correct") return;
      setSelected(candidate);
      setOutcome("idle");
    },
    [outcome],
  );

  const check = useCallback(async () => {
    if (selected === null || checking || outcome === "correct") return;
    setChecking(true);
    try {
      const result = await verifyTypingCandidate(glyph, selected);
      setOutcome(result.is_correct ? "correct" : "wrong");
    } catch {
      setOutcome("error");
    } finally {
      setChecking(false);
    }
  }, [glyph, selected, checking, outcome]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // Derived, never stored: a result from an earlier attempt is loading again.
  let state: ImeDrillState;
  let item: DrillItem | null = null;
  if (loaded === null || loaded.attempt !== attempt) {
    state = "loading";
  } else if (loaded.failed) {
    state = "error";
  } else {
    item = loaded.data ? buildImeDrillItem(glyph, loaded.data) : null;
    state = item ? "ready" : "empty";
  }

  return {
    state,
    prompt: item ? applyToneMark(item.pinyin, item.tone) : null,
    options: item ? item.options : [],
    selected,
    select,
    check,
    checking,
    outcome: state === "ready" ? outcome : "idle",
    retry,
  };
}
