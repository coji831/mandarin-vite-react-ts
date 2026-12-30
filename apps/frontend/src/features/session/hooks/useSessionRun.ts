/**
 * @file features/session/hooks/useSessionRun.ts
 * @description State of the daily run (Epic 51 / Stories 51-6 to 51-9). The run reviews every word first (front, answer
 *   or miss; newWord and newAnswer for an unstudied one), then reads one passage, writes the due characters (HSK focus,
 *   signed in, subset characters), asks for one sentence and ends on the summary. A rating moves the run at once and is kept
 *   through `recordRunRating`; one that could not be sent shows the save-failure screen until it is retried, and one
 *   held because the sign-in ended sets `sessionExpired`.
 *
 * A signed-in learner's run (its words, counts and position) is saved on each change and restored on the next load, so
 * a resumed run has the same words. The saved row is cleared when the run reaches the summary.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { SessionRunItem, SessionRunState } from "@mandarin/shared-types";
import { useAuth } from "../../auth";
import { fetchFocus, readGuestFocus } from "../../focus";
import type { Rating } from "../../review/types";
import { reviewStep, type RunShape, type RunStep } from "../utils/runStep";
import { restorePosition, writeItems } from "../utils/runResume";
import { saveRunSummary } from "../utils/runSummaryStore";
import {
  fetchDueTomorrow,
  fetchRunPassage,
  fetchRunQueue,
  recordRunRating,
  resendKeptRatings,
  type RatingOutcome,
  type RunPassage,
} from "../services/runService";
import { clearSavedRun, fetchSavedRun, saveRunPosition } from "../services/sessionRunService";
import { useWriteStep, type UseWriteStepResult } from "./useWriteStep";

export type RunLoadStatus = "loading" | "ready" | "failed";
export type RatingStatus = "idle" | "sending" | "saved" | "kept";

export interface UseSessionRunResult {
  loadStatus: RunLoadStatus;
  /** The word the current step is about, or null when the run has none. */
  item: SessionRunItem | null;
  passage: RunPassage | null;
  /** True when the passage could not be loaded; the run goes on without it. */
  passageFailed: boolean;
  step: RunStep;
  ratingStatus: RatingStatus;
  lastRating: Rating | null;
  /** The word last rated, for the save-failure screen. */
  ratedItem: SessionRunItem | null;
  /** True when a rating was held because the sign-in ended: the expired screen (51-9). */
  sessionExpired: boolean;
  newWordsLeft: number;
  /** The parts of the run on screen; the step numbers and the progress bar count them (Story 54-6). */
  shape: RunShape;
  summary: { reviewed: number; movedUp: number; storiesRead: number; dueTomorrow: number };
  showAnswer: () => void;
  /** Review "Skip this": goes to the next word without a rating. */
  skipWord: () => void;
  rate: (rating: Rating) => void;
  /** Miss "Continue" goes to the next word. */
  continueFromMiss: () => void;
  /** Read "I understood it" counts the story and leaves the read step. */
  readDone: () => void;
  skipRead: () => void;
  write: UseWriteStepResult;
  checkWrite: () => void;
  /** Write "Skip this" and result "Continue" go to the next character, then to the sentence. */
  nextWrite: () => void;
  tryAgainWrite: () => void;
  /** Save-failure "Try again": sends the kept ratings again. */
  retryRating: () => void;
  /** Sentence "Finish" and "Skip this" end the run. */
  finish: () => void;
  reload: () => void;
}

const EMPTY_STATE: SessionRunState = {
  items: [],
  reviewed: 0,
  movedUp: 0,
  storiesRead: 0,
  writeIndex: 0,
  newWordsLeft: 0,
};

type Position = { state: SessionRunState; index: number; step: RunStep };

const START: Position = { state: EMPTY_STATE, index: 0, step: "front" };

