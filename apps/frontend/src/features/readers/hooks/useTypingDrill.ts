/**
 * @file hooks/useTypingDrill.ts
 * @description State and reads for the Pinyin typing drill (Epic 54 / Story 54-5).
 *
 * Reads only: the texts at the level (GET passages, GET passages/:id) build the words, and the
 * meaning is read from GET words/:glyph when the learner asks for the answer. Nothing typed is
 * checked or stored, and no write goes to the server.
 *
 * Status is derived for the level that was asked for, so a stale result never shows:
 * - `loading` until the current request settles;
 * - `ready` with at least one word; `empty` when the texts give no word;
 * - `error` when a read fails; `retry` asks again.
 *
 * "Show answer" toggles the answer for the current word. Its meaning is fetched on first
 * reveal and a failed or missing lookup leaves the meaning out, not the pinyin.
 */
import { useCallback, useEffect, useState } from "react";
import { fetchPassageDetail, fetchPassages } from "../services/passageService";
import { fetchWordLookup } from "../services/wordLookupService";
import { pickTypingWords, type TypingWord } from "../utils/typingDrill";

export type TypingDrillStatus = "loading" | "ready" | "empty" | "error";

export type UseTypingDrillResult = {
  status: TypingDrillStatus;
  /** The word on screen, only when `status` is `ready`. */
  current: TypingWord | null;
  /** True on the last word: Next is hidden. */
  isLast: boolean;
  /** The learner's typed pinyin. Held only while the word is on screen. */
  typed: string;
  setTyped: (value: string) => void;
  /** True while the current word's answer is shown. */
  revealed: boolean;
  /** Toggles the current word's answer. */
  toggleAnswer: () => void;
  /**
   * The current word's meaning once its lookup settles: `undefined` while loading, `null` when
   * there is none. Only meaningful while `revealed`.
   */
  meaning: string | null | undefined;
  /** Moves to the next word and clears the typed pinyin. */
  next: () => void;
  retry: () => void;
};

type LoadResult = {
  requestKey: string;
  status: Exclude<TypingDrillStatus, "loading">;
  words: readonly TypingWord[];
};

type GlossResult = { glyph: string; value: string | null };

export function useTypingDrill(level: number): UseTypingDrillResult {
  const [attempt, setAttempt] = useState(0);
  const [load, setLoad] = useState<LoadResult | null>(null);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [answerGlyph, setAnswerGlyph] = useState<string | null>(null);
  const [gloss, setGloss] = useState<GlossResult | null>(null);

  const requestKey = `${level}#${attempt}`;

  useEffect(() => {
    let cancelled = false;
    const key = `${level}#${attempt}`;
    fetchPassages(level)
      .then((list) => Promise.all(list.map((passage) => fetchPassageDetail(passage.id))))
      .then((texts) => {
        if (cancelled) return;
        const words = pickTypingWords(texts);
        setLoad({ requestKey: key, status: words.length > 0 ? "ready" : "empty", words });
      })
      .catch(() => {
        if (cancelled) return;
        setLoad({ requestKey: key, status: "error", words: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [level, attempt]);

  // Meaning: fetched once per word, on its first reveal.
  useEffect(() => {
    if (answerGlyph === null) return;
    let cancelled = false;
    const glyph = answerGlyph;
    fetchWordLookup(glyph)
      .then((data) => {
        if (!cancelled) setGloss({ glyph, value: data?.gloss ?? null });
      })
      .catch(() => {
        if (!cancelled) setGloss({ glyph, value: null });
      });
    return () => {
      cancelled = true;
    };
  }, [answerGlyph]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const settled = load !== null && load.requestKey === requestKey ? load : null;
  const status: TypingDrillStatus = settled ? settled.status : "loading";
  const words = settled?.words ?? [];
  const current = status === "ready" ? (words[index] ?? null) : null;
  const revealed = current !== null && answerGlyph === current.glyph;
  const meaning =
    revealed && gloss !== null && gloss.glyph === current.glyph ? gloss.value : undefined;

  const toggleAnswer = useCallback(() => {
    if (current === null) return;
    setAnswerGlyph((glyph) => (glyph === current.glyph ? null : current.glyph));
  }, [current]);

  const next = useCallback(() => {
    setIndex((i) => i + 1);
    setTyped("");
  }, []);

  return {
    status,
    current,
    isLast: current !== null && index >= words.length - 1,
    typed,
    setTyped,
    revealed,
    toggleAnswer,
    meaning,
    next,
    retry,
  };
}
