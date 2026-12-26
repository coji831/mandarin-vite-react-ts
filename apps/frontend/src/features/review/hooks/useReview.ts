/**
 * useReview.ts
 * Phase 1 Review — Strategy-powered review flow hook.
 * Uses ReviewStrategy to determine step flow and evaluate answers.
 * No Zustand, no session management. Uses local useState.
 *
 * Guests (rework-proposal §1 / BM-1): practice is NOT locked — only persistence
 * is. When no one is signed in the queue is derived in memory from public
 * content (`fetchGuestReviewItems`). Guest ratings are scheduled in memory via
 * `recordGuestRating` (srs-core, Story 45-06) and never posted, because the
 * SRS endpoints are requireAuth and there is nothing to persist yet.
 */
import { useState, useCallback, useRef } from "react";
import type { ReviewItem, Rating, ReviewSource, ReviewStep, ReviewSessionResult } from "../types";
import { reviewService } from "../services/reviewService";
import { addPendingRating, sendPendingRatings } from "../services/ratingOutbox";
import { fetchGuestReviewItems, recordGuestRating } from "../services/guestReviewSource";
import { getReviewStrategy } from "../engine/strategies";
import { stripToneAndDigits, extractToneNumber } from "@mandarin/shared-utils";
import { toNormalizedError } from "shared/api";
import type { NormalizedError } from "@mandarin/shared-types";
import { useAuth } from "features/auth";

/**
 * Parse user pinyin input into { pinyin, tone } using the canonical shared parser.
 * Handles tone-marked ("mà" → 4), digit-suffixed ("hao3" → 3), neutral digit
 * ("ma5"/"ma0" → tone 0), and plain ("ma" → 0) forms.
 */
export function parsePinyinInput(input: string): { pinyin: string; tone: number } {
  const cleaned = input.trim().toLowerCase();
  return { pinyin: stripToneAndDigits(cleaned), tone: extractToneNumber(cleaned) };
}

