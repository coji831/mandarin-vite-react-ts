/**
 * @file features/exam-prep/stores/examSessionStore.ts
 * @description Session-local exam state (Epic 46 / Story 46-7; whole mock Epic 55 / Story 55-12): the assembled mock,
 * the learner's answers (kept while offline), the deadline, the scored result and a guest's session attempts. In
 * memory only: a guest's score is session-local by design, and nothing here is persisted to storage.
 */
import { create } from "zustand";
import type { ExamAnswer, GuestAttempt, MockExam, MockScore } from "../types";

export interface ExamSessionState {
  mock: MockExam | null;
  /** `itemId -> optionId`. */
  answers: Record<string, string>;
  index: number;
  /** Epoch ms the mock ends at; null before a mock starts. */
  deadline: number | null;
  score: MockScore | null;
  /** A guest's completed attempts this session, one per part, newest last. */
  guestAttempts: GuestAttempt[];
  begin: (mock: MockExam, now: number) => void;
  select: (itemId: string, optionId: string) => void;
  goTo: (index: number) => void;
  finish: (score: MockScore, completedAt: string, isGuest: boolean) => void;
  reset: () => void;
}

const EMPTY = { mock: null, answers: {}, index: 0, deadline: null, score: null } as const;

export const useExamSessionStore = create<ExamSessionState>((set) => ({
  ...EMPTY,
  guestAttempts: [],
  begin: (mock, now) =>
    set({ mock, answers: {}, index: 0, score: null, deadline: now + mock.timeLimitSeconds * 1000 }),
  select: (itemId, optionId) => set((s) => ({ answers: { ...s.answers, [itemId]: optionId } })),
  goTo: (index) => set({ index }),
  finish: (score, completedAt, isGuest) =>
    set((s) => ({
      score,
      mock: null,
      answers: {},
      deadline: null,
      guestAttempts: isGuest
        ? [
            ...s.guestAttempts,
            ...score.parts.map((part) => ({
              part: part.part,
              score: part.correct,
              total: part.total,
              completedAt,
            })),
          ]
        : s.guestAttempts,
    })),
  reset: () => set({ ...EMPTY }),
}));

/** The answers as the submit route takes them, in mock order. */
export function answersFor(mock: MockExam, answers: Record<string, string>): ExamAnswer[] {
  return mock.items.flatMap((item) => {
    const optionId = answers[item.itemId];
    return optionId ? [{ itemId: item.itemId, optionId }] : [];
  });
}
