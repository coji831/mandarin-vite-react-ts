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
 *
 * Story 51-9: a signed-in learner's position is saved on each change (`saveRunPosition`) and restored when the run loads
 * (`restoreStep`); the saved row is cleared when the run reaches the summary. A rating that could not be sent is kept
 * (`kept`); a rating held because the sign-in ended sets `sessionExpired`. A saved position the queue no longer reaches
 * restores nothing: the run starts at the first item.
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
import { clearSavedRun, fetchSavedRun, saveRunPosition } from "../services/sessionRunService";
import { restoreStep } from "../utils/runResume";
import { resendKeptRatings, type RatingOutcome } from "../services/runService";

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
  /** True when a rating was held because the sign-in ended: the expired screen (51-9). */
  sessionExpired: boolean;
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
  /** Save-failure "Try again": sends the kept ratings again, then goes to read (51-9). */
  retryRating: () => void;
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

/** The saved run for a signed-in learner, or null. A failed read is treated as no saved run (the run still starts). */
function loadSavedRun(isAuthenticated: boolean) {
  return isAuthenticated ? fetchSavedRun().catch(() => null) : Promise.resolve(null);
}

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
  const [sessionExpired, setSessionExpired] = useState(false);
  const [ratedCount, setRatedCount] = useState(0);
  const [readsFinished, setReadsFinished] = useState(0);
  // Each rating gets a sequence number so a late settle from an earlier item cannot overwrite a newer status.
  const ratingSeq = useRef(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [items, passage, newWord] = await Promise.all([
          fetchRunItems(isAuthenticated),
          fetchRunPassage(),
          fetchNewRunWord(isAuthenticated),
        ]);
        const saved = await loadSavedRun(isAuthenticated);
        if (!active) return;
        setSnapshot({ status: "ready", items, passage, newWord });
        const queueLength = newWord ? items.length + 1 : items.length;
        if (saved && saved.itemIndex < queueLength) {
          // A saved position restores to its item and step; a saved item the queue no longer reaches starts the run.
          const isNewItem = newWord !== null && saved.itemIndex === items.length;
          setIndex(saved.itemIndex);
          setStep(restoreStep(saved.step, isNewItem));
          return;
        }
        // With nothing due, a new word is the first step of the run.
        setStep(items.length === 0 && newWord ? "newWord" : "front");
      } catch {
        if (active) setSnapshot(FAILED);
      }
    })();
    return () => {
      active = false;
    };
  }, [attempt, isAuthenticated]);

  // Saves each change of position for a signed-in learner. The run's first frame is not saved: a run that has not moved
  // leaves no row, so Today shows the resume screen only for a run that was left part way.
  useEffect(() => {
    if (snapshot.status !== "ready" || userId === null || step === "summary") return;
    if (index === 0 && (step === "front" || step === "newWord")) return;
    void saveRunPosition({ itemIndex: index, step }).catch(() => undefined);
  }, [snapshot.status, userId, index, step]);

  // A finished run clears its saved row.
  useEffect(() => {
    if (step !== "summary" || userId === null) return;
    void clearSavedRun().catch(() => undefined);
  }, [step, userId]);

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

  // Applies a settled rating to the status; a held rating also marks the sign-in as ended (51-9).
  const settleRating = useCallback((outcome: RatingOutcome) => {
    setRatingStatus(outcome === "saved" ? "saved" : "kept");
    if (outcome === "expired") setSessionExpired(true);
  }, []);

  const rate = useCallback(
    (rating: Rating) => {
      if (!item) return;
      const seq = ++ratingSeq.current;
      setLastRating(rating);
      setRatedCount((n) => n + 1);
      setRatingStatus("sending");
      setStep(isNewItem ? stepAfterNewRating(rating) : stepAfterRating(rating));
      recordRunRating(userId, item, rating)
        .then((outcome) => {
          if (seq === ratingSeq.current) settleRating(outcome);
        })
        .catch(() => {
          if (seq === ratingSeq.current) setRatingStatus("kept");
        });
    },
    [item, isNewItem, userId, settleRating],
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
    sessionExpired,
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
    retryRating: () => {
      setStep("read");
      if (userId === null) return;
      const seq = ++ratingSeq.current;
      setRatingStatus("sending");
      resendKeptRatings(userId)
        .then((outcome) => {
          if (seq === ratingSeq.current) settleRating(outcome);
        })
        .catch(() => {
          if (seq === ratingSeq.current) setRatingStatus("kept");
        });
    },
    finish,
    reload,
  };
}
