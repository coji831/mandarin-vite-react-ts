/**
 * @file features/session/hooks/useSessionRun.ts
 * @description State of the daily run (Epic 51 / Stories 51-6 to 51-8): the due items, the read passage and the new word
 *   (loaded together), the item index, the current step, and the rating status. The queue is the due items, then the
 *   new word when there is one. Each due item goes through front, answer or miss, read, then the write step when due
 *   (signed in, subset character), then sentence. The new word goes through newWord, newAnswer, read (or read-rated),
 *   the write step when due, then sentence. When the queue is done the run moves to the summary, which reads the counts
 *   this hook keeps: the ratings made and the passage reads finished. A rating moves the run at once and is kept
 *   through `recordRunRating`; its status is "sending" until the outbox settles, then "saved" or "kept". The write
 *   step's state is in `useWriteStep`. The hook calls the run service only.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../auth";
import type { Rating, ReviewItem } from "../../review/types";
import { stepAfterNewRating, stepAfterRating, type RunStep } from "../utils/runStep";
import { isWriteDue } from "../utils/writeStep";
import {
  fetchNewRunWord,
  fetchRunItems,
  fetchRunPassage,
  recordRunRating,
} from "../services/runService";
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
  /** The run's totals for the summary: the items rated, and the stories read (0 or 1: the run reads one passage). */
  summary: { reviewed: number; storiesRead: number };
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

type LoadSnapshot = {
  status: RunLoadStatus;
  items: ReviewItem[];
  passage: RunPassage | null;
  newWord: ReviewItem | null;
};

const LOADING: LoadSnapshot = { status: "loading", items: [], passage: null, newWord: null };
const FAILED: LoadSnapshot = { status: "failed", items: [], passage: null, newWord: null };

export function useSessionRun(): UseSessionRunResult {
  const { isAuthenticated, user } = useAuth();
  const userId = isAuthenticated ? (user?.id ?? null) : null;
  const [snapshot, setSnapshot] = useState<LoadSnapshot>(LOADING);
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<RunStep>("front");
  const [ratingStatus, setRatingStatus] = useState<RatingStatus>("idle");
  const [lastRating, setLastRating] = useState<Rating | null>(null);
  const [ratedCount, setRatedCount] = useState(0);
  const [readsFinished, setReadsFinished] = useState(0);
  // Each rating gets a sequence number so a late settle from an earlier item cannot overwrite a newer status.
  const ratingSeq = useRef(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchRunItems(isAuthenticated),
      fetchRunPassage(),
      fetchNewRunWord(isAuthenticated),
    ])
      .then(([items, passage, newWord]) => {
        if (!active) return;
        setSnapshot({ status: "ready", items, passage, newWord });
        // With nothing due, a new word is the first step of the run.
        setStep(items.length === 0 && newWord ? "newWord" : "front");
      })
      .catch(() => {
        if (active) setSnapshot(FAILED);
      });
    return () => {
      active = false;
    };
  }, [attempt, isAuthenticated]);

  const reload = useCallback(() => {
    setSnapshot(LOADING);
    setIndex(0);
    setStep("front");
    setRatedCount(0);
    setReadsFinished(0);
    setAttempt((n) => n + 1);
  }, []);

  // The queue: the due items, then the new word when there is one (the new word is always the last entry).
  const queue = snapshot.newWord ? [...snapshot.items, snapshot.newWord] : snapshot.items;
  const item = queue[index] ?? null;
  const isNewItem = snapshot.newWord !== null && index === snapshot.items.length;
  const write = useWriteStep(item, userId);

  const rate = useCallback(
    (rating: Rating) => {
      if (!item) return;
      const seq = ++ratingSeq.current;
      setLastRating(rating);
      setRatedCount((n) => n + 1);
      setRatingStatus("sending");
      setStep(isNewItem ? stepAfterNewRating(rating) : stepAfterRating(rating));
      recordRunRating(userId, item, rating)
        .then((sent) => {
          if (seq === ratingSeq.current) setRatingStatus(sent ? "saved" : "kept");
        })
        .catch(() => {
          if (seq === ratingSeq.current) setRatingStatus("kept");
        });
    },
    [item, isNewItem, userId],
  );

  // Finishing an item starts the next one (on newWord when it is the new word); with the queue done, the run ends on
  // the summary.
  const finish = useCallback(() => {
    ratingSeq.current++;
    setRatingStatus("idle");
    setLastRating(null);
    if (index + 1 < queue.length) {
      const nextIsNew = snapshot.newWord !== null && index + 1 === snapshot.items.length;
      setIndex(index + 1);
      setStep(nextIsNew ? "newWord" : "front");
    } else {
      setStep("summary");
    }
  }, [index, queue.length, snapshot.items.length, snapshot.newWord]);

  return {
    loadStatus: snapshot.status,
    item,
    passage: snapshot.passage,
    step,
    ratingStatus,
    lastRating,
    summary: {
      reviewed: ratedCount,
      storiesRead: snapshot.passage !== null && readsFinished > 0 ? 1 : 0,
    },
    showAnswer: () => setStep(isNewItem ? "newAnswer" : "answer"),
    skipToRead: () => setStep("read"),
    rate,
    continueFromMiss: () => setStep("read"),
    readDone: () => {
      setReadsFinished((n) => n + 1);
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
