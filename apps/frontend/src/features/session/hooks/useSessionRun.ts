/**
 * @file features/session/hooks/useSessionRun.ts
 * @description State of the daily run (Epic 51 / Story 51-6): the card item and the read passage (loaded together),
 *   the current step, and the rating status. A rating moves the run at once and is kept through `recordRunRating`;
 *   its status is "sending" until the outbox settles, then "saved" or "kept". The hook calls the run service only.
 */
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../auth";
import type { Rating, ReviewItem } from "../../review/types";
import { stepAfterRating, type RunStep } from "../utils/runStep";
import { fetchRunItem, fetchRunPassage, recordRunRating } from "../services/runService";
import type { RunPassage } from "../services/runService";

export type RunLoadStatus = "loading" | "ready" | "failed";
export type RatingStatus = "idle" | "sending" | "saved" | "kept";

export interface UseSessionRunResult {
  loadStatus: RunLoadStatus;
  item: ReviewItem | null;
  passage: RunPassage | null;
  step: RunStep;
  ratingStatus: RatingStatus;
  lastRating: Rating | null;
  showAnswer: () => void;
  /** Front "Skip this": goes to read without a rating. */
  skipToRead: () => void;
  rate: (rating: Rating) => void;
  /** Miss "Continue" goes to read. */
  continueFromMiss: () => void;
  /** Read "I understood it" and "Skip this" go to sentence (the write step is 51-7). */
  readDone: () => void;
  /** Sentence "Finish" and "Skip this" go to the summary placeholder. */
  finish: () => void;
  reload: () => void;
}

type LoadSnapshot = { status: RunLoadStatus; item: ReviewItem | null; passage: RunPassage | null };

const LOADING: LoadSnapshot = { status: "loading", item: null, passage: null };

export function useSessionRun(): UseSessionRunResult {
  const { isAuthenticated, user } = useAuth();
  const userId = isAuthenticated ? (user?.id ?? null) : null;
  const [snapshot, setSnapshot] = useState<LoadSnapshot>(LOADING);
  const [attempt, setAttempt] = useState(0);
  const [step, setStep] = useState<RunStep>("front");
  const [ratingStatus, setRatingStatus] = useState<RatingStatus>("idle");
  const [lastRating, setLastRating] = useState<Rating | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchRunItem(isAuthenticated), fetchRunPassage()])
      .then(([item, passage]) => {
        if (active) setSnapshot({ status: "ready", item, passage });
      })
      .catch(() => {
        if (active) setSnapshot({ status: "failed", item: null, passage: null });
      });
    return () => {
      active = false;
    };
  }, [attempt, isAuthenticated]);

  const reload = useCallback(() => {
    setSnapshot(LOADING);
    setAttempt((n) => n + 1);
  }, []);

  const item = snapshot.item;

  const rate = useCallback(
    (rating: Rating) => {
      if (!item) return;
      setLastRating(rating);
      setRatingStatus("sending");
      setStep(stepAfterRating(rating));
      recordRunRating(userId, item, rating)
        .then((sent) => setRatingStatus(sent ? "saved" : "kept"))
        .catch(() => setRatingStatus("kept"));
    },
    [item, userId],
  );

  return {
    loadStatus: snapshot.status,
    item,
    passage: snapshot.passage,
    step,
    ratingStatus,
    lastRating,
    showAnswer: () => setStep("answer"),
    skipToRead: () => setStep("read"),
    rate,
    continueFromMiss: () => setStep("read"),
    readDone: () => setStep("sentence"),
    finish: () => setStep("summary"),
    reload,
  };
}
