/**
 * @file features/made-for-you/hooks/useLessonStepper.ts
 * @description Session-local state for the Made-for-You "Start lesson" stepper (Epic 46 / Story 46-3). Holds the
 * active flag and the step index only; no route, no request, no event. The stepper never starts on an empty lesson,
 * and it closes itself when the lesson changes under it.
 */
import { useCallback, useEffect, useState } from "react";

export interface UseLessonStepperResult {
  active: boolean;
  /** Zero-based step index. */
  index: number;
  total: number;
  isFirst: boolean;
  isLast: boolean;
  start: () => void;
  back: () => void;
  next: () => void;
  done: () => void;
}

export function useLessonStepper(total: number): UseLessonStepperResult {
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setActive(false);
    setIndex(0);
  }, [total]);

  const start = useCallback(() => {
    if (total === 0) return;
    setIndex(0);
    setActive(true);
  }, [total]);
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);
  const next = useCallback(() => setIndex((i) => Math.min(total - 1, i + 1)), [total]);
  const done = useCallback(() => {
    setActive(false);
    setIndex(0);
  }, []);

  return {
    active: active && total > 0,
    index,
    total,
    isFirst: index === 0,
    isLast: index >= total - 1,
    start,
    back,
    next,
    done,
  };
}
