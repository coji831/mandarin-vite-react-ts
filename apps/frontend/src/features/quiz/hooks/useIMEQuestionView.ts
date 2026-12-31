/**
 * useIMEQuestionView.ts
 * IME Simulator Quiz — input, radical-hint and live candidate state for IMEQuestionView.
 * Story 21.18: phonetic hint display and radical hint toggle. VisFix W6a: live IME candidates.
 */

import { useState, useCallback, useEffect, useRef } from "react";
import { stripToneMarks } from "@mandarin/shared-utils";
import { useHanzi } from "shared/hooks";
import { useQuizSessionStore } from "../stores/quizSessionStore";
import { getRadicalHint, searchPinyinCandidates } from "../services/hintService";
import type { ImeCandidate } from "../services/hintService";

/** Debounce for the live IME candidate fetch — reset on every keystroke (typing pause). */
const CANDIDATE_DEBOUNCE_MS = 500;
const CANDIDATE_PAGE_SIZE = 30;

export function useIMEQuestionView() {
  const inputRef = useRef<HTMLInputElement>(null);
  const currentIndex = useQuizSessionStore((s) => s.currentIndex);
  const questions = useQuizSessionStore((s) => s.questions);
  const question = questions[currentIndex];
  const { text, radical, answer, lang } = useHanzi();
  const hintsRemaining = useQuizSessionStore((s) => s.hintsRemaining);
  const showRadicalHint = useQuizSessionStore((s) => s.showRadicalHint);
  const currentPhoneticHint = useQuizSessionStore((s) => s.currentPhoneticHint);
  const consumeHint = useQuizSessionStore((s) => s.useHint);
  const applyRadicalPenalty = useQuizSessionStore((s) => s.applyRadicalPenalty);
  const [inputValue, setInputValue] = useState("");
  const [radicalHintData, setRadicalHintData] = useState<{
    glyph: string;
    meaning: string;
  } | null>(null);
  const [radicalLoading, setRadicalLoading] = useState(false);
  // Guards against re-fetching when the previous fetch resolved to no data
  // (e.g. 佘 has no radical). Without this, a null result would re-fire the
  // effect forever (V19 infinite refetch loop).
  const [radicalHintFetched, setRadicalHintFetched] = useState(false);

  // ─── Live IME candidates (VisFix W6a) ──────────────────────────────
  const [candidates, setCandidates] = useState<ImeCandidate[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [candidatesError, setCandidatesError] = useState<string | null>(null);
  // Monotonic request id — ignores out-of-order responses from older fetches.
  const candidateRequestRef = useRef(0);

  // Load radical hint data when user requests it (once per question)
  useEffect(() => {
    if (showRadicalHint && question?.character && !radicalHintFetched && !radicalLoading) {
      setRadicalLoading(true);
      getRadicalHint(question.character)
        .then((data) => {
          setRadicalHintData(data);
          setRadicalHintFetched(true);
          setRadicalLoading(false);
        })
        .catch(() => {
          setRadicalHintFetched(true);
          setRadicalLoading(false);
        });
    }
  }, [showRadicalHint, question?.character, radicalHintFetched, radicalLoading]);

  useEffect(() => {
    setInputValue("");
    setRadicalHintData(null);
    setRadicalHintFetched(false);
    setCandidates([]);
    setCandidatesLoading(false);
    setCandidatesError(null);
    candidateRequestRef.current += 1; // invalidate any in-flight candidate fetch
    if (inputRef.current) inputRef.current.focus();
  }, [currentIndex]);

  const handleSubmit = useCallback(() => {
    const raw = inputValue.trim();
    if (!raw) return;
    // Graded in simplified; `answer` also accepts traditional forms such as 著 for 着.
    const expected = question?.character ? [question.character] : [];
    useQuizSessionStore.getState().submitAnswer(answer(raw, expected), 0);
  }, [inputValue, question?.character, answer]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") handleSubmit();
    },
    [handleSubmit],
  );

  const handleRadicalHint = useCallback(() => {
    if (hintsRemaining <= 0) return;
    consumeHint();
    applyRadicalPenalty();
  }, [hintsRemaining, consumeHint, applyRadicalPenalty]);

  // ─── Live IME candidates (VisFix W6a) ──────────────────────────────

  /** Strip tone marks from pinyin (shè → she) for prefix matching. */
  const normalizePinyin = useCallback((p: string): string => {
    return stripToneMarks(p).toLowerCase();
  }, []);

  /**
   * Merge the fetched candidates with the correct answer so it is always
   * selectable — but only when the typed query matches the question's pinyin.
   * Appending an unrelated character to a wrong-pinyin candidate list would
   * confuse the user, so relevance is checked via a tone-stripped prefix match.
   */
  const mergeCandidates = useCallback(
    (
      results: ImeCandidate[],
      correctGlyph?: string | null,
      correctPinyin?: string,
      query?: string,
    ): ImeCandidate[] => {
      const seen = new Set<string>();
      const merged: ImeCandidate[] = [];
      for (const r of results) {
        if (!seen.has(r.glyph)) {
          seen.add(r.glyph);
          merged.push(r);
        }
      }
      if (correctGlyph && !seen.has(correctGlyph) && correctPinyin) {
        const q = (query ?? "").toLowerCase();
        const norm = normalizePinyin(correctPinyin);
        const relevant = norm.length > 0 && (norm.startsWith(q) || q.startsWith(norm));
        if (relevant) {
          merged.push({ glyph: correctGlyph, pinyin: correctPinyin, tone: 0, meaning: null });
        }
      }
      return merged;
    },
    [normalizePinyin],
  );

  // Debounced fetch while the user types pinyin. Edge cases per
  // frontend-input-handling: the timer resets on every keystroke (cleanup
  // clears the stale timer); out-of-order responses are ignored via requestId;
  // empty input clears candidates; a committed CJK glyph (after selecting a
  // candidate) does not re-trigger a search — the current candidates stay
  // visible so the user can switch before submitting.
  useEffect(() => {
    const trimmed = inputValue.trim();

    if (trimmed === "") {
      setCandidates([]);
      setCandidatesLoading(false);
      setCandidatesError(null);
      return;
    }

    if (!/^[a-zA-Z]+$/.test(trimmed)) return; // committed glyph — keep candidates

    setCandidatesLoading(true);
    setCandidatesError(null);
    const requestId = ++candidateRequestRef.current;

    const timer = setTimeout(() => {
      void searchPinyinCandidates(trimmed, CANDIDATE_PAGE_SIZE).then((response) => {
        if (candidateRequestRef.current !== requestId) return; // stale response
        if (!response) {
          setCandidates([]);
          setCandidatesError(`No candidates for "${trimmed}"`);
        } else {
          setCandidates(
            mergeCandidates(
              response.results,
              question?.character,
              question?.displayPinyin,
              trimmed,
            ),
          );
        }
        setCandidatesLoading(false);
      });
    }, CANDIDATE_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [inputValue, question?.character, question?.displayPinyin, mergeCandidates]);

  const handleCandidateSelect = useCallback(
    (candidate: ImeCandidate) => {
      // Commit the glyph as the answer: the input shows it in the learner's script and
      // Submit grades it in simplified.
      setInputValue(text(candidate.glyph));
    },
    [text],
  );

  return {
    question,
    text,
    radical,
    lang,
    hintsRemaining,
    showRadicalHint,
    currentPhoneticHint,
    radicalLoading,
    radicalHintData,
    inputRef,
    inputValue,
    setInputValue,
    handleKeyDown,
    handleSubmit,
    handleRadicalHint,
    handleCandidateSelect,
    candidates,
    candidatesLoading,
    candidatesError,
  };
}
