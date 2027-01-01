/**
 * @file hooks/index.ts
 * @description Barrel exports for writing-practice hooks (re-exports only).
 */
export { useTraceCycle } from "./useTraceCycle";
export type { UseTraceCycleResult } from "./useTraceCycle";
export { useWritePractice, WRITE_PICK_COUNT } from "./useWritePractice";
export type { UseWritePracticeResult, WriteView } from "./useWritePractice";
export { usePrefersReducedMotion } from "./usePrefersReducedMotion";
export { useStrokeQuiz } from "./useStrokeQuiz";
export type { UseStrokeQuizResult } from "./useStrokeQuiz";
export { useCharacterFacts } from "./useCharacterFacts";
export type { UseCharacterFactsResult } from "./useCharacterFacts";
