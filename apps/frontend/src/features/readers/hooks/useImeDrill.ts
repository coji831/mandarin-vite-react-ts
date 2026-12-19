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

type DrillItem = { pinyin: string; tone: number; options: string[] };

type Loaded = {
  attempt: number;
  data: CharacterHomophonesResponse | null;
  failed: boolean;
};

/** Deterministic, glyph-seeded order so the answer is not always first. */
function rank(seed: string, value: string): number {
  let hash = 0;
  for (const ch of `${seed}|${value}`) {
    hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  }
  return hash;
}

/**
 * Builds the drill from the first reading: the character plus its homophones under
 * that reading. Null when fewer than two distinct candidates exist.
 */
export function buildImeDrillItem(
  glyph: string,
  data: CharacterHomophonesResponse,
): DrillItem | null {
  const reading = data.readings[0];
  if (!reading) return null;
  const candidates = [...new Set([glyph, ...reading.homophones.map((h) => h.glyph)])];
  if (candidates.length < 2) return null;
  const options = [...candidates].sort((a, b) => rank(glyph, a) - rank(glyph, b));
  return { pinyin: reading.pinyin, tone: reading.tone, options };
}

/**
 * The first single Han character in the passage, the drill's item. Null when the
 * passage has none.
 */
export function pickDrillGlyph(
  sentences: ReadonlyArray<{ words: ReadonlyArray<{ glyph: string }> }>,
): string | null {
  for (const sentence of sentences) {
    for (const word of sentence.words) {
      if (/^\p{Script=Han}$/u.test(word.glyph)) return word.glyph;
    }
  }
  return null;
}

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
