/**
 * @file features/session/hooks/useSessionRun.ts
 * @description State of the daily run (Epic 51 / Stories 51-6 and 51-7): the due items and the read passage (loaded
 *   together), the item index, the current step, and the rating status. The run loops over the items: each one goes
 *   through front, answer or miss, read, then the write step when due (signed in, subset character), then sentence;
 *   the next item starts on front, and when the queue is done the run moves to the summary placeholder. A rating moves
 *   the run at once and is kept through `recordRunRating`; its status is "sending" until the outbox settles, then
 *   "saved" or "kept". The write step's state is in `useWriteStep`. The hook calls the run service only.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../auth";
import type { Rating, ReviewItem } from "../../review/types";
import { stepAfterRating, type RunStep } from "../utils/runStep";
import { isWriteDue } from "../utils/writeStep";
import { fetchRunItems, fetchRunPassage, recordRunRating } from "../services/runService";
import type { RunPassage } from "../services/runService";
import { useWriteStep, type UseWriteStepResult } from "./useWriteStep";

export type RunLoadStatus = "loading" | "ready" | "failed";
export type RatingStatus = "idle" | "sending" | "saved" | "kept";

export interface UseSessionRunResult {
  loadStatus: RunLoadStatus;
  /** The item the run is on, or null when nothing is due. */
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
  /** Read "I understood it" and "Skip this" go to the write step when it is due, else to sentence. */
  readDone: () => void;
  write: UseWriteStepResult;
  /** Write "Check": compares the strokes and moves to the write result. */
  checkWrite: () => void;
  /** Write "Skip this" goes to sentence without a save. */
  skipWrite: () => void;
  /** Write result "Try again" returns to the write step with a clear canvas. */
  tryAgainWrite: () => void;
  /** Write result "Continue" goes to sentence. */
  writeContinue: () => void;
  /** Sentence "Finish" and "Skip this" move to the next item, or to the summary when the queue is empty. */
  finish: () => void;
  reload: () => void;
}

type LoadSnapshot = { status: RunLoadStatus; items: ReviewItem[]; passage: RunPassage | null };

const LOADING: LoadSnapshot = { status: "loading", items: [], passage: null };

export function useSessionRun(): UseSessionRunResult {
  const { isAuthenticated, user } = useAuth();
  const userId = isAuthenticated ? (user?.id ?? null) : null;
  const [snapshot, setSnapshot] = useState<LoadSnapshot>(LOADING);
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<RunStep>("front");
  const [ratingStatus, setRatingStatus] = useState<RatingStatus>("idle");
  const [lastRating, setLastRating] = useState<Rating | null>(null);
  // Each rating gets a sequence number so a late settle from an earlier item cannot overwrite a newer status.
  const ratingSeq = useRef(0);

  useEffect(() => {
    let active = true;
    Promise.all([fetchRunItems(isAuthenticated), fetchRunPassage()])
      .then(([items, passage]) => {
        if (active) setSnapshot({ status: "ready", items, passage });
      })
      .catch(() => {
        if (active) setSnapshot({ status: "failed", items: [], passage: null });
      });
    return () => {
      active = false;
    };
  }, [attempt, isAuthenticated]);

  const reload = useCallback(() => {
    setSnapshot(LOADING);
    setIndex(0);
    setStep("front");
    setAttempt((n) => n + 1);
  }, []);

  const item = snapshot.items[index] ?? null;
  const write = useWriteStep(item, userId);

  const rate = useCallback(
    (rating: Rating) => {
      if (!item) return;
      const seq = ++ratingSeq.current;
      setLastRating(rating);
      setRatingStatus("sending");
      setStep(stepAfterRating(rating));
      recordRunRating(userId, item, rating)
        .then((sent) => {
          if (seq === ratingSeq.current) setRatingStatus(sent ? "saved" : "kept");
        })
        .catch(() => {
          if (seq === ratingSeq.current) setRatingStatus("kept");
        });
    },
    [item, userId],
  );

  // Finishing an item starts the next one on front; with the queue done, the run ends on the summary.
  const finish = useCallback(() => {
    ratingSeq.current++;
    setRatingStatus("idle");
    setLastRating(null);
    if (index + 1 < snapshot.items.length) {
      setIndex(index + 1);
      setStep("front");
    } else {
      setStep("summary");
    }
  }, [index, snapshot.items.length]);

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
    readDone: () => {
      if (item && isWriteDue(item, isAuthenticated)) {
        write.reset();
        setStep("write");
      } else {
        setStep("sentence");
      }
    },
    write,
    checkWrite: () => {
      if (write.check()) setStep("writeResult");
    },
    skipWrite: () => {
      write.reset();
      setStep("sentence");
    },
    tryAgainWrite: () => {
      write.tryAgain();
      setStep("write");
    },
    writeContinue: () => {
      write.reset();
      setStep("sentence");
    },
    finish,
    reload,
  };
}
