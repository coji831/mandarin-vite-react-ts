/**
 * @file hooks/useWritePractice.ts
 * @description State for the writing practice (Epic 55 / Story 55-11): the character picks of one HSK level, the
 * checked result, and the self-grade fallback. A signed-in learner's result is saved as a handwriting rating, which is
 * what the "Write: n of m characters" counts read. The stroke check itself is `useStrokeQuiz`.
 */
import { useCallback, useMemo, useReducer } from "react";
import { describeRatingError, rateHandwriting } from "../services/handwritingService";
import { subsetForLevel, type WriteLevel } from "../constants/subset";
import type { GradeStatus, SelfGrade, StrokeAttempt, WriteOutcome } from "../types";

/** How many characters the write frame offers as picks at once. */
export const WRITE_PICK_COUNT = 4;

export type WriteView = "write" | "result";

type State = {
  cursor: number;
  selected: string;
  view: WriteView;
  outcome: WriteOutcome | null;
  status: GradeStatus;
  errorMessage: string | null;
};

type Action =
  | { type: "next" }
  | { type: "select"; character: string }
  | { type: "result"; outcome: WriteOutcome }
  | { type: "submitGrade" }
  | { type: "gradeSaved" }
  | { type: "gradeFailed"; message: string };

/** Everything that belongs to one character starts over with it. */
function forCharacter(cursor: number, selected: string): State {
  return { cursor, selected, view: "write", outcome: null, status: "idle", errorMessage: null };
}

export interface UseWritePracticeResult {
  level: WriteLevel;
  /** The characters offered as picks, starting at the current cursor. */
  candidates: readonly string[];
  selected: string;
  view: WriteView;
  outcome: WriteOutcome | null;
  status: GradeStatus;
  errorMessage: string | null;
  select: (character: string) => void;
  next: () => void;
  /** Shows the result of a stroke check and, when signed in, saves it. */
  check: (attempt: StrokeAttempt) => Promise<void>;
  grade: (selfGrade: SelfGrade) => Promise<void>;
}

export function useWritePractice(level: WriteLevel, signedIn: boolean): UseWritePracticeResult {
  const list = subsetForLevel(level);
  const [state, dispatch] = useReducer(
    (current: State, action: Action): State => {
      switch (action.type) {
        case "next": {
          const cursor = (current.cursor + WRITE_PICK_COUNT) % list.length;
          return forCharacter(cursor, list[cursor] ?? "");
        }
        case "select":
          return forCharacter(current.cursor, action.character);
        case "result":
          return { ...current, view: "result", outcome: action.outcome };
        case "submitGrade":
          return { ...current, status: "submitting", errorMessage: null };
        case "gradeSaved":
          return { ...current, status: "done" };
        case "gradeFailed":
          return { ...current, status: "error", errorMessage: action.message };
      }
    },
    undefined,
    () => forCharacter(0, list[0] ?? ""),
  );

  const candidates = useMemo(
    () =>
      Array.from(
        { length: Math.min(WRITE_PICK_COUNT, list.length) },
        (_, i) => list[(state.cursor + i) % list.length] ?? "",
      ),
    [list, state.cursor],
  );

  const save = useCallback(
    async (selfGrade: SelfGrade, mode: "clean_recall" | "guided_trace") => {
      dispatch({ type: "submitGrade" });
      try {
        await rateHandwriting({
          itemType: "character",
          itemId: state.selected,
          mode,
          self_grade: selfGrade,
        });
        dispatch({ type: "gradeSaved" });
        return true;
      } catch (error) {
        dispatch({ type: "gradeFailed", message: describeRatingError(error) });
        return false;
      }
    },
    [state.selected],
  );

  const check = useCallback(
    async ({ written, total, mistakes, shown }: StrokeAttempt) => {
      dispatch({ type: "result", outcome: { kind: "strokes", correct: written, total } });
      if (!signedIn) return;
      // Only a whole character written from memory without a miss counts as got.
      const got = written === total && mistakes === 0 && !shown;
      await save(got ? "got_it" : "needs_practice", shown ? "guided_trace" : "clean_recall");
    },
    [signedIn, save],
  );

  const grade = useCallback(
    async (selfGrade: SelfGrade) => {
      if (await save(selfGrade, "clean_recall")) {
        dispatch({ type: "result", outcome: { kind: "self", grade: selfGrade } });
      }
    },
    [save],
  );

  return {
    level,
    candidates,
    selected: state.selected,
    view: state.view,
    outcome: state.outcome,
    status: state.status,
    errorMessage: state.errorMessage,
    select: useCallback((character: string) => dispatch({ type: "select", character }), []),
    next: useCallback(() => dispatch({ type: "next" }), []),
    check,
    grade,
  };
}