export function useReview() {
  const { isAuthenticated, user } = useAuth();
  // Who this session's ratings belong to, fixed when the queue is fetched: a
  // session that expires mid-review must not turn into a guest session.
  const ownerRef = useRef<string | null>(null);
  const savingRef = useRef(false);
  const [unsaved, setUnsaved] = useState(0);
  const [lost, setLost] = useState(false);
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [step, setStep] = useState<ReviewStep>("pick");
  const [loading, setLoading] = useState(false);
  // Bug 2: keep the full NormalizedError so ReviewView can classify an
  // auth failure (session expiry) via isAuthFailure instead of a bare string.
  const [error, setError] = useState<NormalizedError | null>(null);
  const [source, setSource] = useState<ReviewSource>("due");

  /* ── Per-item state ────────────────────────────── */
  const [userPinyin, setUserPinyin] = useState("");
  const [userTone, setUserTone] = useState(0);
  const [pinyinCorrect, setPinyinCorrect] = useState(false);
  const [toneCorrect, setToneCorrect] = useState(false);

  /* ── Session results ────────────────────────────── */
  const [sessionResult, setSessionResult] = useState<ReviewSessionResult>({
    pinyinCorrect: 0,
    pinyinTotal: 0,
    toneCorrect: 0,
    toneTotal: 0,
    ratings: { easy: 0, good: 0, again: 0 },
  });

  /* ── Helpers ────────────────────────────────────── */

  const resetPerItem = useCallback(() => {
    setUserPinyin("");
    setUserTone(0);
    setPinyinCorrect(false);
    setToneCorrect(false);
  }, []);

  const getStrategyForIndex = useCallback(
    (index: number) => {
      const item = items[index];
      if (!item) return undefined;
      return getReviewStrategy(item.itemType);
    },
    [items],
  );

  /* ── Fetch items ────────────────────────────────── */

  const fetchItems = useCallback(
    async (src: ReviewSource, type: string) => {
      setLoading(true);
      setError(null);
      setCurrentIndex(0);
      setSource(src);
      resetPerItem();
      setSessionResult({
        pinyinCorrect: 0,
        pinyinTotal: 0,
        toneCorrect: 0,
        toneTotal: 0,
        ratings: { easy: 0, good: 0, again: 0 },
      });
      try {
        // Registered learners get the scheduled SRS queue; guests get the same
        // cards derived from public content, in memory, for this session only.
        ownerRef.current = isAuthenticated ? (user?.id ?? null) : null;
        setLost(false);
        // Send what an earlier session could not, so the due queue reflects it.
        setUnsaved(ownerRef.current ? await sendPendingRatings(ownerRef.current) : 0);
        const data = isAuthenticated
          ? await reviewService.fetchItems(src, type)
          : await fetchGuestReviewItems(type);
        setItems(data);
        if (data.length === 0) {
          setStep("complete");
        } else {
          const strategy = getReviewStrategy(data[0].itemType);
          setStep(strategy?.initialStep ?? "pinyin");
        }
      } catch (err) {
        setError(toNormalizedError(err, "Failed to load review items"));
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [resetPerItem, isAuthenticated, user?.id],
  );

  const startReview = useCallback(
    (src: ReviewSource, _type: string) => {
      fetchItems(src, _type);
    },
    [fetchItems],
  );

  /* ── Step 1: Pinyin submission ──────────────────── */

  const submitPinyin = useCallback(
    (input: string) => {
      const item = items[currentIndex];
      if (!item || step !== "pinyin") return;

      const parsed = parsePinyinInput(input);
      setUserPinyin(parsed.pinyin);
      setUserTone(parsed.tone);

      const strategy = getReviewStrategy(item.itemType);
      const evaluation = strategy
        ? strategy.evaluate(item, { type: "pinyin", value: parsed.pinyin })
        : { correct: false };
      const isCorrect = evaluation.correct;
      setPinyinCorrect(isCorrect);

      setSessionResult((prev) => ({
        ...prev,
        pinyinTotal: prev.pinyinTotal + 1,
        pinyinCorrect: prev.pinyinCorrect + (isCorrect ? 1 : 0),
      }));

      setStep("result");
    },
    [items, currentIndex, step],
  );

  /* ── Option selection ──────────────────────────── */

  const selectOption = useCallback(
    (optionId: string) => {
      const item = items[currentIndex];
      if (!item || step !== "option") return;

      const strategy = getReviewStrategy(item.itemType);
      const evaluation = strategy
        ? strategy.evaluate(item, { type: "option", value: optionId })
        : { correct: false };
      const isCorrect = evaluation.correct;
      setPinyinCorrect(isCorrect);

      setSessionResult((prev) => ({
        ...prev,
        pinyinTotal: prev.pinyinTotal + 1,
        pinyinCorrect: prev.pinyinCorrect + (isCorrect ? 1 : 0),
      }));

      setStep("result");
    },
    [items, currentIndex, step],
  );

  /* ── Step 2: Tone selection ─────────────────────── */

  const selectTone = useCallback(
    (tone: number) => {
      const item = items[currentIndex];
      if (!item || step !== "tone") return;

      setUserTone(tone);

      const strategy = getReviewStrategy(item.itemType);
      const evaluation = strategy
        ? strategy.evaluate(item, { type: "tone", value: tone })
        : { correct: false };
      const isCorrect = evaluation.correct;
      setToneCorrect(isCorrect);

      setSessionResult((prev) => ({
        ...prev,
        toneTotal: prev.toneTotal + 1,
        toneCorrect: prev.toneCorrect + (isCorrect ? 1 : 0),
      }));

      setStep("result");
    },
    [items, currentIndex, step],
  );

  /* ── Expiry: reveal the answer, never advance ───── */

  /**
   * Epic 38 / Story 38-7: the audio-first window expired with no answer. The
   * item counts as unanswered-incorrect and the result step shows the answer;
   * the learner still rates it. Nothing advances on its own.
   */
  const revealAnswer = useCallback(() => {
    const item = items[currentIndex];
    if (!item || (step !== "pinyin" && step !== "tone" && step !== "option")) return;
    const isToneStep = step === "tone";
    setPinyinCorrect(false);
    setToneCorrect(false);
    setSessionResult((prev) =>
      isToneStep
        ? { ...prev, toneTotal: prev.toneTotal + 1 }
        : { ...prev, pinyinTotal: prev.pinyinTotal + 1 },
    );
    setStep("result");
  }, [items, currentIndex, step]);

  /* ── Step 3: Rating + advance ───────────────────── */

  const rateItem = useCallback(
    async (rating: Rating) => {
      const item = items[currentIndex];
      if (!item || step !== "result") return;

      if (savingRef.current) return;
      savingRef.current = true;
      const owner = ownerRef.current;
      try {
        if (owner) {
          if (!isAuthenticated) throw new Error("Session ended");
          await reviewService.recordRating(item.itemType, item.itemId, rating, item.skillDimension);
        } else {
          // Guests: schedule in memory only (Story 45-06). No request, no storage
          // write. Keyed by item.id, the same key orderGuestItemsByDue reads.
          recordGuestRating(item.id, rating);
        }
      } catch {
        const { itemType, itemId, skillDimension } = item;
        if (owner && addPendingRating(owner, { itemType, itemId, rating, skillDimension })) {
          setUnsaved((n) => n + 1);
        } else {
          setLost(true);
        }
      } finally {
        savingRef.current = false;
      }

      setSessionResult((prev) => ({
        ...prev,
        ratings: { ...prev.ratings, [rating]: prev.ratings[rating] + 1 },
      }));

      if (currentIndex + 1 >= items.length) {
        setStep("complete");
      } else {
        setCurrentIndex((i) => i + 1);
        resetPerItem();
        const nextStrategy = getStrategyForIndex(currentIndex + 1);
        setStep(nextStrategy?.initialStep ?? "pinyin");
      }
    },
    [items, currentIndex, step, resetPerItem, getStrategyForIndex, isAuthenticated],
  );

  /* ── Computed values ────────────────────────────── */

  const currentItem = items[currentIndex] ?? null;
  const totalItems = items.length;
  const contentType = currentItem?.itemType ?? "pinyin-syllable";

  return {
    /* State */
    unsaved,
    lost,
    step,
    currentItem,
    loading,
    error,
    source,
    contentType,
    currentIndex,
    totalItems,
    userPinyin,
    userTone,
    pinyinCorrect,
    toneCorrect,
    sessionResult,
    /* Actions */
    startReview,
    submitPinyin,
    selectOption,
    selectTone,
    rateItem,
    revealAnswer,
    /* Progress */
    progress: { current: currentIndex + 1, total: totalItems },
  };
}
