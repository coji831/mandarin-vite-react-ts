/**
 * @file features/session/hooks/useWriteStep.ts
 * @description State of the daily run's write step (Epic 51 / Story 51-7): the freehand strokes (reused from the
 *   writing-practice trace cycle, display only), the character's stroke total (reported by the stroke player once its
 *   data loads), the result of a check, and the save status. Check compares the strokes on the canvas with the
 *   character's stroke total in the browser; only the self-grade is sent, through `recordRunWrite`. When the stroke
 *   data never loads, `needed` stays null and Check cannot run (stub: replaced by epic 55, which owns HSK writing).
 */
import { useCallback, useRef, useState } from "react";
import type { HandwritingRateRequest } from "@mandarin/shared-types";
import { useTraceCycle, type TracePoint, type TraceStroke } from "../../writing-practice";
import type { ReviewItem } from "../../review/types";
import { recordRunWrite } from "../services/runService";
import { writeSelfGrade } from "../utils/writeStep";
import type { RatingStatus } from "./useSessionRun";

export type WriteResult = {
  written: number;
  needed: number;
  selfGrade: HandwritingRateRequest["self_grade"];
};

export interface UseWriteStepResult {
  strokes: TraceStroke[];
  /** The character's stroke total, or null until its stroke data has loaded. */
  needed: number | null;
  result: WriteResult | null;
  status: RatingStatus;
  beginStroke: (point: TracePoint) => void;
  extendStroke: (point: TracePoint) => void;
  endStroke: () => void;
  clearStrokes: () => void;
  setNeeded: (totalStrokes: number) => void;
  /** Compares the canvas with the stroke total and saves the self-grade. False when Check cannot run yet. */
  check: () => boolean;
  /** "Try again": clears the canvas and the result, keeps the stroke total. */
  tryAgain: () => void;
  /** Clears everything for the next write step. */
  reset: () => void;
}

export function useWriteStep(item: ReviewItem | null, userId: string | null): UseWriteStepResult {
  const cycle = useTraceCycle(item?.character ?? "");
  const [needed, setNeededState] = useState<number | null>(null);
  const [result, setResult] = useState<WriteResult | null>(null);
  const [status, setStatus] = useState<RatingStatus>("idle");
  // A sequence number keeps a late save from an earlier check from overwriting a newer status.
  const saveSeq = useRef(0);
  const { clearStrokes, strokes } = cycle;

  const setNeeded = useCallback((totalStrokes: number) => setNeededState(totalStrokes), []);

  const check = useCallback((): boolean => {
    const character = item?.character;
    if (!character || needed === null || userId === null) return false;
    const written = strokes.length;
    const selfGrade = writeSelfGrade(written, needed);
    const seq = ++saveSeq.current;
    setResult({ written, needed, selfGrade });
    setStatus("sending");
    recordRunWrite(userId, character, selfGrade)
      .then((sent) => {
        if (seq === saveSeq.current) setStatus(sent ? "saved" : "kept");
      })
      .catch(() => {
        if (seq === saveSeq.current) setStatus("kept");
      });
    return true;
  }, [item, needed, userId, strokes.length]);

  const tryAgain = useCallback(() => {
    saveSeq.current++;
    clearStrokes();
    setResult(null);
    setStatus("idle");
  }, [clearStrokes]);

  const reset = useCallback(() => {
    tryAgain();
    setNeededState(null);
  }, [tryAgain]);

  return {
    strokes,
    needed,
    result,
    status,
    beginStroke: cycle.beginStroke,
    extendStroke: cycle.extendStroke,
    endStroke: cycle.endStroke,
    clearStrokes,
    setNeeded,
    check,
    tryAgain,
    reset,
  };
}