export function useSessionRun(small = false): UseSessionRunResult {
  const { isAuthenticated, user } = useAuth();
  const userId = isAuthenticated ? (user?.id ?? null) : null;
  const [loadStatus, setLoadStatus] = useState<RunLoadStatus>("loading");
  const [passage, setPassage] = useState<RunPassage | null>(null);
  const [passageFailed, setPassageFailed] = useState(false);
  const [run, setRun] = useState<Position>(START);
  const [writes, setWrites] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [ratingStatus, setRatingStatus] = useState<RatingStatus>("idle");
  const [lastRating, setLastRating] = useState<Rating | null>(null);
  const [ratedItem, setRatedItem] = useState<SessionRunItem | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [dueTomorrow, setDueTomorrow] = useState(0);
  // Each rating gets a sequence number so a late settle from an earlier word cannot overwrite a newer status.
  const ratingSeq = useRef(0);
  // True once the learner has moved, so a run that was only opened leaves no saved row.
  const moved = useRef(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // "One more short round" starts a new run; only the first load resumes a saved one.
        const resume = isAuthenticated && attempt === 0;
        const [saved, nextPassage, focus] = await Promise.all([
          resume ? fetchSavedRun().catch(() => null) : null,
          // "failed" is kept apart from an empty library (null).
          fetchRunPassage(isAuthenticated).catch(() => "failed" as const),
          isAuthenticated ? fetchFocus().catch(() => "everyday" as const) : readGuestFocus(),
        ]);
        const hsk = focus === "hsk";
        let position = saved ? restorePosition(saved, hsk) : null;
        if (!position) {
          const queue = await fetchRunQueue(isAuthenticated, small);
          // With nothing due or new, the run opens at the read step when a text is shown (Story 54-6).
          const firstStep: RunStep =
            queue.items.length > 0
              ? reviewStep(queue.items[0].isNew)
              : nextPassage !== null
                ? "read"
                : "summary";
          position = { state: { ...EMPTY_STATE, ...queue }, index: 0, step: firstStep };
        }
        if (!active) return;
        setPassage(nextPassage === "failed" ? null : nextPassage);
        setPassageFailed(nextPassage === "failed");
        setWrites(hsk);
        setRun(position);
        setLoadStatus("ready");
      } catch {
        if (active) setLoadStatus("failed");
      }
    })();
    return () => {
      active = false;
    };
  }, [attempt, isAuthenticated, small]);

  const { state, index, step } = run;

  useEffect(() => {
    if (loadStatus !== "ready" || userId === null || step === "summary" || !moved.current) return;
    void saveRunPosition({ itemIndex: index, step, state }).catch(() => undefined);
  }, [loadStatus, userId, index, step, state]);

  // A finished run clears its saved row, keeps its counts for Today's done screen and reads tomorrow's count.
  useEffect(() => {
    if (step !== "summary" || userId === null) return;
    let active = true;
    saveRunSummary(userId, { reviewed: state.reviewed, movedUp: state.movedUp });
    void clearSavedRun().catch(() => undefined);
    void fetchDueTomorrow().then((count) => {
      if (active) setDueTomorrow(count);
    });
    return () => {
      active = false;
    };
  }, [step, userId, state.reviewed, state.movedUp]);

  const move = useCallback((next: (current: Position) => Position) => {
    moved.current = true;
    setRun(next);
  }, []);

  const goTo = useCallback(
    (nextStep: RunStep) => move((current) => ({ ...current, step: nextStep })),
    [move],
  );

  const reload = useCallback(() => {
    moved.current = false;
    ratingSeq.current++;
    setLoadStatus("loading");
    setRun(START);
    setRatingStatus("idle");
    setLastRating(null);
    setRatedItem(null);
    setDueTomorrow(0);
    setAttempt((n) => n + 1);
  }, []);

  // A learner whose sign-in ended keeps the write step (the run still has its parts); a guest never gets it.
  const toWrite =
    writes && state.items.length > 0 && (isAuthenticated || sessionExpired)
      ? writeItems(state)
      : [];
  // The parts on screen. The read part is shown when a text is, or when its loading failed (the run says so).
  const shape: RunShape = {
    review: state.items.length > 0,
    read: passage !== null || passageFailed,
    writes: toWrite.length > 0,
  };
  const writing = step === "write" || step === "writeResult";
  const sentenceWord = state.items[0];
  const item =
    (writing
      ? toWrite[state.writeIndex]
      : step === "sentence"
        ? sentenceWord
        : state.items[index]) ?? null;
  const write = useWriteStep(writing ? item : null, userId);

  // The part after the read step, or in its place when the read step is not shown: write, then sentence, then summary.
  const partAfterRead = (s: SessionRunState): RunStep => {
    const hasWrite = writes && s.items.length > 0 && isAuthenticated && writeItems(s).length > 0;
    if (hasWrite) return "write";
    return s.items.length > 0 ? "sentence" : "summary";
  };

  // The next word's first step, or, once every word is done, the read step (or the part after it when none is shown).
  const nextWord = (current: Position, readStep: RunStep = "read"): Position => {
    const next = current.index + 1;
    if (next < current.state.items.length) {
      return { ...current, index: next, step: reviewStep(current.state.items[next].isNew) };
    }
    return { ...current, step: shape.read ? readStep : partAfterRead(current.state) };
  };

  const afterRead = (storyRead: boolean) => {
    write.reset();
    move((current) => ({
      ...current,
      state: {
        ...current.state,
        writeIndex: 0,
        storiesRead: storyRead && passage !== null ? 1 : current.state.storiesRead,
      },
      step: partAfterRead(current.state),
    }));
  };

  // Applies a settled rating to the status; a held rating also marks the sign-in as ended (51-9).
  const settleRating = useCallback((outcome: RatingOutcome) => {
    setRatingStatus(outcome === "saved" ? "saved" : "kept");
    if (outcome === "expired") setSessionExpired(true);
  }, []);

  const trackRating = (sending: Promise<RatingOutcome>) => {
    const seq = ++ratingSeq.current;
    setRatingStatus("sending");
    sending
      .then((outcome) => {
        if (seq === ratingSeq.current) settleRating(outcome);
      })
      .catch(() => {
        if (seq === ratingSeq.current) setRatingStatus("kept");
      });
  };

  const rate = (rating: Rating) => {
    if (!item) return;
    setLastRating(rating);
    setRatedItem(item);
    move((current) => {
      const counted: Position = {
        ...current,
        state: {
          ...current.state,
          reviewed: current.state.reviewed + 1,
          movedUp: current.state.movedUp + (!item.isNew && rating !== "again" ? 1 : 0),
        },
      };
      // A missed word shows its tone before the run goes on; a new word has no miss step.
      if (rating === "again" && !item.isNew) return { ...counted, step: "miss" };
      return nextWord(counted, rating === "again" ? "read" : "readRated");
    });
    trackRating(recordRunRating(userId, item, rating));
  };

  return {
    loadStatus,
    item,
    passage,
    passageFailed,
    step,
    ratingStatus,
    lastRating,
    ratedItem,
    sessionExpired,
    newWordsLeft: state.newWordsLeft,
    shape,
    summary: {
      reviewed: state.reviewed,
      movedUp: state.movedUp,
      storiesRead: state.storiesRead,
      dueTomorrow,
    },
    showAnswer: () => goTo(item?.isNew ? "newAnswer" : "answer"),
    skipWord: () => move((current) => nextWord(current)),
    rate,
    continueFromMiss: () => move((current) => nextWord(current)),
    readDone: () => afterRead(true),
    skipRead: () => afterRead(false),
    write,
    checkWrite: () => {
      if (write.check()) goTo("writeResult");
    },
    nextWrite: () => {
      write.reset();
      move((current) => {
        const next = current.state.writeIndex + 1;
        return next < toWrite.length
          ? { ...current, state: { ...current.state, writeIndex: next }, step: "write" }
          : { ...current, step: "sentence" };
      });
    },
    tryAgainWrite: () => {
      write.tryAgain();
      goTo("write");
    },
    retryRating: () => {
      if (userId === null) return;
      trackRating(resendKeptRatings(userId));
    },
    finish: () => goTo("summary"),
    reload,
  };
}
