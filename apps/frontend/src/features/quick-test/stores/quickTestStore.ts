/**
 * @file features/quick-test/stores/quickTestStore.ts
 * @description Session-local quick test state (Epic 55 / Story 55-14): the ten questions, the answers so far, the
 * current step, and the submit result for a signed-in learner. In memory only. Guest marks are not stored on the
 * device (owner decision), so a guest's answers are lost when the page is left.
 */
import { create } from "zustand";
import type { QuickTestQuestion, QuickTestSubmitData } from "@mandarin/shared-types";

export interface QuickTestState {
  questions: QuickTestQuestion[] | null;
  /** `questionId -> optionId`. */
  answers: Record<string, string>;
  index: number;
  /** True once the test reached its end (a guest ends here without a result). */
  completed: boolean;
  result: QuickTestSubmitData | null;
  /** Starts a fresh test from a newly loaded question set. */
  start: (questions: QuickTestQuestion[]) => void;
  select: (questionId: string, optionId: string) => void;
  goTo: (index: number) => void;
  complete: (result: QuickTestSubmitData | null) => void;
  reset: () => void;
}

const EMPTY = {
  questions: null,
  answers: {},
  index: 0,
  completed: false,
  result: null,
} as const;

export const useQuickTestStore = create<QuickTestState>((set) => ({
  ...EMPTY,
  start: (questions) => set({ ...EMPTY, questions }),
  select: (questionId, optionId) =>
    set((s) => ({ answers: { ...s.answers, [questionId]: optionId } })),
  goTo: (index) => set({ index }),
  complete: (result) => set({ completed: true, result }),
  reset: () => set({ ...EMPTY }),
}));
