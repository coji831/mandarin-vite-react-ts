/**
 * @file hooks/useWritePractice.ts
 * @description State for the writing practice (Epic 55 / Story 55-11): the HSK level and its character picks, the
 * learner's freehand strokes, the stroke-data status reported by the shared stroke player, the stroke check and the
 * self-grade fallback. The network call goes through `handwritingService`; the components only render.
 */
import { useCallback, useMemo, useReducer } from "react";
import { describeRatingError, rateHandwriting } from "../services/handwritingService";
import { subsetForLevel, type WriteLevel } from "../constants/subset";
import type {
  GradeStatus,
  SelfGrade,
  StrokeDataStatus,
  TracePoint,
  TraceStroke,
  WriteOutcome,
} from "../types";

/** How many characters the write frame offers as picks at once. */
export const WRITE_PICK_COUNT = 4;

export type WriteView = "write" | "result";

type State = {
  level: WriteLevel;
  cursor: number;
  selected: string;
  strokes: TraceStroke[];
  strokeTotal: number;
  strokeData: StrokeDataStatus;
  showStrokes: boolean;
  view: WriteView;
  outcome: WriteOutcome | null;
  status: GradeStatus;
  errorMessage: string | null;
};

type Action =
  | { type: "level"; level: WriteLevel }
  | { type: "next" }
  | { type: "select"; character: string }
  | { type: "begin"; point: TracePoint }
  | { type: "extend"; point: TracePoint }
  | { type: "end" }
  | { type: "clear" }
  | { type: "toggleStrokes" }
  | { type: "strokeCount"; total: number }
  | { type: "strokeDataMissing" }
  | { type: "checkStrokes" }
  | { type: "submitGrade" }
  | { type: "gradeSaved"; grade: SelfGrade }
  | { type: "gradeFailed"; message: string };

function initialState(level: WriteLevel, cursor: number): State {
  const list = subsetForLevel(level);
  return {
    level,
    cursor,
    selected: list[cursor] ?? "",
    strokes: [],
    strokeTotal: 0,
    strokeData: "loading",
    showStrokes: false,
    view: "write",
    outcome: null,
    status: "idle",
    errorMessage: null,
  };
}

/** Clears everything that belongs to one character: its strokes, its stroke data and its outcome. */
function forCharacter(state: State, selected: string, cursor: number): State {
  return {
    ...state,
    cursor,
    selected,
    strokes: [],
    strokeTotal: 0,
    strokeData: "loading",
    showStrokes: false,
    view: "write",
    outcome: null,
    status: "idle",
    errorMessage: null,
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "level": {
      const list = subsetForLevel(action.level);
      return forCharacter({ ...state, level: action.level }, list[0] ?? "", 0);
    }
    case "next": {
      const list = subsetForLevel(state.level);
      const cursor = (state.cursor + WRITE_PICK_COUNT) % list.length;
      return forCharacter(state, list[cursor] ?? "", cursor);
    }
    case "select":
      return forCharacter(state, action.character, state.cursor);
    case "begin":
      return { ...state, strokes: [...state.strokes, [action.point]] };
    case "extend": {
      if (state.strokes.length === 0) return state;
      const strokes = state.strokes.slice();
      strokes[strokes.length - 1] = [...strokes[strokes.length - 1], action.point];
      return { ...state, strokes };
    }
    case "end":
      return state;
    case "clear":
      return { ...state, strokes: [] };
    case "toggleStrokes":
      return { ...state, showStrokes: !state.showStrokes };
    case "strokeCount":
      return { ...state, strokeTotal: action.total, strokeData: "ready" };
    case "strokeDataMissing":
      return { ...state, strokeData: "missing" };
    case "checkStrokes": {
      const correct = Math.min(state.strokes.length, state.strokeTotal);
      return {
        ...state,
        view: "result",
        outcome: { kind: "strokes", correct, total: state.strokeTotal },
      };
    }
    case "submitGrade":
      return { ...state, status: "submitting", errorMessage: null };
    case "gradeSaved":
      return {
        ...state,
        status: "done",
        view: "result",
        outcome: { kind: "self", grade: action.grade },
      };
    case "gradeFailed":
      return { ...state, status: "error", errorMessage: action.message };
  }
}

export interface UseWritePracticeResult {
  level: WriteLevel;
  /** The characters offered as picks for the level, starting at the current cursor. */
  candidates: readonly string[];
  selected: string;
  strokes: TraceStroke[];
  strokeTotal: number;
  strokeData: StrokeDataStatus;
  showStrokes: boolean;
  view: WriteView;
  outcome: WriteOutcome | null;
  status: GradeStatus;
  errorMessage: string | null;
  setLevel: (level: WriteLevel) => void;
  select: (character: string) => void;
  next: () => void;
  beginStroke: (point: TracePoint) => void;
  extendStroke: (point: TracePoint) => void;
  endStroke: () => void;
  clearStrokes: () => void;
  toggleStrokes: () => void;
  reportStrokeCount: (total: number) => void;
  reportStrokeDataMissing: () => void;
  check: () => void;
  grade: (selfGrade: SelfGrade) => Promise<void>;
}

export function useWritePractice(initialLevel: WriteLevel = 1): UseWritePracticeResult {
  const [state, dispatch] = useReducer(reducer, initialLevel, (level) => initialState(level, 0));

  const candidates = useMemo(() => {
    const list = subsetForLevel(state.level);
    return Array.from({ length: Math.min(WRITE_PICK_COUNT, list.length) }, (_, i) => {
      return list[(state.cursor + i) % list.length] ?? "";
    });
  }, [state.level, state.cursor]);

  const grade = useCallback(
    async (selfGrade: SelfGrade) => {
      dispatch({ type: "submitGrade" });
      try {
        await rateHandwriting({
          itemType: "character",
          itemId: state.selected,
          mode: "clean_recall",
          self_grade: selfGrade,
        });
        dispatch({ type: "gradeSaved", grade: selfGrade });
      } catch (error) {
        dispatch({ type: "gradeFailed", message: describeRatingError(error) });
      }
    },
    [state.selected],
  );

  return {
    level: state.level,
    candidates,
    selected: state.selected,
    strokes: state.strokes,
    strokeTotal: state.strokeTotal,
    strokeData: state.strokeData,
    showStrokes: state.showStrokes,
    view: state.view,
    outcome: state.outcome,
    status: state.status,
    errorMessage: state.errorMessage,
    setLevel: useCallback((level: WriteLevel) => dispatch({ type: "level", level }), []),
    select: useCallback((character: string) => dispatch({ type: "select", character }), []),
    next: useCallback(() => dispatch({ type: "next" }), []),
    beginStroke: useCallback((point: TracePoint) => dispatch({ type: "begin", point }), []),
    extendStroke: useCallback((point: TracePoint) => dispatch({ type: "extend", point }), []),
    endStroke: useCallback(() => dispatch({ type: "end" }), []),
    clearStrokes: useCallback(() => dispatch({ type: "clear" }), []),
    toggleStrokes: useCallback(() => dispatch({ type: "toggleStrokes" }), []),
    reportStrokeCount: useCallback((total: number) => dispatch({ type: "strokeCount", total }), []),
    reportStrokeDataMissing: useCallback(() => dispatch({ type: "strokeDataMissing" }), []),
    check: useCallback(() => dispatch({ type: "checkStrokes" }), []),
    grade,
  };
}
