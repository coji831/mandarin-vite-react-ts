/**
 * @file hooks/useTraceCycle.ts
 * @description State for the trace-and-self-grade cycle (Epic 36 / Story 36-3):
 * watch -> trace -> reveal -> grade. Owns the step, the freehand strokes (display only)
 * and the grade submission. Self-grade is the only grading: strokes are never validated.
 */
import { useCallback, useReducer } from "react";
import { describeRatingError, rateHandwriting } from "../services/handwritingService";
import { TRACE_STEPS } from "../constants/copy";
import type { GradeStatus, SelfGrade, TracePoint, TraceStep, TraceStroke } from "../types";

type State = {
  stepIndex: number;
  strokes: TraceStroke[];
  drawing: boolean;
  status: GradeStatus;
  errorMessage: string | null;
};

type Action =
  | { type: "advance" }
  | { type: "begin"; point: TracePoint }
  | { type: "extend"; point: TracePoint }
  | { type: "end" }
  | { type: "clear" }
  | { type: "submit" }
  | { type: "success" }
  | { type: "failure"; message: string }
  | { type: "restart" };

const INITIAL: State = {
  stepIndex: 0,
  strokes: [],
  drawing: false,
  status: "idle",
  errorMessage: null,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "advance":
      return {
        ...state,
        drawing: false,
        stepIndex: Math.min(state.stepIndex + 1, TRACE_STEPS.length - 1),
      };
    case "begin":
      return { ...state, drawing: true, strokes: [...state.strokes, [action.point]] };
    case "extend": {
      if (!state.drawing || state.strokes.length === 0) return state;
      const strokes = state.strokes.slice();
      strokes[strokes.length - 1] = [...strokes[strokes.length - 1], action.point];
      return { ...state, strokes };
    }
    case "end":
      return { ...state, drawing: false };
    case "clear":
      return { ...state, strokes: [], drawing: false };
    case "submit":
      return { ...state, status: "submitting", errorMessage: null };
    case "success":
      return { ...state, status: "done" };
    case "failure":
      return { ...state, status: "error", errorMessage: action.message };
    case "restart":
      return INITIAL;
  }
}

export type UseTraceCycleResult = {
  step: TraceStep;
  stepNumber: number;
  stepCount: number;
  strokes: TraceStroke[];
  status: GradeStatus;
  errorMessage: string | null;
  advance: () => void;
  beginStroke: (point: TracePoint) => void;
  extendStroke: (point: TracePoint) => void;
  endStroke: () => void;
  clearStrokes: () => void;
  submitGrade: (selfGrade: SelfGrade) => Promise<void>;
  restart: () => void;
};

export function useTraceCycle(character: string): UseTraceCycleResult {
  const [state, dispatch] = useReducer(reducer, INITIAL);

  const submitGrade = useCallback(
    async (selfGrade: SelfGrade) => {
      dispatch({ type: "submit" });
      try {
        await rateHandwriting({
          itemType: "character",
          itemId: character,
          mode: "guided_trace",
          self_grade: selfGrade,
        });
        dispatch({ type: "success" });
      } catch (error) {
        dispatch({ type: "failure", message: describeRatingError(error) });
      }
    },
    [character],
  );

  return {
    step: TRACE_STEPS[state.stepIndex],
    stepNumber: state.stepIndex + 1,
    stepCount: TRACE_STEPS.length,
    strokes: state.strokes,
    status: state.status,
    errorMessage: state.errorMessage,
    advance: useCallback(() => dispatch({ type: "advance" }), []),
    beginStroke: useCallback((point: TracePoint) => dispatch({ type: "begin", point }), []),
    extendStroke: useCallback((point: TracePoint) => dispatch({ type: "extend", point }), []),
    endStroke: useCallback(() => dispatch({ type: "end" }), []),
    clearStrokes: useCallback(() => dispatch({ type: "clear" }), []),
    submitGrade,
    restart: useCallback(() => dispatch({ type: "restart" }), []),
  };
}
